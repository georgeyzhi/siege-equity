import { Router, Request, Response } from 'express';
import { fabricService } from '../services/fabric.service';
import { polygonService } from '../services/polygon.service';

const router = Router();

/**
 * GET /api/equity/tokens
 * Get all available tokenized equities
 */
router.get('/tokens', async (req: Request, res: Response) => {
  try {
    const tokens = await fabricService.getAllEquityTokens();

    // Enrich with current market prices
    const enrichedTokens = await Promise.all(
      tokens.map(async (token) => {
        try {
          const quote = await polygonService.getStockPrice(token.symbol);
          return {
            ...token,
            marketPrice: quote.price,
            premium: ((token.pricePerToken - quote.price) / quote.price) * 100
          };
        } catch {
          return token;
        }
      })
    );

    res.json(enrichedTokens);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/equity/tokens/:symbol
 * Get specific tokenized equity details
 */
router.get('/tokens/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;

    const [token, company, quote] = await Promise.all([
      fabricService.getEquityToken(symbol),
      polygonService.getCompanyDetails(symbol),
      polygonService.getStockPrice(symbol)
    ]);

    res.json({
      token,
      company,
      currentPrice: quote.price
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/equity/buy
 * Buy tokenized equity
 */
router.post('/buy', async (req: Request, res: Response) => {
  try {
    const { symbol, amount, userId } = req.body;

    if (!symbol || !amount || !userId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Get current token price
    const token = await fabricService.getEquityToken(symbol);
    const totalPrice = token.pricePerToken * amount;

    // Execute purchase on blockchain
    const result = await fabricService.buyTokens(symbol, userId, amount, totalPrice);

    res.json({
      success: true,
      transaction: result,
      summary: {
        symbol,
        amount,
        pricePerToken: token.pricePerToken,
        totalCost: totalPrice
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/equity/sell
 * Sell tokenized equity
 */
router.post('/sell', async (req: Request, res: Response) => {
  try {
    const { symbol, amount, userId } = req.body;

    if (!symbol || !amount || !userId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check user has sufficient balance
    const balance = await fabricService.getBalance(symbol, userId);
    if (balance < amount) {
      return res.status(400).json({ error: 'Insufficient token balance' });
    }

    const token = await fabricService.getEquityToken(symbol);
    const result = await fabricService.sellTokens(symbol, userId, amount);

    res.json({
      success: true,
      transaction: result,
      summary: {
        symbol,
        amount,
        pricePerToken: token.pricePerToken,
        totalValue: token.pricePerToken * amount
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/equity/transfer
 * Transfer tokens between users
 */
router.post('/transfer', async (req: Request, res: Response) => {
  try {
    const { symbol, fromUserId, toUserId, amount } = req.body;

    if (!symbol || !fromUserId || !toUserId || !amount) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const balance = await fabricService.getBalance(symbol, fromUserId);
    if (balance < amount) {
      return res.status(400).json({ error: 'Insufficient token balance' });
    }

    const result = await fabricService.transferTokens(symbol, fromUserId, toUserId, amount);

    res.json({
      success: true,
      transaction: result
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/equity/balance/:userId/:symbol
 * Get user's balance for a specific token
 */
router.get('/balance/:userId/:symbol', async (req: Request, res: Response) => {
  try {
    const { userId, symbol } = req.params;
    const balance = await fabricService.getBalance(symbol, userId);

    res.json({ symbol, userId, balance });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
