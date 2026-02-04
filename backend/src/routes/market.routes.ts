import { Router, Request, Response } from 'express';
import { polygonService } from '../services/polygon.service';

const router = Router();

/**
 * GET /api/market/quote/:symbol
 * Get current stock price
 */
router.get('/quote/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const quote = await polygonService.getStockPrice(symbol.toUpperCase());
    res.json(quote);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/company/:symbol
 * Get company details
 */
router.get('/company/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const company = await polygonService.getCompanyDetails(symbol.toUpperCase());
    res.json(company);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/history/:symbol
 * Get historical price data
 */
router.get('/history/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const {
      from,
      to,
      timespan = 'day',
      multiplier = '1'
    } = req.query;

    // Default to last 30 days if not specified
    const toDate = to ? String(to) : new Date().toISOString().split('T')[0];
    const fromDate = from ? String(from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString().split('T')[0];

    const bars = await polygonService.getAggregates(
      symbol.toUpperCase(),
      parseInt(multiplier as string),
      timespan as 'minute' | 'hour' | 'day' | 'week',
      fromDate,
      toDate
    );

    res.json({
      symbol: symbol.toUpperCase(),
      timespan,
      from: fromDate,
      to: toDate,
      data: bars
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/snapshots
 * Get multiple stock snapshots
 */
router.get('/snapshots', async (req: Request, res: Response) => {
  try {
    const { symbols } = req.query;

    if (!symbols) {
      return res.status(400).json({ error: 'symbols query parameter required' });
    }

    const symbolList = (symbols as string).split(',').map(s => s.trim().toUpperCase());
    const snapshots = await polygonService.getSnapshots(symbolList);

    res.json(snapshots);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/search
 * Search for stocks
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const { q, limit = '20' } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query required' });
    }

    const results = await polygonService.searchTickers(
      q as string,
      parseInt(limit as string)
    );

    res.json(results);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/tickers
 * Get all tickers with pagination
 */
router.get('/tickers', async (req: Request, res: Response) => {
  try {
    const { limit = '100', cursor, type = 'CS', exchange } = req.query;

    const result = await polygonService.getAllTickers(
      parseInt(limit as string),
      cursor as string | undefined,
      type as string,
      exchange as string | undefined
    );

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/popular
 * Get popular stocks (predefined list of top 30)
 */
router.get('/popular', async (req: Request, res: Response) => {
  try {
    const popularSymbols = [
      'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA', 'BRK.B', 'JPM', 'V',
      'UNH', 'JNJ', 'WMT', 'MA', 'PG', 'HD', 'XOM', 'COST', 'CVX', 'ABBV',
      'MRK', 'PEP', 'KO', 'LLY', 'BAC', 'AVGO', 'ORCL', 'TMO', 'MCD', 'CSCO'
    ];

    const snapshots = await polygonService.getSnapshots(popularSymbols);

    // Sort by trading volume
    snapshots.sort((a, b) => b.day.volume - a.day.volume);

    res.json(snapshots);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/news
 * Get stock market news
 */
router.get('/news', async (req: Request, res: Response) => {
  try {
    const { symbol, limit = '10' } = req.query;
    const news = await polygonService.getNews(
      symbol ? String(symbol).toUpperCase() : undefined,
      parseInt(limit as string)
    );
    res.json(news);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/gainers
 * Get top gainers
 */
router.get('/gainers', async (req: Request, res: Response) => {
  try {
    const gainers = await polygonService.getGainersLosers('gainers');
    res.json(gainers.slice(0, 20));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/losers
 * Get top losers
 */
router.get('/losers', async (req: Request, res: Response) => {
  try {
    const losers = await polygonService.getGainersLosers('losers');
    res.json(losers.slice(0, 20));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/financials/:symbol
 * Get all financial statements (balance sheet, income, cash flow)
 */
router.get('/financials/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const { limit = '4' } = req.query;
    const financials = await polygonService.getFinancials(
      symbol.toUpperCase(),
      parseInt(limit as string)
    );
    res.json(financials);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/balance-sheet/:symbol
 * Get balance sheet data
 */
router.get('/balance-sheet/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const { limit = '4' } = req.query;
    const data = await polygonService.getBalanceSheet(
      symbol.toUpperCase(),
      parseInt(limit as string)
    );
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/income-statement/:symbol
 * Get income statement data
 */
router.get('/income-statement/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const { limit = '4' } = req.query;
    const data = await polygonService.getIncomeStatement(
      symbol.toUpperCase(),
      parseInt(limit as string)
    );
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/market/cash-flow/:symbol
 * Get cash flow statement data
 */
router.get('/cash-flow/:symbol', async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params;
    const { limit = '4' } = req.query;
    const data = await polygonService.getCashFlow(
      symbol.toUpperCase(),
      parseInt(limit as string)
    );
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
