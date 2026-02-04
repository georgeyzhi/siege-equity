import { Router, Request, Response } from 'express';
import { screeningService, ScreeningFilter } from '../services/screening.service';

const router = Router();

/**
 * POST /api/screening/filter
 * Filter stocks based on criteria
 */
router.post('/filter', async (req: Request, res: Response) => {
  try {
    const filter: ScreeningFilter = {
      peRatioMin: req.body.peRatioMin,
      peRatioMax: req.body.peRatioMax,
      marketCapMin: req.body.marketCapMin,
      marketCapMax: req.body.marketCapMax,
      dividendYieldMin: req.body.dividendYieldMin,
      dividendYieldMax: req.body.dividendYieldMax,
      priceMin: req.body.priceMin,
      priceMax: req.body.priceMax,
      sector: req.body.sector,
      exchange: req.body.exchange,
    };

    const limit = parseInt(req.body.limit) || 100;
    const result = await screeningService.filterStocks(filter, limit);

    res.json(result);
  } catch (error: any) {
    console.error('Error filtering stocks:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/screening/sectors
 * Get available sectors for filtering
 */
router.get('/sectors', async (req: Request, res: Response) => {
  try {
    const sectors = await screeningService.getSectors();
    res.json(sectors);
  } catch (error: any) {
    console.error('Error getting sectors:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/screening/exchanges
 * Get available exchanges for filtering
 */
router.get('/exchanges', async (req: Request, res: Response) => {
  try {
    const exchanges = await screeningService.getExchanges();
    res.json(exchanges);
  } catch (error: any) {
    console.error('Error getting exchanges:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
