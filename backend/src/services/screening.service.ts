import { polygonService } from './polygon.service';

export interface ScreeningFilter {
  peRatioMin?: number;
  peRatioMax?: number;
  marketCapMin?: number;  // In billions
  marketCapMax?: number;
  dividendYieldMin?: number;
  dividendYieldMax?: number;
  priceMin?: number;
  priceMax?: number;
  sector?: string[];
  exchange?: string[];
}

export interface ScreeningResult {
  symbol: string;
  name: string;
  price: number;
  peRatio?: number;
  marketCap?: number;
  dividendYield?: number;
  sector?: string;
  exchange?: string;
}

// Sector mappings for common stocks
const SECTOR_MAP: Record<string, string> = {
  'AAPL': 'Technology', 'MSFT': 'Technology', 'GOOGL': 'Technology', 'NVDA': 'Technology',
  'META': 'Technology', 'AMZN': 'Consumer Discretionary', 'TSLA': 'Consumer Discretionary',
  'JPM': 'Financials', 'BAC': 'Financials', 'GS': 'Financials', 'MS': 'Financials',
  'C': 'Financials', 'WFC': 'Financials', 'V': 'Financials', 'MA': 'Financials',
  'UNH': 'Healthcare', 'JNJ': 'Healthcare', 'PFE': 'Healthcare', 'MRK': 'Healthcare',
  'ABBV': 'Healthcare', 'LLY': 'Healthcare', 'TMO': 'Healthcare',
  'XOM': 'Energy', 'CVX': 'Energy', 'COP': 'Energy',
  'PG': 'Consumer Staples', 'KO': 'Consumer Staples', 'PEP': 'Consumer Staples',
  'WMT': 'Consumer Staples', 'COST': 'Consumer Staples', 'HD': 'Consumer Discretionary',
  'MCD': 'Consumer Discretionary', 'NKE': 'Consumer Discretionary',
  'DIS': 'Communication Services', 'NFLX': 'Communication Services', 'CMCSA': 'Communication Services',
  'VZ': 'Communication Services', 'T': 'Communication Services',
  'NEE': 'Utilities', 'DUK': 'Utilities', 'SO': 'Utilities',
  'AMT': 'Real Estate', 'PLD': 'Real Estate', 'CCI': 'Real Estate',
  'CAT': 'Industrials', 'BA': 'Industrials', 'HON': 'Industrials', 'UPS': 'Industrials',
  'LMT': 'Industrials', 'RTX': 'Industrials',
  'AVGO': 'Technology', 'ORCL': 'Technology', 'CSCO': 'Technology', 'ADBE': 'Technology',
  'CRM': 'Technology', 'INTC': 'Technology', 'AMD': 'Technology', 'QCOM': 'Technology',
};

// Mock fundamental data (in production, fetch from Polygon API)
const FUNDAMENTALS: Record<string, { peRatio: number; marketCap: number; dividendYield: number }> = {
  'AAPL': { peRatio: 28.5, marketCap: 2850, dividendYield: 0.5 },
  'MSFT': { peRatio: 32.1, marketCap: 2780, dividendYield: 0.8 },
  'GOOGL': { peRatio: 24.3, marketCap: 1750, dividendYield: 0 },
  'AMZN': { peRatio: 52.8, marketCap: 1650, dividendYield: 0 },
  'NVDA': { peRatio: 65.2, marketCap: 1200, dividendYield: 0.04 },
  'META': { peRatio: 22.5, marketCap: 850, dividendYield: 0.4 },
  'TSLA': { peRatio: 48.3, marketCap: 750, dividendYield: 0 },
  'JPM': { peRatio: 11.2, marketCap: 520, dividendYield: 2.4 },
  'BAC': { peRatio: 10.5, marketCap: 280, dividendYield: 2.6 },
  'GS': { peRatio: 12.8, marketCap: 125, dividendYield: 2.2 },
  'MS': { peRatio: 13.5, marketCap: 155, dividendYield: 3.1 },
  'C': { peRatio: 8.2, marketCap: 100, dividendYield: 3.8 },
  'WFC': { peRatio: 10.8, marketCap: 180, dividendYield: 2.5 },
  'V': { peRatio: 28.9, marketCap: 520, dividendYield: 0.8 },
  'MA': { peRatio: 35.2, marketCap: 380, dividendYield: 0.6 },
  'UNH': { peRatio: 22.1, marketCap: 450, dividendYield: 1.4 },
  'JNJ': { peRatio: 15.8, marketCap: 380, dividendYield: 3.0 },
  'PFE': { peRatio: 12.5, marketCap: 160, dividendYield: 5.8 },
  'MRK': { peRatio: 14.2, marketCap: 280, dividendYield: 2.8 },
  'XOM': { peRatio: 12.1, marketCap: 420, dividendYield: 3.5 },
  'CVX': { peRatio: 11.5, marketCap: 280, dividendYield: 4.2 },
  'PG': { peRatio: 25.5, marketCap: 380, dividendYield: 2.4 },
  'KO': { peRatio: 23.8, marketCap: 260, dividendYield: 3.1 },
  'PEP': { peRatio: 24.2, marketCap: 230, dividendYield: 2.8 },
  'WMT': { peRatio: 26.5, marketCap: 420, dividendYield: 1.5 },
  'HD': { peRatio: 21.8, marketCap: 350, dividendYield: 2.5 },
  'MCD': { peRatio: 24.5, marketCap: 200, dividendYield: 2.2 },
  'DIS': { peRatio: 42.5, marketCap: 165, dividendYield: 0 },
  'NFLX': { peRatio: 45.2, marketCap: 190, dividendYield: 0 },
  'AVGO': { peRatio: 28.5, marketCap: 420, dividendYield: 2.0 },
  'ORCL': { peRatio: 22.8, marketCap: 280, dividendYield: 1.5 },
  'CSCO': { peRatio: 14.5, marketCap: 195, dividendYield: 3.0 },
  'ADBE': { peRatio: 38.5, marketCap: 220, dividendYield: 0 },
  'CRM': { peRatio: 85.2, marketCap: 240, dividendYield: 0 },
  'INTC': { peRatio: 18.5, marketCap: 180, dividendYield: 1.5 },
  'AMD': { peRatio: 48.2, marketCap: 220, dividendYield: 0 },
  'QCOM': { peRatio: 15.8, marketCap: 175, dividendYield: 2.2 },
  'CAT': { peRatio: 15.2, marketCap: 155, dividendYield: 1.8 },
  'BA': { peRatio: 35.5, marketCap: 135, dividendYield: 0 },
  'HON': { peRatio: 22.5, marketCap: 135, dividendYield: 2.0 },
  'LMT': { peRatio: 16.8, marketCap: 115, dividendYield: 2.6 },
  'NEE': { peRatio: 28.5, marketCap: 150, dividendYield: 2.5 },
  'AMT': { peRatio: 45.2, marketCap: 95, dividendYield: 3.2 },
};

const AVAILABLE_SECTORS = [
  'Technology',
  'Financials',
  'Healthcare',
  'Consumer Discretionary',
  'Consumer Staples',
  'Energy',
  'Industrials',
  'Communication Services',
  'Utilities',
  'Real Estate',
  'Materials',
];

const AVAILABLE_EXCHANGES = ['NYSE', 'NASDAQ', 'AMEX'];

export class ScreeningService {
  async filterStocks(
    filter: ScreeningFilter,
    limit: number = 100
  ): Promise<{ results: ScreeningResult[]; total: number }> {
    try {
      // Get popular tickers to filter
      const popularSymbols = Object.keys(FUNDAMENTALS);

      // Get current prices
      let snapshots: any[] = [];
      try {
        snapshots = await polygonService.getSnapshots(popularSymbols);
      } catch (error) {
        console.error('Error fetching snapshots:', error);
      }

      const priceMap = new Map<string, number>();
      snapshots.forEach((snap: any) => {
        priceMap.set(snap.symbol, snap.day?.close || snap.prevDay?.close || 0);
      });

      // Apply filters
      const results: ScreeningResult[] = [];

      for (const symbol of popularSymbols) {
        const fundamentals = FUNDAMENTALS[symbol];
        const price = priceMap.get(symbol) || 100;
        const sector = SECTOR_MAP[symbol] || 'Other';

        // Apply filters
        if (filter.peRatioMin !== undefined && fundamentals.peRatio < filter.peRatioMin) continue;
        if (filter.peRatioMax !== undefined && fundamentals.peRatio > filter.peRatioMax) continue;
        if (filter.marketCapMin !== undefined && fundamentals.marketCap < filter.marketCapMin) continue;
        if (filter.marketCapMax !== undefined && fundamentals.marketCap > filter.marketCapMax) continue;
        if (filter.dividendYieldMin !== undefined && fundamentals.dividendYield < filter.dividendYieldMin) continue;
        if (filter.dividendYieldMax !== undefined && fundamentals.dividendYield > filter.dividendYieldMax) continue;
        if (filter.priceMin !== undefined && price < filter.priceMin) continue;
        if (filter.priceMax !== undefined && price > filter.priceMax) continue;
        if (filter.sector && filter.sector.length > 0 && !filter.sector.includes(sector)) continue;

        results.push({
          symbol,
          name: this.getCompanyName(symbol),
          price,
          peRatio: fundamentals.peRatio,
          marketCap: fundamentals.marketCap,
          dividendYield: fundamentals.dividendYield,
          sector,
          exchange: this.getExchange(symbol),
        });
      }

      // Sort by market cap descending
      results.sort((a, b) => (b.marketCap || 0) - (a.marketCap || 0));

      return {
        results: results.slice(0, limit),
        total: results.length,
      };
    } catch (error) {
      console.error('Error filtering stocks:', error);
      return { results: [], total: 0 };
    }
  }

  async getSectors(): Promise<string[]> {
    return AVAILABLE_SECTORS;
  }

  async getExchanges(): Promise<string[]> {
    return AVAILABLE_EXCHANGES;
  }

  private getCompanyName(symbol: string): string {
    const names: Record<string, string> = {
      'AAPL': 'Apple Inc.',
      'MSFT': 'Microsoft Corporation',
      'GOOGL': 'Alphabet Inc.',
      'AMZN': 'Amazon.com Inc.',
      'NVDA': 'NVIDIA Corporation',
      'META': 'Meta Platforms Inc.',
      'TSLA': 'Tesla Inc.',
      'JPM': 'JPMorgan Chase & Co.',
      'BAC': 'Bank of America Corp.',
      'GS': 'Goldman Sachs Group Inc.',
      'MS': 'Morgan Stanley',
      'C': 'Citigroup Inc.',
      'WFC': 'Wells Fargo & Co.',
      'V': 'Visa Inc.',
      'MA': 'Mastercard Inc.',
      'UNH': 'UnitedHealth Group Inc.',
      'JNJ': 'Johnson & Johnson',
      'PFE': 'Pfizer Inc.',
      'MRK': 'Merck & Co. Inc.',
      'XOM': 'Exxon Mobil Corporation',
      'CVX': 'Chevron Corporation',
      'PG': 'Procter & Gamble Co.',
      'KO': 'The Coca-Cola Company',
      'PEP': 'PepsiCo Inc.',
      'WMT': 'Walmart Inc.',
      'HD': 'The Home Depot Inc.',
      'MCD': "McDonald's Corporation",
      'DIS': 'The Walt Disney Company',
      'NFLX': 'Netflix Inc.',
      'AVGO': 'Broadcom Inc.',
      'ORCL': 'Oracle Corporation',
      'CSCO': 'Cisco Systems Inc.',
      'ADBE': 'Adobe Inc.',
      'CRM': 'Salesforce Inc.',
      'INTC': 'Intel Corporation',
      'AMD': 'Advanced Micro Devices Inc.',
      'QCOM': 'QUALCOMM Inc.',
      'CAT': 'Caterpillar Inc.',
      'BA': 'The Boeing Company',
      'HON': 'Honeywell International Inc.',
      'LMT': 'Lockheed Martin Corporation',
      'NEE': 'NextEra Energy Inc.',
      'AMT': 'American Tower Corporation',
    };
    return names[symbol] || symbol;
  }

  private getExchange(symbol: string): string {
    const nasdaq = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA', 'NFLX', 'ADBE', 'CRM', 'INTC', 'AMD', 'QCOM', 'CSCO', 'AVGO'];
    return nasdaq.includes(symbol) ? 'NASDAQ' : 'NYSE';
  }
}

export const screeningService = new ScreeningService();
