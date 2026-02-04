import axios from 'axios';

/**
 * Polygon.io / Massive API Service
 * Provides real-time and historical stock market data
 */
export class PolygonService {
  private baseUrl: string = 'https://api.polygon.io';

  // Lazy load API key to ensure env vars are loaded
  private get apiKey(): string {
    return process.env.POLYGON_API_KEY || '';
  }

  /**
   * Get current stock price (last trade)
   */
  async getStockPrice(symbol: string): Promise<StockQuote> {
    const response = await axios.get(
      `${this.baseUrl}/v2/last/trade/${symbol}`,
      { params: { apiKey: this.apiKey } }
    );

    return {
      symbol,
      price: response.data.results.p,
      timestamp: response.data.results.t,
      volume: response.data.results.s
    };
  }

  /**
   * Get real-time aggregates (bars/candles)
   */
  async getAggregates(
    symbol: string,
    multiplier: number = 1,
    timespan: 'minute' | 'hour' | 'day' | 'week' = 'day',
    from: string,
    to: string
  ): Promise<StockBar[]> {
    const response = await axios.get(
      `${this.baseUrl}/v2/aggs/ticker/${symbol}/range/${multiplier}/${timespan}/${from}/${to}`,
      { params: { apiKey: this.apiKey, adjusted: true, sort: 'asc' } }
    );

    return response.data.results.map((bar: any) => ({
      timestamp: bar.t,
      open: bar.o,
      high: bar.h,
      low: bar.l,
      close: bar.c,
      volume: bar.v,
      vwap: bar.vw
    }));
  }

  /**
   * Get company details
   */
  async getCompanyDetails(symbol: string): Promise<CompanyInfo> {
    const response = await axios.get(
      `${this.baseUrl}/v3/reference/tickers/${symbol}`,
      { params: { apiKey: this.apiKey } }
    );

    const data = response.data.results;
    return {
      symbol: data.ticker,
      name: data.name,
      market: data.market,
      locale: data.locale,
      primaryExchange: data.primary_exchange,
      type: data.type,
      currency: data.currency_name,
      marketCap: data.market_cap,
      shareClassSharesOutstanding: data.share_class_shares_outstanding,
      description: data.description,
      homepage: data.homepage_url,
      logo: data.branding?.logo_url
    };
  }

  /**
   * Get multiple stock snapshots
   */
  async getSnapshots(symbols: string[]): Promise<StockSnapshot[]> {
    const tickers = symbols.join(',');
    const response = await axios.get(
      `${this.baseUrl}/v2/snapshot/locale/us/markets/stocks/tickers`,
      { params: { apiKey: this.apiKey, tickers } }
    );

    return response.data.tickers.map((t: any) => ({
      symbol: t.ticker,
      todaysChange: t.todaysChange,
      todaysChangePerc: t.todaysChangePerc,
      day: {
        open: t.day.o,
        high: t.day.h,
        low: t.day.l,
        close: t.day.c,
        volume: t.day.v,
        vwap: t.day.vw
      },
      prevDay: {
        open: t.prevDay.o,
        high: t.prevDay.h,
        low: t.prevDay.l,
        close: t.prevDay.c,
        volume: t.prevDay.v,
        vwap: t.prevDay.vw
      }
    }));
  }

  /**
   * Get stock news
   */
  async getNews(symbol?: string, limit: number = 10): Promise<StockNews[]> {
    const params: any = { apiKey: this.apiKey, limit, order: 'desc', sort: 'published_utc' };
    if (symbol) {
      params.ticker = symbol;
    }

    const response = await axios.get(
      `${this.baseUrl}/v2/reference/news`,
      { params }
    );

    return response.data.results.map((n: any) => ({
      id: n.id,
      title: n.title,
      author: n.author,
      publishedUtc: n.published_utc,
      articleUrl: n.article_url,
      imageUrl: n.image_url,
      description: n.description,
      tickers: n.tickers || [],
      publisher: {
        name: n.publisher?.name,
        logoUrl: n.publisher?.logo_url,
        homepageUrl: n.publisher?.homepage_url
      }
    }));
  }

  /**
   * Get market gainers/losers
   */
  async getGainersLosers(direction: 'gainers' | 'losers'): Promise<StockSnapshot[]> {
    const response = await axios.get(
      `${this.baseUrl}/v2/snapshot/locale/us/markets/stocks/${direction}`,
      { params: { apiKey: this.apiKey } }
    );

    return response.data.tickers.map((t: any) => ({
      symbol: t.ticker,
      todaysChange: t.todaysChange,
      todaysChangePerc: t.todaysChangePerc,
      day: {
        open: t.day?.o || 0,
        high: t.day?.h || 0,
        low: t.day?.l || 0,
        close: t.day?.c || 0,
        volume: t.day?.v || 0,
        vwap: t.day?.vw || 0
      },
      prevDay: {
        open: t.prevDay?.o || 0,
        high: t.prevDay?.h || 0,
        low: t.prevDay?.l || 0,
        close: t.prevDay?.c || 0,
        volume: t.prevDay?.v || 0,
        vwap: t.prevDay?.vw || 0
      }
    }));
  }

  /**
   * Search for stocks
   */
  async searchTickers(query: string, limit: number = 20): Promise<TickerSearchResult[]> {
    const response = await axios.get(
      `${this.baseUrl}/v3/reference/tickers`,
      {
        params: {
          apiKey: this.apiKey,
          search: query,
          active: true,
          market: 'stocks',
          limit
        }
      }
    );

    return (response.data.results || []).map((t: any) => ({
      symbol: t.ticker,
      name: t.name,
      market: t.market,
      type: t.type,
      primaryExchange: t.primary_exchange
    }));
  }

  /**
   * Get balance sheet data
   */
  async getBalanceSheet(symbol: string, limit: number = 4): Promise<FinancialStatement[]> {
    const response = await axios.get(
      `${this.baseUrl}/vX/reference/financials`,
      {
        params: {
          apiKey: this.apiKey,
          ticker: symbol,
          type: 'BS',
          limit,
          order: 'desc',
          sort: 'period_of_report_date'
        }
      }
    );
    return response.data.results || [];
  }

  /**
   * Get income statement data
   */
  async getIncomeStatement(symbol: string, limit: number = 4): Promise<FinancialStatement[]> {
    const response = await axios.get(
      `${this.baseUrl}/vX/reference/financials`,
      {
        params: {
          apiKey: this.apiKey,
          ticker: symbol,
          type: 'IC',
          limit,
          order: 'desc',
          sort: 'period_of_report_date'
        }
      }
    );
    return response.data.results || [];
  }

  /**
   * Get cash flow statement data
   */
  async getCashFlow(symbol: string, limit: number = 4): Promise<FinancialStatement[]> {
    const response = await axios.get(
      `${this.baseUrl}/vX/reference/financials`,
      {
        params: {
          apiKey: this.apiKey,
          ticker: symbol,
          type: 'CF',
          limit,
          order: 'desc',
          sort: 'period_of_report_date'
        }
      }
    );
    return response.data.results || [];
  }

  /**
   * Get all financials (balance sheet, income, cash flow) in one call
   */
  async getFinancials(symbol: string, limit: number = 4): Promise<{
    balanceSheet: FinancialStatement[];
    incomeStatement: FinancialStatement[];
    cashFlow: FinancialStatement[];
  }> {
    const response = await axios.get(
      `${this.baseUrl}/vX/reference/financials`,
      {
        params: {
          apiKey: this.apiKey,
          ticker: symbol,
          limit: limit * 3,
          order: 'desc',
          sort: 'period_of_report_date'
        }
      }
    );

    const results = response.data.results || [];
    return {
      balanceSheet: results.filter((r: any) => r.financials?.balance_sheet).slice(0, limit),
      incomeStatement: results.filter((r: any) => r.financials?.income_statement).slice(0, limit),
      cashFlow: results.filter((r: any) => r.financials?.cash_flow_statement).slice(0, limit),
    };
  }

  /**
   * Get all tickers with pagination
   * Uses /v3/reference/tickers endpoint
   */
  async getAllTickers(
    limit: number = 100,
    cursor?: string,
    type: string = 'CS', // Common Stock
    exchange?: string
  ): Promise<{ results: TickerSearchResult[]; nextCursor?: string }> {
    const params: any = {
      apiKey: this.apiKey,
      active: true,
      market: 'stocks',
      limit,
      type, // CS = Common Stock, ETF = ETF, etc.
    };

    if (cursor) {
      params.cursor = cursor;
    }
    if (exchange) {
      params.exchange = exchange;
    }

    const response = await axios.get(
      `${this.baseUrl}/v3/reference/tickers`,
      { params }
    );

    return {
      results: (response.data.results || []).map((t: any) => ({
        symbol: t.ticker,
        name: t.name,
        market: t.market,
        type: t.type,
        primaryExchange: t.primary_exchange
      })),
      nextCursor: response.data.next_url ? new URL(response.data.next_url).searchParams.get('cursor') || undefined : undefined
    };
  }
}

// Types
export interface StockQuote {
  symbol: string;
  price: number;
  timestamp: number;
  volume: number;
}

export interface StockBar {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  vwap: number;
}

export interface CompanyInfo {
  symbol: string;
  name: string;
  market: string;
  locale: string;
  primaryExchange: string;
  type: string;
  currency: string;
  marketCap?: number;
  shareClassSharesOutstanding?: number;
  description?: string;
  homepage?: string;
  logo?: string;
}

export interface StockSnapshot {
  symbol: string;
  todaysChange: number;
  todaysChangePerc: number;
  day: StockBar;
  prevDay: StockBar;
}

export interface TickerSearchResult {
  symbol: string;
  name: string;
  market: string;
  type: string;
  primaryExchange: string;
}

export interface StockNews {
  id: string;
  title: string;
  author: string;
  publishedUtc: string;
  articleUrl: string;
  imageUrl?: string;
  description?: string;
  tickers: string[];
  publisher: {
    name: string;
    logoUrl?: string;
    homepageUrl?: string;
  };
}

export interface FinancialStatement {
  id: string;
  start_date: string;
  end_date: string;
  timeframe: string;
  fiscal_period: string;
  fiscal_year: string;
  cik: string;
  sic: string;
  tickers: string[];
  company_name: string;
  financials: {
    balance_sheet?: Record<string, FinancialItem>;
    income_statement?: Record<string, FinancialItem>;
    cash_flow_statement?: Record<string, FinancialItem>;
    comprehensive_income?: Record<string, FinancialItem>;
  };
}

export interface FinancialItem {
  value: number;
  unit: string;
  label: string;
  order: number;
}

export const polygonService = new PolygonService();
