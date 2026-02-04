import crypto from 'crypto';
import { polygonService } from './polygon.service';

// Simple UUID v4 generator using crypto
const generateId = (): string => {
  return crypto.randomUUID();
};

// Types
export interface ManagedPortfolio {
  id: string;
  name: string;
  ownerId: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'CNY';
  type: 'proposal' | 'live';
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioHolding {
  id: string;
  portfolioId: string;
  symbol: string;
  shares: number;
  avgCostBasis: number;
  addedAt: string;
}

export interface EnrichedHolding extends PortfolioHolding {
  companyName: string;
  currentPrice: number;
  marketValue: number;
  unrealizedPL: number;
  unrealizedPLPercent: number;
  weight: number;
  sector?: string;
}

export interface PortfolioSummary {
  marketValue: number;
  totalCostBasis: number;
  unrealizedPL: number;
  unrealizedPLPercent: number;
  dayChange: number;
  dayChangePercent: number;
  holdingsCount: number;
}

export interface PortfolioRiskMetrics {
  portfolioId: string;
  beta: number;
  volatility: number;
  sharpeRatio: number;
  maxDrawdown: number;
  var95: number;
  calculatedAt: string;
}

export interface SectorAllocation {
  sector: string;
  weight: number;
  marketValue: number;
  holdings: number;
}

export interface PortfolioAnalytics {
  portfolioId: string;
  sectorAllocation: SectorAllocation[];
  concentrationRisk: {
    herfindahlIndex: number;
    top5Weight: number;
    top10Weight: number;
  };
  topHoldings: {
    symbol: string;
    name: string;
    weight: number;
    marketValue: number;
  }[];
}

export interface PortfolioTransaction {
  id: string;
  txId: string;
  portfolioId: string;
  portfolioName: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  amount: number;
  price: number;
  totalValue: number;
  timestamp: string;
  status: 'COMPLETED' | 'PENDING' | 'FAILED';
}

// In-memory storage
const portfolios: Map<string, ManagedPortfolio> = new Map();
const holdings: Map<string, PortfolioHolding[]> = new Map();
const transactions: PortfolioTransaction[] = [];

// Default portfolios
const DEFAULT_TECH_ID = 'default-tech-portfolio';
const DEFAULT_FINANCIALS_ID = 'default-financials-portfolio';
const DEFAULT_HOLDINGS_ID = 'default-holdings-portfolio';

// Initialize default portfolios
function initializeDefaults() {
  // Default Holdings Portfolio - for trading (type: live)
  if (!portfolios.has(DEFAULT_HOLDINGS_ID)) {
    portfolios.set(DEFAULT_HOLDINGS_ID, {
      id: DEFAULT_HOLDINGS_ID,
      name: 'Default Holdings',
      ownerId: 'default-user',
      currency: 'USD',
      type: 'live',
      description: 'Your default portfolio for trading tokenized equities',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    holdings.set(DEFAULT_HOLDINGS_ID, []);
  }

  // Default Tech Portfolio (proposal)
  if (!portfolios.has(DEFAULT_TECH_ID)) {
    portfolios.set(DEFAULT_TECH_ID, {
      id: DEFAULT_TECH_ID,
      name: 'Default Tech',
      ownerId: 'system',
      currency: 'USD',
      type: 'proposal',
      description: 'Technology sector portfolio proposal featuring top tech companies',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    holdings.set(DEFAULT_TECH_ID, [
      { id: generateId(), portfolioId: DEFAULT_TECH_ID, symbol: 'AAPL', shares: 100, avgCostBasis: 175.00, addedAt: new Date().toISOString() },
      { id: generateId(), portfolioId: DEFAULT_TECH_ID, symbol: 'MSFT', shares: 80, avgCostBasis: 370.00, addedAt: new Date().toISOString() },
      { id: generateId(), portfolioId: DEFAULT_TECH_ID, symbol: 'GOOGL', shares: 50, avgCostBasis: 140.00, addedAt: new Date().toISOString() },
      { id: generateId(), portfolioId: DEFAULT_TECH_ID, symbol: 'NVDA', shares: 40, avgCostBasis: 480.00, addedAt: new Date().toISOString() },
      { id: generateId(), portfolioId: DEFAULT_TECH_ID, symbol: 'META', shares: 60, avgCostBasis: 350.00, addedAt: new Date().toISOString() },
      { id: generateId(), portfolioId: DEFAULT_TECH_ID, symbol: 'TSLA', shares: 30, avgCostBasis: 240.00, addedAt: new Date().toISOString() },
    ]);
  }

  // Default Financials Portfolio (proposal)
  if (!portfolios.has(DEFAULT_FINANCIALS_ID)) {
    portfolios.set(DEFAULT_FINANCIALS_ID, {
      id: DEFAULT_FINANCIALS_ID,
      name: 'Default Financials',
      ownerId: 'system',
      currency: 'USD',
      type: 'proposal',
      description: 'Financial sector portfolio proposal featuring major banks',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    holdings.set(DEFAULT_FINANCIALS_ID, [
      { id: generateId(), portfolioId: DEFAULT_FINANCIALS_ID, symbol: 'JPM', shares: 100, avgCostBasis: 170.00, addedAt: new Date().toISOString() },
      { id: generateId(), portfolioId: DEFAULT_FINANCIALS_ID, symbol: 'BAC', shares: 200, avgCostBasis: 35.00, addedAt: new Date().toISOString() },
      { id: generateId(), portfolioId: DEFAULT_FINANCIALS_ID, symbol: 'GS', shares: 30, avgCostBasis: 380.00, addedAt: new Date().toISOString() },
      { id: generateId(), portfolioId: DEFAULT_FINANCIALS_ID, symbol: 'MS', shares: 80, avgCostBasis: 90.00, addedAt: new Date().toISOString() },
      { id: generateId(), portfolioId: DEFAULT_FINANCIALS_ID, symbol: 'C', shares: 150, avgCostBasis: 55.00, addedAt: new Date().toISOString() },
      { id: generateId(), portfolioId: DEFAULT_FINANCIALS_ID, symbol: 'WFC', shares: 120, avgCostBasis: 45.00, addedAt: new Date().toISOString() },
    ]);
  }
}

// Initialize defaults on module load
initializeDefaults();

export class PortfolioService {
  // ============ Portfolio CRUD ============

  async getPortfolios(userId: string): Promise<ManagedPortfolio[]> {
    const userPortfolios: ManagedPortfolio[] = [];

    // Add default proposal portfolios
    const defaultTech = portfolios.get(DEFAULT_TECH_ID);
    const defaultFinancials = portfolios.get(DEFAULT_FINANCIALS_ID);
    if (defaultTech) userPortfolios.push(defaultTech);
    if (defaultFinancials) userPortfolios.push(defaultFinancials);

    // Add user's own portfolios
    portfolios.forEach((portfolio) => {
      if (portfolio.ownerId === userId && portfolio.type === 'live') {
        userPortfolios.push(portfolio);
      }
    });

    return userPortfolios;
  }

  async createPortfolio(userId: string, data: {
    name: string;
    description?: string;
    currency?: 'USD' | 'EUR' | 'GBP' | 'CNY';
  }): Promise<ManagedPortfolio> {
    const id = generateId();
    const now = new Date().toISOString();

    const portfolio: ManagedPortfolio = {
      id,
      name: data.name,
      ownerId: userId,
      currency: data.currency || 'USD',
      type: 'live',
      description: data.description,
      createdAt: now,
      updatedAt: now,
    };

    portfolios.set(id, portfolio);
    holdings.set(id, []);

    return portfolio;
  }

  async getPortfolio(portfolioId: string, userId: string): Promise<ManagedPortfolio | null> {
    const portfolio = portfolios.get(portfolioId);
    if (!portfolio) return null;

    // Allow access to system portfolios or user's own portfolios
    if (portfolio.ownerId === 'system' || portfolio.ownerId === userId) {
      return portfolio;
    }

    return null;
  }

  async updatePortfolio(portfolioId: string, userId: string, data: {
    name?: string;
    description?: string;
  }): Promise<ManagedPortfolio | null> {
    const portfolio = portfolios.get(portfolioId);
    if (!portfolio) return null;

    // Only allow updating user's own live portfolios
    if (portfolio.ownerId !== userId || portfolio.type !== 'live') {
      return null;
    }

    if (data.name) portfolio.name = data.name;
    if (data.description !== undefined) portfolio.description = data.description;
    portfolio.updatedAt = new Date().toISOString();

    portfolios.set(portfolioId, portfolio);
    return portfolio;
  }

  async deletePortfolio(portfolioId: string, userId: string): Promise<boolean> {
    const portfolio = portfolios.get(portfolioId);
    if (!portfolio) return false;

    // Only allow deleting live portfolios (not proposal/system portfolios)
    // Also protect the default holdings portfolio from deletion
    if (portfolio.type !== 'live' || portfolioId === 'default-holdings-portfolio') {
      return false;
    }

    portfolios.delete(portfolioId);
    holdings.delete(portfolioId);
    return true;
  }

  // ============ Holdings ============

  async getHoldings(portfolioId: string): Promise<EnrichedHolding[]> {
    const portfolioHoldings = holdings.get(portfolioId) || [];
    if (portfolioHoldings.length === 0) return [];

    // Get current prices for all symbols
    const symbols = portfolioHoldings.map(h => h.symbol);
    let snapshots: any[] = [];

    try {
      snapshots = await polygonService.getSnapshots(symbols);
    } catch (error) {
      console.error('Error fetching snapshots:', error);
    }

    const priceMap = new Map<string, { price: number; prevClose: number }>();
    snapshots.forEach((snap: any) => {
      priceMap.set(snap.symbol, {
        price: snap.day?.close || snap.prevDay?.close || 0,
        prevClose: snap.prevDay?.close || snap.day?.close || 0,
      });
    });

    // Calculate total market value for weight calculation
    let totalMarketValue = 0;
    const enriched: EnrichedHolding[] = portfolioHoldings.map(holding => {
      const priceData = priceMap.get(holding.symbol) || { price: holding.avgCostBasis, prevClose: holding.avgCostBasis };
      const marketValue = holding.shares * priceData.price;
      totalMarketValue += marketValue;

      return {
        ...holding,
        companyName: holding.symbol, // Will be enriched below
        currentPrice: priceData.price,
        marketValue,
        unrealizedPL: marketValue - (holding.shares * holding.avgCostBasis),
        unrealizedPLPercent: ((priceData.price - holding.avgCostBasis) / holding.avgCostBasis) * 100,
        weight: 0, // Calculate after we have total
        sector: this.getSector(holding.symbol),
      };
    });

    // Calculate weights
    return enriched.map(h => ({
      ...h,
      weight: totalMarketValue > 0 ? (h.marketValue / totalMarketValue) * 100 : 0,
    }));
  }

  async addHolding(portfolioId: string, data: {
    symbol: string;
    shares: number;
    avgCostBasis?: number;
  }): Promise<PortfolioHolding> {
    const portfolio = portfolios.get(portfolioId);
    const portfolioHoldings = holdings.get(portfolioId) || [];
    const isSell = data.shares < 0;
    const absShares = Math.abs(data.shares);

    // Get current price if avgCostBasis not provided
    let price = data.avgCostBasis;
    if (!price) {
      try {
        const quote = await polygonService.getStockPrice(data.symbol.toUpperCase());
        price = quote.price || 100;
      } catch {
        price = 100;
      }
    }

    // Record the transaction
    const transaction: PortfolioTransaction = {
      id: generateId(),
      txId: `TX${Date.now()}${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      portfolioId,
      portfolioName: portfolio?.name || 'Unknown Portfolio',
      symbol: data.symbol.toUpperCase(),
      type: isSell ? 'SELL' : 'BUY',
      amount: absShares,
      price,
      totalValue: absShares * price,
      timestamp: new Date().toISOString(),
      status: 'COMPLETED',
    };
    transactions.push(transaction);

    // Check if holding already exists
    const existing = portfolioHoldings.find(h => h.symbol === data.symbol.toUpperCase());
    if (existing) {
      if (isSell) {
        // Reduce shares for sell
        existing.shares = Math.max(0, existing.shares - absShares);
        // Remove if no shares left
        if (existing.shares === 0) {
          const index = portfolioHoldings.indexOf(existing);
          portfolioHoldings.splice(index, 1);
        }
      } else {
        // Update existing holding for buy
        const oldTotalCost = existing.shares * existing.avgCostBasis;
        const newTotalCost = absShares * price;
        existing.shares += absShares;
        existing.avgCostBasis = (oldTotalCost + newTotalCost) / existing.shares;
      }
      holdings.set(portfolioId, portfolioHoldings);
      return existing;
    }

    // Don't create new holding for sell orders
    if (isSell) {
      throw new Error('Cannot sell shares you do not own');
    }

    const holding: PortfolioHolding = {
      id: generateId(),
      portfolioId,
      symbol: data.symbol.toUpperCase(),
      shares: absShares,
      avgCostBasis: price,
      addedAt: new Date().toISOString(),
    };

    portfolioHoldings.push(holding);
    holdings.set(portfolioId, portfolioHoldings);

    return holding;
  }

  // Get all transactions for a user
  async getTransactions(userId: string): Promise<PortfolioTransaction[]> {
    // Get all portfolios for this user (including default-user)
    const userPortfolioIds = Array.from(portfolios.values())
      .filter(p => p.ownerId === userId || p.ownerId === 'default-user' || p.type === 'live')
      .map(p => p.id);

    // Filter transactions by portfolio
    return transactions
      .filter(t => userPortfolioIds.includes(t.portfolioId))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  async updateHolding(portfolioId: string, symbol: string, data: {
    shares?: number;
    avgCostBasis?: number;
  }): Promise<PortfolioHolding | null> {
    const portfolioHoldings = holdings.get(portfolioId) || [];
    const holding = portfolioHoldings.find(h => h.symbol === symbol.toUpperCase());

    if (!holding) return null;

    if (data.shares !== undefined) holding.shares = data.shares;
    if (data.avgCostBasis !== undefined) holding.avgCostBasis = data.avgCostBasis;

    holdings.set(portfolioId, portfolioHoldings);
    return holding;
  }

  async removeHolding(portfolioId: string, symbol: string): Promise<boolean> {
    const portfolioHoldings = holdings.get(portfolioId) || [];
    const index = portfolioHoldings.findIndex(h => h.symbol === symbol.toUpperCase());

    if (index === -1) return false;

    portfolioHoldings.splice(index, 1);
    holdings.set(portfolioId, portfolioHoldings);
    return true;
  }

  async batchAddHoldings(portfolioId: string, holdingsData: Array<{
    symbol: string;
    shares: number;
    avgCostBasis?: number;
  }>): Promise<PortfolioHolding[]> {
    const results: PortfolioHolding[] = [];

    for (const data of holdingsData) {
      const holding = await this.addHolding(portfolioId, data);
      results.push(holding);
    }

    return results;
  }

  // ============ Portfolio Summary ============

  async getPortfolioSummary(portfolioId: string): Promise<PortfolioSummary> {
    const enrichedHoldings = await this.getHoldings(portfolioId);

    let marketValue = 0;
    let totalCostBasis = 0;
    let dayChange = 0;

    enrichedHoldings.forEach(h => {
      marketValue += h.marketValue;
      totalCostBasis += h.shares * h.avgCostBasis;
    });

    const unrealizedPL = marketValue - totalCostBasis;
    const unrealizedPLPercent = totalCostBasis > 0 ? (unrealizedPL / totalCostBasis) * 100 : 0;
    const dayChangePercent = marketValue > 0 ? (dayChange / (marketValue - dayChange)) * 100 : 0;

    return {
      marketValue,
      totalCostBasis,
      unrealizedPL,
      unrealizedPLPercent,
      dayChange,
      dayChangePercent,
      holdingsCount: enrichedHoldings.length,
    };
  }

  // ============ Risk Metrics ============

  async getRiskMetrics(portfolioId: string): Promise<PortfolioRiskMetrics> {
    // Simplified risk metrics calculation
    // In production, this would use historical price data
    const enrichedHoldings = await this.getHoldings(portfolioId);

    // Calculate weighted beta (simplified - using mock values)
    const betaMap: Record<string, number> = {
      'AAPL': 1.2, 'MSFT': 1.1, 'GOOGL': 1.15, 'NVDA': 1.8, 'META': 1.3, 'TSLA': 2.0,
      'JPM': 1.1, 'BAC': 1.3, 'GS': 1.4, 'MS': 1.35, 'C': 1.5, 'WFC': 1.2,
    };

    let weightedBeta = 0;
    enrichedHoldings.forEach(h => {
      const beta = betaMap[h.symbol] || 1.0;
      weightedBeta += beta * (h.weight / 100);
    });

    // Mock values for other metrics
    const volatility = 0.15 + Math.random() * 0.1; // 15-25%
    const sharpeRatio = 0.8 + Math.random() * 0.6; // 0.8-1.4
    const maxDrawdown = -(0.1 + Math.random() * 0.15); // -10% to -25%
    const var95 = -(0.02 + Math.random() * 0.03); // -2% to -5%

    return {
      portfolioId,
      beta: Math.round(weightedBeta * 100) / 100,
      volatility: Math.round(volatility * 1000) / 10,
      sharpeRatio: Math.round(sharpeRatio * 100) / 100,
      maxDrawdown: Math.round(maxDrawdown * 1000) / 10,
      var95: Math.round(var95 * 1000) / 10,
      calculatedAt: new Date().toISOString(),
    };
  }

  // ============ Analytics ============

  async getAnalytics(portfolioId: string): Promise<PortfolioAnalytics> {
    const enrichedHoldings = await this.getHoldings(portfolioId);

    // Calculate sector allocation
    const sectorMap = new Map<string, { marketValue: number; holdings: number }>();

    enrichedHoldings.forEach(h => {
      const sector = h.sector || 'Other';
      const existing = sectorMap.get(sector) || { marketValue: 0, holdings: 0 };
      existing.marketValue += h.marketValue;
      existing.holdings += 1;
      sectorMap.set(sector, existing);
    });

    const totalMarketValue = enrichedHoldings.reduce((sum, h) => sum + h.marketValue, 0);

    const sectorAllocation: SectorAllocation[] = [];
    sectorMap.forEach((data, sector) => {
      sectorAllocation.push({
        sector,
        weight: totalMarketValue > 0 ? (data.marketValue / totalMarketValue) * 100 : 0,
        marketValue: data.marketValue,
        holdings: data.holdings,
      });
    });

    // Sort by weight descending
    sectorAllocation.sort((a, b) => b.weight - a.weight);

    // Calculate concentration risk (Herfindahl-Hirschman Index)
    let hhi = 0;
    enrichedHoldings.forEach(h => {
      hhi += Math.pow(h.weight, 2);
    });

    // Top holdings
    const sortedHoldings = [...enrichedHoldings].sort((a, b) => b.marketValue - a.marketValue);
    const top5Weight = sortedHoldings.slice(0, 5).reduce((sum, h) => sum + h.weight, 0);
    const top10Weight = sortedHoldings.slice(0, 10).reduce((sum, h) => sum + h.weight, 0);

    const topHoldings = sortedHoldings.slice(0, 10).map(h => ({
      symbol: h.symbol,
      name: h.companyName,
      weight: h.weight,
      marketValue: h.marketValue,
    }));

    return {
      portfolioId,
      sectorAllocation,
      concentrationRisk: {
        herfindahlIndex: Math.round(hhi),
        top5Weight: Math.round(top5Weight * 10) / 10,
        top10Weight: Math.round(top10Weight * 10) / 10,
      },
      topHoldings,
    };
  }

  // ============ Performance ============

  async getPerformance(portfolioId: string, period: string): Promise<{
    dates: string[];
    values: number[];
    benchmarkValues: number[];
  }> {
    // Generate mock performance data
    const summary = await this.getPortfolioSummary(portfolioId);
    const currentValue = summary.marketValue;

    // Return empty data if portfolio has no holdings
    if (!currentValue || currentValue === 0) {
      return { dates: [], values: [], benchmarkValues: [] };
    }

    const periodDays: Record<string, number> = {
      '1W': 7,
      '1M': 30,
      '3M': 90,
      '6M': 180,
      '1Y': 365,
      'YTD': Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 86400000),
      'ALL': 365,
    };

    const days = periodDays[period] || 30;
    const dates: string[] = [];
    const values: number[] = [];
    const benchmarkValues: number[] = [];

    // Generate historical data points
    const startValue = currentValue * (0.85 + Math.random() * 0.1); // Start at 85-95% of current
    const benchmarkStart = startValue;

    for (let i = days; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      dates.push(date.toISOString().split('T')[0]);

      // Portfolio value with some randomness
      const progress = (days - i) / days;
      const portfolioValue = startValue + (currentValue - startValue) * progress + (Math.random() - 0.5) * currentValue * 0.02;
      values.push(Math.round(portfolioValue * 100) / 100);

      // Benchmark (S&P 500-like) with similar but slightly different pattern
      const benchmarkValue = benchmarkStart * (1 + progress * 0.1 + (Math.random() - 0.5) * 0.02);
      benchmarkValues.push(Math.round(benchmarkValue * 100) / 100);
    }

    return { dates, values, benchmarkValues };
  }

  // ============ Helpers ============

  private getSector(symbol: string): string {
    const sectorMap: Record<string, string> = {
      'AAPL': 'Technology',
      'MSFT': 'Technology',
      'GOOGL': 'Technology',
      'NVDA': 'Technology',
      'META': 'Technology',
      'TSLA': 'Consumer Discretionary',
      'JPM': 'Financials',
      'BAC': 'Financials',
      'GS': 'Financials',
      'MS': 'Financials',
      'C': 'Financials',
      'WFC': 'Financials',
      'AMZN': 'Consumer Discretionary',
      'V': 'Financials',
      'MA': 'Financials',
      'UNH': 'Healthcare',
      'JNJ': 'Healthcare',
      'PFE': 'Healthcare',
      'XOM': 'Energy',
      'CVX': 'Energy',
    };
    return sectorMap[symbol] || 'Other';
  }
}

export const portfolioService = new PortfolioService();
