import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  useTheme,
  Avatar,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  TrendingUp,
  TrendingDown,
  AccountBalance,
  ShowChart,
  Star,
  StarBorder,
} from '@mui/icons-material';
import { useStore } from '../../store/useStore';
import { marketApi, portfolioApi } from '../../services/api';
import { StockSnapshot } from '../../types';

// Default watchlist for new users
const DEFAULT_WATCHLIST = [
  'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA', 'JPM', 'V', 'UNH',
  'JNJ', 'WMT', 'MA', 'PG', 'HD'
];

const COMPANY_NAMES: Record<string, string> = {
  'AAPL': 'Apple Inc.',
  'MSFT': 'Microsoft Corp.',
  'GOOGL': 'Alphabet Inc.',
  'AMZN': 'Amazon.com Inc.',
  'NVDA': 'NVIDIA Corp.',
  'META': 'Meta Platforms Inc.',
  'TSLA': 'Tesla Inc.',
  'JPM': 'JPMorgan Chase',
  'V': 'Visa Inc.',
  'UNH': 'UnitedHealth Group',
  'JNJ': 'Johnson & Johnson',
  'WMT': 'Walmart Inc.',
  'MA': 'Mastercard Inc.',
  'PG': 'Procter & Gamble',
  'HD': 'Home Depot Inc.',
};

const getLogoUrl = (symbol: string) => {
  const domains: Record<string, string> = {
    'AAPL': 'apple.com', 'MSFT': 'microsoft.com', 'GOOGL': 'google.com',
    'AMZN': 'amazon.com', 'NVDA': 'nvidia.com', 'META': 'meta.com',
    'TSLA': 'tesla.com', 'JPM': 'jpmorganchase.com', 'V': 'visa.com',
    'UNH': 'unitedhealthgroup.com', 'JNJ': 'jnj.com', 'WMT': 'walmart.com',
    'MA': 'mastercard.com', 'PG': 'pg.com', 'HD': 'homedepot.com',
  };
  const domain = domains[symbol];
  return domain ? `https://logo.clearbit.com/${domain}` : null;
};

interface PortfolioData {
  summary: {
    totalValue: number;
    totalCostBasis: number;
    totalUnrealizedPL: number;
    totalUnrealizedPLPercent: number;
    numberOfPositions: number;
  };
}

const Dashboard: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useStore();
  const [loading, setLoading] = useState(true);
  const [watchlistStocks, setWatchlistStocks] = useState<StockSnapshot[]>([]);
  const [portfolioData, setPortfolioData] = useState<PortfolioData | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  // Initialize default watchlist for new users
  useEffect(() => {
    const savedFavorites = localStorage.getItem('stock-favorites');
    if (!savedFavorites) {
      // Set default watchlist for new users
      localStorage.setItem('stock-favorites', JSON.stringify(DEFAULT_WATCHLIST));
      setFavorites(new Set(DEFAULT_WATCHLIST));
    } else {
      setFavorites(new Set(JSON.parse(savedFavorites)));
    }
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Get user's watchlist
        const savedFavorites = localStorage.getItem('stock-favorites');
        const favoriteSymbols: string[] = savedFavorites ? JSON.parse(savedFavorites) : DEFAULT_WATCHLIST;

        // Fetch watchlist stock data
        if (favoriteSymbols.length > 0) {
          const snapshots = await marketApi.getSnapshots(favoriteSymbols);
          setWatchlistStocks(snapshots);
        }

        // Fetch portfolio if logged in
        if (user?.id) {
          try {
            const portfolio = await portfolioApi.getPortfolio(user.id);
            setPortfolioData(portfolio);
          } catch {
            setPortfolioData({
              summary: { totalValue: 0, totalCostBasis: 0, totalUnrealizedPL: 0, totalUnrealizedPLPercent: 0, numberOfPositions: 0 }
            });
          }
        } else {
          setPortfolioData({
            summary: { totalValue: 0, totalCostBasis: 0, totalUnrealizedPL: 0, totalUnrealizedPLPercent: 0, numberOfPositions: 0 }
          });
        }
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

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

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  if (loading) {
    return (
      <Box>
        <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Dashboard</Typography>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {[1, 2, 3, 4].map((i) => (
            <Grid size={{ xs: 6, md: 3 }} key={i}>
              <Skeleton variant="rectangular" height={100} sx={{ borderRadius: 2 }} />
            </Grid>
          ))}
        </Grid>
        {[...Array(10)].map((_, i) => (
          <Skeleton key={i} variant="rectangular" height={60} sx={{ mb: 1, borderRadius: 1 }} />
        ))}
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>
        Dashboard
      </Typography>

      {/* Portfolio Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Card sx={{ bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50' }}>
            <CardContent sx={{ py: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <AccountBalance sx={{ fontSize: 18, color: 'primary.main' }} />
                <Typography variant="caption" color="text.secondary">Portfolio Value</Typography>
              </Box>
              <Typography variant="h5" fontWeight={700}>
                {formatCurrency(portfolioData?.summary.totalValue || 0)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Card sx={{ bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50' }}>
            <CardContent sx={{ py: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                {(portfolioData?.summary.totalUnrealizedPL || 0) >= 0 ? (
                  <TrendingUp sx={{ fontSize: 18, color: 'success.main' }} />
                ) : (
                  <TrendingDown sx={{ fontSize: 18, color: 'error.main' }} />
                )}
                <Typography variant="caption" color="text.secondary">Today's P&L</Typography>
              </Box>
              <Typography
                variant="h5"
                fontWeight={700}
                sx={{ color: (portfolioData?.summary.totalUnrealizedPL || 0) >= 0 ? 'success.main' : 'error.main' }}
              >
                {(portfolioData?.summary.totalUnrealizedPL || 0) >= 0 ? '+' : ''}
                {formatCurrency(portfolioData?.summary.totalUnrealizedPL || 0)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Card sx={{ bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50' }}>
            <CardContent sx={{ py: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <ShowChart sx={{ fontSize: 18, color: 'info.main' }} />
                <Typography variant="caption" color="text.secondary">Positions</Typography>
              </Box>
              <Typography variant="h5" fontWeight={700}>
                {portfolioData?.summary.numberOfPositions || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Card sx={{ bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50' }}>
            <CardContent sx={{ py: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <AccountBalance sx={{ fontSize: 18, color: 'warning.main' }} />
                <Typography variant="caption" color="text.secondary">Cost Basis</Typography>
              </Box>
              <Typography variant="h5" fontWeight={700}>
                {formatCurrency(portfolioData?.summary.totalCostBasis || 0)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Watchlist */}
      <Card>
        <CardContent sx={{ pb: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <Star sx={{ color: 'warning.main' }} />
            <Typography variant="h6" fontWeight={600}>Watchlist</Typography>
          </Box>
        </CardContent>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell width={40}></TableCell>
                <TableCell>Symbol</TableCell>
                <TableCell align="right">Price</TableCell>
                <TableCell align="right">Change</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {watchlistStocks.map((stock) => {
                const price = stock.day?.close || stock.prevDay?.close || 0;
                const prevClose = stock.prevDay?.close || price;
                // Calculate change ourselves if todaysChange is 0
                const change = stock.todaysChange || (price - prevClose);
                const changePerc = stock.todaysChangePerc || (prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0);
                const isPositive = changePerc >= 0;
                const logoUrl = getLogoUrl(stock.symbol);

                return (
                  <TableRow
                    key={stock.symbol}
                    hover
                    onClick={() => navigate(`/trade/${stock.symbol}`)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell sx={{ pr: 0 }}>
                      <IconButton size="small" onClick={(e) => toggleFavorite(stock.symbol, e)}>
                        {favorites.has(stock.symbol) ? (
                          <Star sx={{ color: 'warning.main', fontSize: 20 }} />
                        ) : (
                          <StarBorder sx={{ fontSize: 20, color: 'text.secondary' }} />
                        )}
                      </IconButton>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar
                          src={logoUrl || undefined}
                          sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 12 }}
                        >
                          {stock.symbol?.slice(0, 2) || '??'}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={600}>{stock.symbol}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {COMPANY_NAMES[stock.symbol] || stock.symbol}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600}>
                        {formatCurrency(price)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.5 }}>
                        {isPositive ? (
                          <TrendingUp sx={{ fontSize: 16, color: 'success.main' }} />
                        ) : (
                          <TrendingDown sx={{ fontSize: 16, color: 'error.main' }} />
                        )}
                        <Box sx={{ textAlign: 'right' }}>
                          <Typography
                            variant="body2"
                            fontWeight={500}
                            sx={{ color: isPositive ? 'success.main' : 'error.main' }}
                          >
                            {isPositive ? '+' : ''}{changePerc.toFixed(2)}%
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ color: isPositive ? 'success.main' : 'error.main' }}
                          >
                            {isPositive ? '+' : ''}{formatCurrency(change)}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
};

export default Dashboard;
