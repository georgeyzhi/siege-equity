import { Router, Request, Response } from 'express';
import { fabricService } from '../services/fabric.service';
import { polygonService } from '../services/polygon.service';

const router = Router();

/**
 * GET /api/portfolio/:userId
 * Get user's complete portfolio with current values
 */
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    // Get portfolio from blockchain
    const portfolio = await fabricService.getPortfolio(userId);

    // Enrich with current market prices
    const enrichedPortfolio = await Promise.all(
      portfolio.map(async (item) => {
        try {
          const quote = await polygonService.getStockPrice(item.symbol);
          const currentValue = item.balance * quote.price;
          const costBasis = item.balance * item.avgPurchasePrice;

          return {
            ...item,
            currentMarketPrice: quote.price,
            currentValue,
            unrealizedPL: currentValue - costBasis,
            unrealizedPLPercent: ((currentValue - costBasis) / costBasis) * 100
          };
        } catch {
          return item;
        }
      })
    );

    // Calculate totals
    const totalValue = enrichedPortfolio.reduce(
      (sum, item: any) => sum + (item.currentValue || item.totalValue || 0),
      0
    );
    const totalCostBasis = enrichedPortfolio.reduce(
      (sum, item: any) => sum + item.balance * item.avgPurchasePrice,
      0
    );
    const totalUnrealizedPL = totalValue - totalCostBasis;

    res.json({
      userId,
      holdings: enrichedPortfolio,
      summary: {
        totalValue,
        totalCostBasis,
        totalUnrealizedPL,
        totalUnrealizedPLPercent: (totalUnrealizedPL / totalCostBasis) * 100,
        numberOfPositions: enrichedPortfolio.length
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/portfolio/:userId/transactions
 * Get user's transaction history
 */
router.get('/:userId/transactions', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { limit = '50', offset = '0', type } = req.query;

    let transactions = await fabricService.getTransactionHistory(userId);

    // Filter by type if specified
    if (type) {
      transactions = transactions.filter(t => t.type === type);
    }

    // Paginate
    const total = transactions.length;
    const paginatedTxs = transactions.slice(
      parseInt(offset as string),
      parseInt(offset as string) + parseInt(limit as string)
    );

    res.json({
      userId,
      transactions: paginatedTxs,
      pagination: {
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
        hasMore: parseInt(offset as string) + paginatedTxs.length < total
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/portfolio/:userId/performance
 * Get portfolio performance metrics
 */
router.get('/:userId/performance', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { period = '1M' } = req.query;

    const portfolio = await fabricService.getPortfolio(userId);
    const transactions = await fabricService.getTransactionHistory(userId);

    // Calculate performance metrics
    const totalInvested = transactions
      .filter(t => t.type === 'BUY')
      .reduce((sum, t) => sum + t.totalValue, 0);

    const totalWithdrawn = transactions
      .filter(t => t.type === 'SELL')
      .reduce((sum, t) => sum + t.totalValue, 0);

    // Get current portfolio value
    let currentValue = 0;
    for (const item of portfolio) {
      try {
        const quote = await polygonService.getStockPrice(item.symbol);
        currentValue += item.balance * quote.price;
      } catch {
        currentValue += item.totalValue;
      }
    }

    const netInvested = totalInvested - totalWithdrawn;
    const totalReturn = currentValue - netInvested;
    const totalReturnPercent = netInvested > 0 ? (totalReturn / netInvested) * 100 : 0;

    res.json({
      userId,
      period,
      metrics: {
        currentValue,
        totalInvested,
        totalWithdrawn,
        netInvested,
        totalReturn,
        totalReturnPercent,
        numberOfTrades: transactions.length
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
