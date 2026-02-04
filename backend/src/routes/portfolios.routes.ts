import { Router, Request, Response } from 'express';
import { portfolioService } from '../services/portfolio.service';

const router = Router();

// ============ Portfolio CRUD ============

/**
 * GET /api/portfolios
 * Get all portfolios for current user (includes default proposals)
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    // In production, get userId from auth middleware
    const userId = (req as any).userId || 'default-user';

    const portfolios = await portfolioService.getPortfolios(userId);

    // Enrich with summary data
    const enrichedPortfolios = await Promise.all(
      portfolios.map(async (portfolio) => {
        const summary = await portfolioService.getPortfolioSummary(portfolio.id);
        return {
          ...portfolio,
          ...summary,
        };
      })
    );

    res.json(enrichedPortfolios);
  } catch (error: any) {
    console.error('Error getting portfolios:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/portfolios
 * Create a new portfolio
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId || 'default-user';
    const { name, description, currency } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Portfolio name is required' });
    }

    const portfolio = await portfolioService.createPortfolio(userId, {
      name,
      description,
      currency,
    });

    res.status(201).json(portfolio);
  } catch (error: any) {
    console.error('Error creating portfolio:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/portfolios/:portfolioId
 * Get portfolio details with summary
 */
router.get('/:portfolioId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId || 'default-user';
    const { portfolioId } = req.params;

    const portfolio = await portfolioService.getPortfolio(portfolioId, userId);

    if (!portfolio) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }

    const summary = await portfolioService.getPortfolioSummary(portfolioId);

    res.json({
      ...portfolio,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error getting portfolio:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/portfolios/:portfolioId
 * Update portfolio
 */
router.put('/:portfolioId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId || 'default-user';
    const { portfolioId } = req.params;
    const { name, description } = req.body;

    const portfolio = await portfolioService.updatePortfolio(portfolioId, userId, {
      name,
      description,
    });

    if (!portfolio) {
      return res.status(404).json({ error: 'Portfolio not found or not editable' });
    }

    res.json(portfolio);
  } catch (error: any) {
    console.error('Error updating portfolio:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/portfolios/:portfolioId
 * Delete portfolio
 */
router.delete('/:portfolioId', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId || 'default-user';
    const { portfolioId } = req.params;

    const success = await portfolioService.deletePortfolio(portfolioId, userId);

    if (!success) {
      return res.status(404).json({ error: 'Portfolio not found or not deletable' });
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting portfolio:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ Holdings ============

/**
 * GET /api/portfolios/:portfolioId/holdings
 * Get all holdings with current prices
 */
router.get('/:portfolioId/holdings', async (req: Request, res: Response) => {
  try {
    const { portfolioId } = req.params;

    const holdings = await portfolioService.getHoldings(portfolioId);
    res.json(holdings);
  } catch (error: any) {
    console.error('Error getting holdings:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/portfolios/:portfolioId/holdings
 * Add stock to portfolio
 */
router.post('/:portfolioId/holdings', async (req: Request, res: Response) => {
  try {
    const { portfolioId } = req.params;
    const { symbol, shares, avgCostBasis } = req.body;

    if (!symbol || !shares) {
      return res.status(400).json({ error: 'Symbol and shares are required' });
    }

    const holding = await portfolioService.addHolding(portfolioId, {
      symbol,
      shares: parseFloat(shares),
      avgCostBasis: avgCostBasis ? parseFloat(avgCostBasis) : undefined,
    });

    res.status(201).json(holding);
  } catch (error: any) {
    console.error('Error adding holding:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/portfolios/:portfolioId/holdings/batch
 * Add multiple stocks to portfolio
 */
router.post('/:portfolioId/holdings/batch', async (req: Request, res: Response) => {
  try {
    const { portfolioId } = req.params;
    const { holdings: holdingsData } = req.body;

    if (!holdingsData || !Array.isArray(holdingsData)) {
      return res.status(400).json({ error: 'Holdings array is required' });
    }

    const holdings = await portfolioService.batchAddHoldings(
      portfolioId,
      holdingsData.map((h: any) => ({
        symbol: h.symbol,
        shares: parseFloat(h.shares),
        avgCostBasis: h.avgCostBasis ? parseFloat(h.avgCostBasis) : undefined,
      }))
    );

    res.status(201).json(holdings);
  } catch (error: any) {
    console.error('Error adding holdings batch:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * PUT /api/portfolios/:portfolioId/holdings/:symbol
 * Update holding
 */
router.put('/:portfolioId/holdings/:symbol', async (req: Request, res: Response) => {
  try {
    const { portfolioId, symbol } = req.params;
    const { shares, avgCostBasis } = req.body;

    const holding = await portfolioService.updateHolding(portfolioId, symbol, {
      shares: shares !== undefined ? parseFloat(shares) : undefined,
      avgCostBasis: avgCostBasis !== undefined ? parseFloat(avgCostBasis) : undefined,
    });

    if (!holding) {
      return res.status(404).json({ error: 'Holding not found' });
    }

    res.json(holding);
  } catch (error: any) {
    console.error('Error updating holding:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/portfolios/:portfolioId/holdings/:symbol
 * Remove stock from portfolio
 */
router.delete('/:portfolioId/holdings/:symbol', async (req: Request, res: Response) => {
  try {
    const { portfolioId, symbol } = req.params;

    const success = await portfolioService.removeHolding(portfolioId, symbol);

    if (!success) {
      return res.status(404).json({ error: 'Holding not found' });
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error removing holding:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ Analytics ============

/**
 * GET /api/portfolios/:portfolioId/risk
 * Get risk metrics
 */
router.get('/:portfolioId/risk', async (req: Request, res: Response) => {
  try {
    const { portfolioId } = req.params;

    const riskMetrics = await portfolioService.getRiskMetrics(portfolioId);
    res.json(riskMetrics);
  } catch (error: any) {
    console.error('Error getting risk metrics:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/portfolios/:portfolioId/analytics
 * Get analytics (sector allocation, concentration, etc.)
 */
router.get('/:portfolioId/analytics', async (req: Request, res: Response) => {
  try {
    const { portfolioId } = req.params;

    const analytics = await portfolioService.getAnalytics(portfolioId);
    res.json(analytics);
  } catch (error: any) {
    console.error('Error getting analytics:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/portfolios/:portfolioId/performance
 * Get historical performance
 */
router.get('/:portfolioId/performance', async (req: Request, res: Response) => {
  try {
    const { portfolioId } = req.params;
    const { period = '1M' } = req.query;

    const performance = await portfolioService.getPerformance(portfolioId, period as string);
    res.json(performance);
  } catch (error: any) {
    console.error('Error getting performance:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ Transactions ============

/**
 * GET /api/portfolios/transactions
 * Get all transactions for current user
 */
router.get('/user/transactions', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId || 'default-user';
    const transactions = await portfolioService.getTransactions(userId);
    res.json({ transactions });
  } catch (error: any) {
    console.error('Error getting transactions:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
