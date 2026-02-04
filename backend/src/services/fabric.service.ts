import { Gateway, Wallets, Contract, Network } from 'fabric-network';
import * as path from 'path';
import * as fs from 'fs';
import { db } from './database.service';
import { polygonService } from './polygon.service';

/**
 * Hyperledger Fabric Service
 * Handles all blockchain operations for equity tokenization
 * Falls back to PostgreSQL database when blockchain is not available
 */
export class FabricService {
  private gateway: Gateway;
  private network: Network | null = null;
  private contract: Contract | null = null;
  private channelName = 'equitychannel';
  private chaincodeName = 'equitytoken';
  private useFallback = true; // Use database fallback when blockchain not running

  constructor() {
    this.gateway = new Gateway();
  }

  /**
   * Connect to the Fabric network
   */
  async connect(userId: string): Promise<void> {
    const ccpPath = path.resolve(
      __dirname,
      '../../..',
      'blockchain/network/connection-org1.json'
    );
    const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

    const walletPath = path.resolve(__dirname, '../../wallet');
    const wallet = await Wallets.newFileSystemWallet(walletPath);

    const identity = await wallet.get(userId);
    if (!identity) {
      throw new Error(`Identity ${userId} not found in wallet`);
    }

    await this.gateway.connect(ccp, {
      wallet,
      identity: userId,
      discovery: { enabled: true, asLocalhost: true }
    });

    this.network = await this.gateway.getNetwork(this.channelName);
    this.contract = this.network.getContract(this.chaincodeName);
  }

  /**
   * Disconnect from the network
   */
  disconnect(): void {
    this.gateway.disconnect();
  }

  /**
   * Issue new equity tokens for a stock
   */
  async issueEquityToken(
    stockSymbol: string,
    totalSupply: number,
    pricePerToken: number,
    companyName: string
  ): Promise<EquityToken> {
    if (!this.contract) throw new Error('Not connected to network');

    const result = await this.contract.submitTransaction(
      'IssueEquityToken',
      stockSymbol,
      totalSupply.toString(),
      pricePerToken.toString(),
      companyName
    );

    return JSON.parse(result.toString());
  }

  /**
   * Transfer tokens between users
   */
  async transferTokens(
    stockSymbol: string,
    fromUser: string,
    toUser: string,
    amount: number
  ): Promise<TransferResult> {
    // Use database fallback when blockchain not connected
    if (!this.contract || this.useFallback) {
      const txId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Get current price
      let pricePerToken = 0;
      try {
        const quote = await polygonService.getStockPrice(stockSymbol);
        pricePerToken = quote.price;
      } catch {
        const holding = await db.getHolding(fromUser, stockSymbol);
        pricePerToken = holding?.avgPurchasePrice || 0;
      }

      const totalValue = amount * pricePerToken;

      // Record outgoing transaction for sender
      await db.recordTransaction({
        txId,
        userId: fromUser,
        type: 'TRANSFER_OUT',
        symbol: stockSymbol,
        amount,
        price: pricePerToken,
        totalValue,
        counterparty: toUser,
        timestamp: new Date().toISOString()
      });

      // Record incoming transaction for receiver
      await db.recordTransaction({
        txId: `${txId}_in`,
        userId: toUser,
        type: 'TRANSFER_IN',
        symbol: stockSymbol,
        amount,
        price: pricePerToken,
        totalValue,
        counterparty: fromUser,
        timestamp: new Date().toISOString()
      });

      // Update holdings
      await db.updateHolding(fromUser, stockSymbol, -amount, pricePerToken);
      await db.updateHolding(toUser, stockSymbol, amount, pricePerToken);

      return {
        success: true,
        txId,
        timestamp: new Date().toISOString(),
        details: {
          symbol: stockSymbol,
          amount,
          from: fromUser,
          to: toUser
        }
      };
    }

    const result = await this.contract.submitTransaction(
      'TransferTokens',
      stockSymbol,
      fromUser,
      toUser,
      amount.toString()
    );

    return JSON.parse(result.toString());
  }

  /**
   * Buy tokens with fiat (mint to user)
   */
  async buyTokens(
    stockSymbol: string,
    buyer: string,
    amount: number,
    totalPrice: number
  ): Promise<TransferResult> {
    // Use database fallback when blockchain not connected
    if (!this.contract || this.useFallback) {
      const txId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const pricePerToken = totalPrice / amount;

      // Record transaction in database
      await db.recordTransaction({
        txId,
        userId: buyer,
        type: 'BUY',
        symbol: stockSymbol,
        amount,
        price: pricePerToken,
        totalValue: totalPrice,
        timestamp: new Date().toISOString()
      });

      // Update holdings
      await db.updateHolding(buyer, stockSymbol, amount, pricePerToken);

      return {
        success: true,
        txId,
        timestamp: new Date().toISOString(),
        details: {
          symbol: stockSymbol,
          amount,
          to: buyer
        }
      };
    }

    const result = await this.contract.submitTransaction(
      'BuyTokens',
      stockSymbol,
      buyer,
      amount.toString(),
      totalPrice.toString()
    );

    return JSON.parse(result.toString());
  }

  /**
   * Sell tokens back to platform
   */
  async sellTokens(
    stockSymbol: string,
    seller: string,
    amount: number
  ): Promise<TransferResult> {
    // Use database fallback when blockchain not connected
    if (!this.contract || this.useFallback) {
      const txId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Get current price from Polygon
      let pricePerToken = 0;
      try {
        const quote = await polygonService.getStockPrice(stockSymbol);
        pricePerToken = quote.price;
      } catch {
        // Use a default if can't get price
        const holding = await db.getHolding(seller, stockSymbol);
        pricePerToken = holding?.avgPurchasePrice || 0;
      }

      const totalValue = amount * pricePerToken;

      // Record transaction in database
      await db.recordTransaction({
        txId,
        userId: seller,
        type: 'SELL',
        symbol: stockSymbol,
        amount,
        price: pricePerToken,
        totalValue,
        timestamp: new Date().toISOString()
      });

      // Update holdings (negative amount for sell)
      await db.updateHolding(seller, stockSymbol, -amount, pricePerToken);

      return {
        success: true,
        txId,
        timestamp: new Date().toISOString(),
        details: {
          symbol: stockSymbol,
          amount,
          from: seller
        }
      };
    }

    const result = await this.contract.submitTransaction(
      'SellTokens',
      stockSymbol,
      seller,
      amount.toString()
    );

    return JSON.parse(result.toString());
  }

  /**
   * Get user's token balance for a stock
   */
  async getBalance(stockSymbol: string, userId: string): Promise<number> {
    // Use database fallback when blockchain not connected
    if (!this.contract || this.useFallback) {
      const holding = await db.getHolding(userId, stockSymbol);
      return holding?.balance || 0;
    }

    const result = await this.contract.evaluateTransaction(
      'GetBalance',
      stockSymbol,
      userId
    );

    return parseFloat(result.toString());
  }

  /**
   * Get user's entire portfolio
   * Falls back to database if blockchain is not connected
   */
  async getPortfolio(userId: string): Promise<PortfolioItem[]> {
    // Try blockchain first
    if (this.contract && !this.useFallback) {
      const result = await this.contract.evaluateTransaction(
        'GetPortfolio',
        userId
      );
      return JSON.parse(result.toString());
    }

    // Fallback to database
    const holdings = await db.getHoldings(userId);
    const portfolioItems: PortfolioItem[] = [];

    for (const holding of holdings) {
      try {
        const quote = await polygonService.getStockPrice(holding.symbol);
        const currentPrice = quote.price;
        const totalValue = holding.balance * currentPrice;
        const costBasis = holding.balance * holding.avgPurchasePrice;
        const profitLoss = totalValue - costBasis;
        const profitLossPercentage = costBasis > 0 ? (profitLoss / costBasis) * 100 : 0;

        // Get company name
        let companyName = holding.symbol;
        try {
          const company = await polygonService.getCompanyDetails(holding.symbol);
          companyName = company.name;
        } catch {
          // Keep symbol as fallback
        }

        portfolioItems.push({
          symbol: holding.symbol,
          companyName,
          balance: holding.balance,
          avgPurchasePrice: holding.avgPurchasePrice,
          currentPrice,
          totalValue,
          profitLoss,
          profitLossPercentage
        });
      } catch (error) {
        // If can't get current price, use stored data
        const totalValue = holding.balance * holding.avgPurchasePrice;
        portfolioItems.push({
          symbol: holding.symbol,
          companyName: holding.symbol,
          balance: holding.balance,
          avgPurchasePrice: holding.avgPurchasePrice,
          currentPrice: holding.avgPurchasePrice,
          totalValue,
          profitLoss: 0,
          profitLossPercentage: 0
        });
      }
    }

    return portfolioItems;
  }

  /**
   * Get equity token details
   */
  async getEquityToken(stockSymbol: string): Promise<EquityToken> {
    // Use database fallback when blockchain not connected
    if (!this.contract || this.useFallback) {
      // Get current price from Polygon
      let pricePerToken = 0;
      let companyName = stockSymbol;
      try {
        const quote = await polygonService.getStockPrice(stockSymbol);
        pricePerToken = quote.price;
        const company = await polygonService.getCompanyDetails(stockSymbol);
        companyName = company.name;
      } catch {
        pricePerToken = 100; // Default price
      }

      return {
        symbol: stockSymbol,
        companyName,
        totalSupply: 1000000,
        availableSupply: 1000000,
        pricePerToken,
        issuedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString()
      };
    }

    const result = await this.contract.evaluateTransaction(
      'GetEquityToken',
      stockSymbol
    );

    return JSON.parse(result.toString());
  }

  /**
   * Get all available equity tokens
   */
  async getAllEquityTokens(): Promise<EquityToken[]> {
    // Use database fallback when blockchain not connected
    if (!this.contract || this.useFallback) {
      // Return a list of popular stocks as available tokens
      const popularSymbols = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA'];
      const tokens: EquityToken[] = [];

      for (const symbol of popularSymbols) {
        try {
          const token = await this.getEquityToken(symbol);
          tokens.push(token);
        } catch {
          // Skip if can't get token details
        }
      }

      return tokens;
    }

    const result = await this.contract.evaluateTransaction('GetAllEquityTokens');
    return JSON.parse(result.toString());
  }

  /**
   * Update token price (admin only)
   */
  async updateTokenPrice(stockSymbol: string, newPrice: number): Promise<void> {
    if (!this.contract) throw new Error('Not connected to network');

    await this.contract.submitTransaction(
      'UpdateTokenPrice',
      stockSymbol,
      newPrice.toString()
    );
  }

  /**
   * Get transaction history for a user
   * Falls back to database if blockchain is not connected
   */
  async getTransactionHistory(userId: string): Promise<Transaction[]> {
    // Try blockchain first
    if (this.contract && !this.useFallback) {
      const result = await this.contract.evaluateTransaction(
        'GetTransactionHistory',
        userId
      );
      return JSON.parse(result.toString());
    }

    // Fallback to database
    const transactions = await db.getTransactions(userId, 100, 0);
    return transactions.map(tx => ({
      txId: tx.txId,
      type: tx.type as 'BUY' | 'SELL' | 'TRANSFER_IN' | 'TRANSFER_OUT',
      symbol: tx.symbol,
      amount: tx.amount,
      price: tx.price,
      totalValue: tx.totalValue,
      counterparty: tx.counterparty,
      timestamp: tx.timestamp
    }));
  }
}

// Types
export interface EquityToken {
  symbol: string;
  companyName: string;
  totalSupply: number;
  availableSupply: number;
  pricePerToken: number;
  issuedAt: string;
  lastUpdated: string;
}

export interface TransferResult {
  success: boolean;
  txId: string;
  timestamp: string;
  details: {
    symbol: string;
    amount: number;
    from?: string;
    to?: string;
  };
}

export interface PortfolioItem {
  symbol: string;
  companyName: string;
  balance: number;
  avgPurchasePrice: number;
  currentPrice: number;
  totalValue: number;
  profitLoss: number;
  profitLossPercentage: number;
}

export interface Transaction {
  txId: string;
  type: 'BUY' | 'SELL' | 'TRANSFER_IN' | 'TRANSFER_OUT';
  symbol: string;
  amount: number;
  price: number;
  totalValue: number;
  counterparty?: string;
  timestamp: string;
}

export const fabricService = new FabricService();
