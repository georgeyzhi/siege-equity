import axios from 'axios';
import {
  EquityToken, StockQuote, StockBar, CompanyInfo, StockSnapshot,
  Portfolio, Transaction, User, TradeResult,
  ManagedPortfolio, PortfolioHolding, PortfolioRiskMetrics,
  PortfolioAnalytics, PerformanceData, ScreeningFilter, ScreeningResult
} from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authApi = {
  register: async (data: { email: string; password: string; firstName: string; lastName: string }) => {
    const response = await api.post<{ user: User; token: string }>('/auth/register', data);
    return response.data;
  },

  login: async (data: { email: string; password: string }) => {
    const response = await api.post<{ user: User; token: string }>('/auth/login', data);
    return response.data;
  },

  googleLogin: async (googleToken: string) => {
    const response = await api.post<{ user: User; token: string }>('/auth/google', { token: googleToken });
    return response.data;
  },

  getMe: async () => {
    const response = await api.get<User>('/auth/me');
    return response.data;
  },
};

// Equity API
export const equityApi = {
  getTokens: async () => {
    const response = await api.get<EquityToken[]>('/equity/tokens');
    return response.data;
  },

  getToken: async (symbol: string) => {
    const response = await api.get<{ token: EquityToken; company: CompanyInfo; currentPrice: number }>(
      `/equity/tokens/${symbol}`
    );
    return response.data;
  },

  buyTokens: async (symbol: string, amount: number, userId: string) => {
    const response = await api.post<TradeResult>('/equity/buy', { symbol, amount, userId });
    return response.data;
  },

  sellTokens: async (symbol: string, amount: number, userId: string) => {
    const response = await api.post<TradeResult>('/equity/sell', { symbol, amount, userId });
    return response.data;
  },

  transfer: async (symbol: string, fromUserId: string, toUserId: string, amount: number) => {
    const response = await api.post<TradeResult>('/equity/transfer', {
      symbol, fromUserId, toUserId, amount
    });
    return response.data;
  },

  getBalance: async (userId: string, symbol: string) => {
    const response = await api.get<{ symbol: string; userId: string; balance: number }>(
      `/equity/balance/${userId}/${symbol}`
    );
    return response.data;
  },
};

// Market API
export const marketApi = {
  getQuote: async (symbol: string) => {
    const response = await api.get<StockQuote>(`/market/quote/${symbol}`);
    return response.data;
  },

  getCompany: async (symbol: string) => {
    const response = await api.get<CompanyInfo>(`/market/company/${symbol}`);
    return response.data;
  },

  getHistory: async (
    symbol: string,
    from?: string,
    to?: string,
    timespan: string = 'day'
  ) => {
    const params = new URLSearchParams({ timespan });
    if (from) params.append('from', from);
    if (to) params.append('to', to);

    const response = await api.get<{ symbol: string; data: StockBar[] }>(
      `/market/history/${symbol}?${params}`
    );
    return response.data;
  },

  getSnapshots: async (symbols: string[]) => {
    const response = await api.get<StockSnapshot[]>(
      `/market/snapshots?symbols=${symbols.join(',')}`
    );
    return response.data;
  },

  search: async (query: string, limit: number = 20) => {
    const response = await api.get<Array<{ symbol: string; name: string; type: string }>>(
      `/market/search?q=${query}&limit=${limit}`
    );
    return response.data;
  },

  getPopular: async () => {
    const response = await api.get<StockSnapshot[]>('/market/popular');
    return response.data;
  },

  getNews: async (symbol?: string, limit: number = 10) => {
    const params = new URLSearchParams();
    if (symbol) params.append('symbol', symbol);
    params.append('limit', limit.toString());
    const response = await api.get(`/market/news?${params}`);
    return response.data;
  },

  getGainers: async () => {
    const response = await api.get('/market/gainers');
    return response.data;
  },

  getLosers: async () => {
    const response = await api.get('/market/losers');
    return response.data;
  },

  getAllTickers: async (limit: number = 100, cursor?: string, type: string = 'CS') => {
    const params = new URLSearchParams();
    params.append('limit', limit.toString());
    params.append('type', type);
    if (cursor) params.append('cursor', cursor);
    const response = await api.get(`/market/tickers?${params}`);
    return response.data;
  },

  getFinancials: async (symbol: string, limit: number = 4) => {
    const response = await api.get(`/market/financials/${symbol}?limit=${limit}`);
    return response.data;
  },

  getBalanceSheet: async (symbol: string, limit: number = 4) => {
    const response = await api.get(`/market/balance-sheet/${symbol}?limit=${limit}`);
    return response.data;
  },

  getIncomeStatement: async (symbol: string, limit: number = 4) => {
    const response = await api.get(`/market/income-statement/${symbol}?limit=${limit}`);
    return response.data;
  },

  getCashFlow: async (symbol: string, limit: number = 4) => {
    const response = await api.get(`/market/cash-flow/${symbol}?limit=${limit}`);
    return response.data;
  },
};

// Portfolio API (Legacy - single user portfolio)
export const portfolioApi = {
  getPortfolio: async (userId: string) => {
    const response = await api.get<Portfolio>(`/portfolio/${userId}`);
    return response.data;
  },

  getTransactions: async (userId: string, limit: number = 50, offset: number = 0) => {
    const response = await api.get<{ transactions: Transaction[]; pagination: any }>(
      `/portfolio/${userId}/transactions?limit=${limit}&offset=${offset}`
    );
    return response.data;
  },

  getPerformance: async (userId: string, period: string = '1M') => {
    const response = await api.get(`/portfolio/${userId}/performance?period=${period}`);
    return response.data;
  },
};

// Multi-Portfolio API
export const portfoliosApi = {
  // Portfolio CRUD
  getPortfolios: async () => {
    const response = await api.get<ManagedPortfolio[]>('/portfolios');
    return response.data;
  },

  createPortfolio: async (data: { name: string; description?: string; currency?: string }) => {
    const response = await api.post<ManagedPortfolio>('/portfolios', data);
    return response.data;
  },

  getPortfolio: async (portfolioId: string) => {
    const response = await api.get<ManagedPortfolio>(`/portfolios/${portfolioId}`);
    return response.data;
  },

  updatePortfolio: async (portfolioId: string, data: { name?: string; description?: string }) => {
    const response = await api.put<ManagedPortfolio>(`/portfolios/${portfolioId}`, data);
    return response.data;
  },

  deletePortfolio: async (portfolioId: string) => {
    await api.delete(`/portfolios/${portfolioId}`);
  },

  // Holdings
  getHoldings: async (portfolioId: string) => {
    const response = await api.get<PortfolioHolding[]>(`/portfolios/${portfolioId}/holdings`);
    return response.data;
  },

  addHolding: async (portfolioId: string, data: { symbol: string; shares: number; avgCostBasis?: number }) => {
    const response = await api.post<PortfolioHolding>(`/portfolios/${portfolioId}/holdings`, data);
    return response.data;
  },

  batchAddHoldings: async (portfolioId: string, holdings: Array<{ symbol: string; shares: number; avgCostBasis?: number }>) => {
    const response = await api.post<PortfolioHolding[]>(`/portfolios/${portfolioId}/holdings/batch`, { holdings });
    return response.data;
  },

  updateHolding: async (portfolioId: string, symbol: string, data: { shares?: number; avgCostBasis?: number }) => {
    const response = await api.put<PortfolioHolding>(`/portfolios/${portfolioId}/holdings/${symbol}`, data);
    return response.data;
  },

  removeHolding: async (portfolioId: string, symbol: string) => {
    await api.delete(`/portfolios/${portfolioId}/holdings/${symbol}`);
  },

  // Analytics
  getRiskMetrics: async (portfolioId: string) => {
    const response = await api.get<PortfolioRiskMetrics>(`/portfolios/${portfolioId}/risk`);
    return response.data;
  },

  getAnalytics: async (portfolioId: string) => {
    const response = await api.get<PortfolioAnalytics>(`/portfolios/${portfolioId}/analytics`);
    return response.data;
  },

  getPerformance: async (portfolioId: string, period: string = '1M') => {
    const response = await api.get<PerformanceData>(`/portfolios/${portfolioId}/performance?period=${period}`);
    return response.data;
  },

  // Transactions
  getTransactions: async () => {
    const response = await api.get<{ transactions: any[] }>('/portfolios/user/transactions');
    return response.data;
  },
};

// Screening API
export const screeningApi = {
  filterStocks: async (filter: ScreeningFilter, limit: number = 100) => {
    const response = await api.post<{ results: ScreeningResult[]; total: number }>('/screening/filter', { ...filter, limit });
    return response.data;
  },

  getSectors: async () => {
    const response = await api.get<string[]>('/screening/sectors');
    return response.data;
  },

  getExchanges: async () => {
    const response = await api.get<string[]>('/screening/exchanges');
    return response.data;
  },
};

export default api;
