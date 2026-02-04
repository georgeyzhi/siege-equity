import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Skeleton,
  useTheme,
  IconButton,
  Tabs,
  Tab,
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  Star,
  StarBorder,
} from '@mui/icons-material';
import { Sparklines, SparklinesLine, SparklinesSpots } from 'react-sparklines';
import { marketApi } from '../../services/api';
import { StockSnapshot } from '../../types';

// Company metadata
const COMPANY_NAMES: Record<string, string> = {
  'AAPL': 'Apple Inc.',
  'MSFT': 'Microsoft Corp.',
  'GOOGL': 'Alphabet Inc.',
  'AMZN': 'Amazon.com Inc.',
  'NVDA': 'NVIDIA Corp.',
  'META': 'Meta Platforms Inc.',
  'TSLA': 'Tesla Inc.',
  'BRK.B': 'Berkshire Hathaway',
  'JPM': 'JPMorgan Chase',
  'V': 'Visa Inc.',
  'UNH': 'UnitedHealth Group',
  'JNJ': 'Johnson & Johnson',
  'WMT': 'Walmart Inc.',
  'MA': 'Mastercard Inc.',
  'PG': 'Procter & Gamble',
  'HD': 'Home Depot Inc.',
  'XOM': 'Exxon Mobil Corp.',
  'COST': 'Costco Wholesale',
  'CVX': 'Chevron Corp.',
  'ABBV': 'AbbVie Inc.',
  'MRK': 'Merck & Co.',
  'PEP': 'PepsiCo Inc.',
  'KO': 'Coca-Cola Co.',
  'LLY': 'Eli Lilly & Co.',
  'BAC': 'Bank of America',
  'AVGO': 'Broadcom Inc.',
  'ORCL': 'Oracle Corp.',
  'TMO': 'Thermo Fisher Scientific',
  'MCD': "McDonald's Corp.",
  'CSCO': 'Cisco Systems',
};

// Generate simulated sparkline data based on price change
const generateSparklineData = (change: number, price: number): number[] => {
  const points = 20;
  const data: number[] = [];
  const volatility = Math.abs(change) * 0.5 + 1;
  let current = price * (1 - change / 100);

  for (let i = 0; i < points; i++) {
    const progress = i / (points - 1);
    const trend = (price - current) * progress;
    const noise = (Math.random() - 0.5) * volatility;
    data.push(current + trend + noise);
  }

  // Ensure last point is close to current price
  data[data.length - 1] = price;
  return data;
};

interface StockWithSparkline extends StockSnapshot {
  sparklineData: number[];
}

const Watchlist: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const [stocks, setStocks] = useState<StockWithSparkline[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const [gainers, setGainers] = useState<StockWithSparkline[]>([]);
  const [losers, setLosers] = useState<StockWithSparkline[]>([]);

  useEffect(() => {
    const fetchStocks = async () => {
      try {
        setLoading(true);

        // Fetch all data in parallel
        const [popularData, gainersData, losersData] = await Promise.all([
          marketApi.getPopular(),
          marketApi.getGainers().catch(() => []),
          marketApi.getLosers().catch(() => []),
        ]);

        // Add sparkline data to each stock
        const addSparklines = (data: StockSnapshot[]) =>
          data.map((stock: StockSnapshot) => ({
            ...stock,
            sparklineData: generateSparklineData(
              stock.todaysChangePerc ?? 0,
              stock.day?.close || stock.prevDay?.close || 100
            ),
          }));

        // Sort by volume (highest first)
        const sortByVolume = (a: StockWithSparkline, b: StockWithSparkline) => {
          const volA = a.day?.volume || a.prevDay?.volume || 0;
          const volB = b.day?.volume || b.prevDay?.volume || 0;
          return volB - volA;
        };

        setStocks(addSparklines(popularData).sort(sortByVolume));
        setGainers(addSparklines(gainersData).slice(0, 10));
        setLosers(addSparklines(losersData).slice(0, 10));
      } catch (err: any) {
        console.error('Error fetching stocks:', err);
        setError(err.message || 'Failed to load market data');
      } finally {
        setLoading(false);
      }
    };

    fetchStocks();

    // Refresh every 30 seconds
    const interval = setInterval(fetchStocks, 30000);
    return () => clearInterval(interval);
  }, []);

  // Load favorites from localStorage
  useEffect(() => {
    const savedFavorites = localStorage.getItem('stock-favorites');
    if (savedFavorites) {
      setFavorites(new Set(JSON.parse(savedFavorites)));
    }
  }, []);

  const toggleFavorite = (symbol: string, event: React.MouseEvent) => {
    event.stopPropagation();
    const newFavorites = new Set(favorites);
    if (newFavorites.has(symbol)) {
      newFavorites.delete(symbol);
    } else {
      newFavorites.add(symbol);
    }
    setFavorites(newFavorites);
    localStorage.setItem('stock-favorites', JSON.stringify(Array.from(newFavorites)));
  };

  const handleRowClick = (symbol: string) => {
    navigate(`/trade/${symbol}`);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatVolume = (value: number) => {
    if (value >= 1e9) return (value / 1e9).toFixed(2) + 'B';
    if (value >= 1e6) return (value / 1e6).toFixed(2) + 'M';
    if (value >= 1e3) return (value / 1e3).toFixed(2) + 'K';
    return value.toString();
  };

  // Filter and sort stocks based on tab
  let displayStocks: StockWithSparkline[] = [];

  if (tabValue === 0) {
    // Popular - sorted by volume
    displayStocks = stocks;
  } else if (tabValue === 1) {
    // Watchlist (favorites)
    displayStocks = stocks.filter(stock => favorites.has(stock.symbol));
  } else if (tabValue === 2) {
    // Top Gainers - use real API data
    displayStocks = gainers;
  } else if (tabValue === 3) {
    // Top Losers - use real API data
    displayStocks = losers;
  }

  if (loading) {
    return (
      <Box>
        <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>
          Markets
        </Typography>
        <Card>
          <CardContent>
            {[...Array(10)].map((_, i) => (
              <Skeleton key={i} variant="rectangular" height={72} sx={{ mb: 1, borderRadius: 1 }} />
            ))}
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
        Markets
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Use the search bar above to find any stock by ticker or company name
      </Typography>

      {/* Tabs */}
      <Tabs
        value={tabValue}
        onChange={(_, v) => setTabValue(v)}
        sx={{ mb: 2 }}
      >
        <Tab label="Popular" />
        <Tab label={`Watchlist (${favorites.size})`} />
        <Tab label="Top Gainers" />
        <Tab label="Top Losers" />
      </Tabs>

      {error && (
        <Typography color="error" sx={{ mb: 2 }}>
          {error}
        </Typography>
      )}

      {displayStocks.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography color="text.secondary">
              {tabValue === 1
                ? 'No stocks in your watchlist. Click the star icon to add favorites.'
                : 'No stocks found.'}
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell width={40}></TableCell>
                  <TableCell>Company</TableCell>
                  <TableCell align="right">Price</TableCell>
                  <TableCell align="center" sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                    7D Chart
                  </TableCell>
                  <TableCell align="right">Change</TableCell>
                  <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                    Volume
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {displayStocks.map((stock) => {
                  const currentPrice = stock.day?.close || stock.prevDay?.close || 0;
                  const prevClose = stock.prevDay?.close || currentPrice;
                  const change = stock.todaysChange || (currentPrice - prevClose);
                  const changePercent = stock.todaysChangePerc || (prevClose > 0 ? ((currentPrice - prevClose) / prevClose) * 100 : 0);
                  const isPositive = changePercent >= 0;
                  const sparklineColor = isPositive
                    ? theme.palette.success.main
                    : theme.palette.error.main;

                  return (
                    <TableRow
                      key={stock.symbol}
                      hover
                      onClick={() => handleRowClick(stock.symbol)}
                      sx={{
                        cursor: 'pointer',
                        '&:hover': {
                          bgcolor: 'action.hover',
                        },
                      }}
                    >
                      {/* Favorite Star */}
                      <TableCell sx={{ pr: 0 }}>
                        <IconButton
                          size="small"
                          onClick={(e) => toggleFavorite(stock.symbol, e)}
                        >
                          {favorites.has(stock.symbol) ? (
                            <Star sx={{ color: 'warning.main', fontSize: 20 }} />
                          ) : (
                            <StarBorder sx={{ fontSize: 20, color: 'text.secondary' }} />
                          )}
                        </IconButton>
                      </TableCell>

                      {/* Company Info - No Avatar */}
                      <TableCell>
                        <Box>
                          <Typography variant="body1" fontWeight={600}>
                            {stock.symbol}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 200, display: 'block' }}>
                            {COMPANY_NAMES[stock.symbol] || stock.symbol}
                          </Typography>
                        </Box>
                      </TableCell>

                      {/* Price */}
                      <TableCell align="right">
                        <Typography variant="body1" fontWeight={600}>
                          {formatCurrency(stock.day?.close || stock.prevDay?.close || 0)}
                        </Typography>
                      </TableCell>

                      {/* Sparkline Chart */}
                      <TableCell align="center" sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                        <Box sx={{ width: 100, height: 32, display: 'inline-block' }}>
                          <Sparklines data={stock.sparklineData} width={100} height={32}>
                            <SparklinesLine color={sparklineColor} style={{ strokeWidth: 1.5, fill: 'none' }} />
                            <SparklinesSpots size={2} style={{ fill: sparklineColor }} />
                          </Sparklines>
                        </Box>
                      </TableCell>

                      {/* Change */}
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.5 }}>
                          {isPositive ? (
                            <TrendingUp sx={{ fontSize: 18, color: 'success.main' }} />
                          ) : (
                            <TrendingDown sx={{ fontSize: 18, color: 'error.main' }} />
                          )}
                          <Box sx={{ textAlign: 'right' }}>
                            <Typography
                              variant="body2"
                              fontWeight={600}
                              sx={{ color: isPositive ? 'success.main' : 'error.main' }}
                            >
                              {isPositive ? '+' : ''}{changePercent.toFixed(2)}%
                            </Typography>
                            <Typography variant="caption" sx={{ color: isPositive ? 'success.main' : 'error.main' }}>
                              {isPositive ? '+' : ''}{formatCurrency(change)}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>

                      {/* Volume */}
                      <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                        <Typography variant="body2">
                          {formatVolume(stock.day?.volume || stock.prevDay?.volume || 0)}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
    </Box>
  );
};

export default Watchlist;
