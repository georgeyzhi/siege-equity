// Equity Token Types
export interface EquityToken {
  symbol: string;
  companyName: string;
  totalSupply: number;
  availableSupply: number;
  pricePerToken: number;
  issuedAt: string;
  lastUpdated: string;
  marketPrice?: number;
  premium?: number;
}

// Market Data Types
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
  day: {
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    vwap: number;
  };
  prevDay: {
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    vwap: number;
  };
}

// Portfolio Types
export interface PortfolioItem {
  symbol: string;
  companyName: string;
  balance: number;
  avgPurchasePrice: number;
  currentPrice: number;
  totalValue: number;
  profitLoss: number;
  profitLossPercentage: number;
  currentMarketPrice?: number;
  unrealizedPL?: number;
  unrealizedPLPercent?: number;
}

export interface PortfolioSummary {
  totalValue: number;
  totalCostBasis: number;
  totalUnrealizedPL: number;
  totalUnrealizedPLPercent: number;
  numberOfPositions: number;
}

export interface Portfolio {
  userId: string;
  holdings: PortfolioItem[];
  summary: PortfolioSummary;
}

// Transaction Types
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

// User Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  kycVerified: boolean;
  avatar?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Trade Types
export interface TradeOrder {
  symbol: string;
  side: 'BUY' | 'SELL';
  amount: number;
  orderType: 'MARKET' | 'LIMIT';
  limitPrice?: number;
}

export interface TradeResult {
  success: boolean;
  transaction: {
    txId: string;
    timestamp: string;
  };
  summary: {
    symbol: string;
    amount: number;
    pricePerToken: number;
    totalCost?: number;
    totalValue?: number;
  };
}

// ============ Multi-Portfolio Types ============

export interface ManagedPortfolio {
  id: string;
  name: string;
  ownerId: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'CNY';
  type: 'proposal' | 'live';
  description?: string;
  createdAt: string;
  updatedAt: string;
  // Computed fields from summary
  marketValue?: number;
  totalCostBasis?: number;
  unrealizedPL?: number;
  unrealizedPLPercent?: number;
  dayChange?: number;
  dayChangePercent?: number;
  holdingsCount?: number;
}

export interface PortfolioHolding {
  id: string;
  portfolioId: string;
  symbol: string;
  shares: number;
  avgCostBasis: number;
  addedAt: string;
  // Enriched fields
  companyName?: string;
  currentPrice?: number;
  marketValue?: number;
  unrealizedPL?: number;
  unrealizedPLPercent?: number;
  weight?: number;
  sector?: string;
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

export interface PerformanceData {
  dates: string[];
  values: number[];
  benchmarkValues: number[];
}

// ============ Screening Types ============

export interface ScreeningFilter {
  peRatioMin?: number;
  peRatioMax?: number;
  marketCapMin?: number;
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
