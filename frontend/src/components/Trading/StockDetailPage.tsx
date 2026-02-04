import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Skeleton,
  useTheme,
  IconButton,
  Avatar,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
  Chip,
  Link,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  ArrowBack,
  TrendingUp,
  TrendingDown,
  Star,
  StarBorder,
  OpenInNew,
  Schedule,
} from '@mui/icons-material';
import { marketApi } from '../../services/api';
import TradingViewChart from '../Charts/TradingViewChart';
import TradingPanel from './TradingPanel';
import FundamentalData from './FundamentalData';

interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  prevClose: number;
  volume: number;
}

interface CompanyInfo {
  name: string;
  description?: string;
  marketCap?: number;
  homepage?: string;
  logo?: string;
}

interface NewsItem {
  id: string;
  title: string;
  author: string;
  publishedUtc: string;
  articleUrl: string;
  imageUrl?: string;
  description?: string;
  publisher: {
    name: string;
    logoUrl?: string;
  };
}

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

const getLogoUrl = (symbol: string) => {
  const companyDomains: Record<string, string> = {
    'AAPL': 'apple.com', 'MSFT': 'microsoft.com', 'GOOGL': 'google.com',
    'AMZN': 'amazon.com', 'NVDA': 'nvidia.com', 'META': 'meta.com',
    'TSLA': 'tesla.com', 'JPM': 'jpmorganchase.com', 'V': 'visa.com',
    'MA': 'mastercard.com', 'WMT': 'walmart.com', 'HD': 'homedepot.com',
    'COST': 'costco.com', 'PEP': 'pepsico.com', 'KO': 'coca-cola.com',
    'MCD': 'mcdonalds.com', 'BAC': 'bankofamerica.com', 'ORCL': 'oracle.com',
  };
  const domain = companyDomains[symbol];
  return domain ? `https://logo.clearbit.com/${domain}` : null;
};

const StockDetailPage: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { symbol = 'AAPL' } = useParams<{ symbol: string }>();

  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tabValue, setTabValue] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);

  const companyName = company?.name || COMPANY_NAMES[symbol] || symbol;
  const logoUrl = company?.logo || getLogoUrl(symbol);

  // Load favorites
  useEffect(() => {
    const savedFavorites = localStorage.getItem('stock-favorites');
    if (savedFavorites) {
      const favorites = new Set(JSON.parse(savedFavorites));
      setIsFavorite(favorites.has(symbol));
    }
  }, [symbol]);

  // Fetch data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch snapshot for accurate price and change data
        const snapshots = await marketApi.getSnapshots([symbol]);
        const snapshot = snapshots[0];

        if (snapshot) {
          const price = snapshot.day?.close || snapshot.prevDay?.close || 0;
          const prevClose = snapshot.prevDay?.close || price;
          const change = snapshot.todaysChange || (price - prevClose);
          const changePercent = snapshot.todaysChangePerc || (prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0);

          setQuote({
            symbol,
            price,
            change,
            changePercent,
            open: snapshot.day?.open || snapshot.prevDay?.open || price,
            high: snapshot.day?.high || snapshot.prevDay?.high || price,
            low: snapshot.day?.low || snapshot.prevDay?.low || price,
            prevClose,
            volume: snapshot.day?.volume || snapshot.prevDay?.volume || 0,
          });
        }

        // Fetch company info
        try {
          const companyData = await marketApi.getCompany(symbol);
          setCompany(companyData);
        } catch (e) {
          console.log('Company info not available');
        }

        // Fetch news
        try {
          const newsData = await marketApi.getNews(symbol, 5);
          setNews(newsData);
        } catch (e) {
          console.log('News not available');
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Refresh data every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [symbol]);

  const toggleFavorite = () => {
    const savedFavorites = localStorage.getItem('stock-favorites');
    const favorites = new Set(savedFavorites ? JSON.parse(savedFavorites) : []);

    if (favorites.has(symbol)) {
      favorites.delete(symbol);
    } else {
      favorites.add(symbol);
    }

    localStorage.setItem('stock-favorites', JSON.stringify(Array.from(favorites)));
    setIsFavorite(!isFavorite);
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

  const formatMarketCap = (value?: number) => {
    if (!value) return 'N/A';
    if (value >= 1e12) return '$' + (value / 1e12).toFixed(2) + 'T';
    if (value >= 1e9) return '$' + (value / 1e9).toFixed(2) + 'B';
    if (value >= 1e6) return '$' + (value / 1e6).toFixed(2) + 'M';
    return formatCurrency(value);
  };

  const formatTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHrs < 1) return 'Just now';
    if (diffHrs < 24) return `${diffHrs}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const isPositive = (quote?.changePercent ?? 0) >= 0;
  const priceColor = isPositive ? theme.palette.success.main : theme.palette.error.main;

  if (loading && !quote) {
    return (
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <IconButton onClick={() => navigate(-1)}>
            <ArrowBack />
          </IconButton>
          <Skeleton variant="circular" width={48} height={48} />
          <Box>
            <Skeleton variant="text" width={100} height={32} />
            <Skeleton variant="text" width={150} height={20} />
          </Box>
        </Box>
        <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 2, mb: 3 }} />
      </Box>
    );
  }

  return (
    <Box>
      {/* Header - Futu Style */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          mb: 3,
          pb: 2,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton onClick={() => navigate('/markets')} size="small">
            <ArrowBack />
          </IconButton>
          <Avatar
            src={logoUrl || undefined}
            sx={{ width: 56, height: 56, bgcolor: 'primary.main', fontSize: 18 }}
          >
            {symbol?.slice(0, 2) || '??'}
          </Avatar>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="h5" fontWeight={700}>
                {symbol}
              </Typography>
              <Chip label="US" size="small" variant="outlined" />
              <IconButton size="small" onClick={toggleFavorite}>
                {isFavorite ? (
                  <Star sx={{ color: 'warning.main' }} />
                ) : (
                  <StarBorder />
                )}
              </IconButton>
            </Box>
            <Typography variant="body2" color="text.secondary">
              {companyName}
            </Typography>
          </Box>
        </Box>

        {/* Price Section */}
        <Box sx={{ textAlign: 'right' }}>
          <Typography variant="h3" fontWeight={700} sx={{ color: priceColor }}>
            {formatCurrency(quote?.price ?? 0)}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'flex-end' }}>
            {isPositive ? (
              <TrendingUp sx={{ color: priceColor, fontSize: 20 }} />
            ) : (
              <TrendingDown sx={{ color: priceColor, fontSize: 20 }} />
            )}
            <Typography variant="h6" sx={{ color: priceColor }}>
              {isPositive ? '+' : ''}{formatCurrency(quote?.change ?? 0)} ({isPositive ? '+' : ''}{(quote?.changePercent ?? 0).toFixed(2)}%)
            </Typography>
          </Box>
          <Typography variant="caption" color="text.secondary">
            Real-time · USD
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Main Content */}
        <Grid size={{ xs: 12, lg: 8 }}>
          {/* Chart Card */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <TradingViewChart symbol={symbol} height={450} />
            </CardContent>
          </Card>

          {/* Tabs: Overview / News / Financials */}
          <Card>
            <Tabs
              value={tabValue}
              onChange={(_, v) => setTabValue(v)}
              sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}
            >
              <Tab label="Overview" />
              <Tab label="News" />
              <Tab label="About" />
            </Tabs>

            <CardContent>
              {/* Overview Tab */}
              {tabValue === 0 && (
                <Grid container spacing={2}>
                  {[
                    { label: 'Open', value: formatCurrency(quote?.open ?? 0) },
                    { label: 'Previous Close', value: formatCurrency(quote?.prevClose ?? 0) },
                    { label: 'Day High', value: formatCurrency(quote?.high ?? 0) },
                    { label: 'Day Low', value: formatCurrency(quote?.low ?? 0) },
                    { label: 'Volume', value: formatVolume(quote?.volume ?? 0) },
                    { label: 'Market Cap', value: formatMarketCap(company?.marketCap) },
                  ].map((stat) => (
                    <Grid size={{ xs: 6, sm: 4, md: 2 }} key={stat.label}>
                      <Box
                        sx={{
                          p: 1.5,
                          borderRadius: 1,
                          bgcolor: 'action.hover',
                          textAlign: 'center',
                        }}
                      >
                        <Typography variant="caption" color="text.secondary" display="block">
                          {stat.label}
                        </Typography>
                        <Typography variant="body1" fontWeight={600}>
                          {stat.value}
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              )}

              {/* News Tab */}
              {tabValue === 1 && (
                <Box>
                  {news.length === 0 ? (
                    <Typography color="text.secondary" textAlign="center" py={4}>
                      No news available for {symbol}
                    </Typography>
                  ) : (
                    <List disablePadding>
                      {news.map((item, index) => (
                        <React.Fragment key={item.id}>
                          <ListItem
                            alignItems="flex-start"
                            component={Link}
                            href={item.articleUrl}
                            target="_blank"
                            sx={{
                              px: 0,
                              py: 2,
                              textDecoration: 'none',
                              color: 'inherit',
                              '&:hover': { bgcolor: 'action.hover' },
                            }}
                          >
                            {item.imageUrl && (
                              <ListItemAvatar sx={{ mr: 2 }}>
                                <Avatar
                                  variant="rounded"
                                  src={item.imageUrl}
                                  sx={{ width: 80, height: 60 }}
                                />
                              </ListItemAvatar>
                            )}
                            <ListItemText
                              primary={
                                <Typography variant="body1" fontWeight={500} gutterBottom>
                                  {item.title}
                                </Typography>
                              }
                              secondary={
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                                  <Typography variant="caption" color="text.secondary">
                                    {item.publisher.name}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">•</Typography>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <Schedule sx={{ fontSize: 12 }} />
                                    <Typography variant="caption" color="text.secondary">
                                      {formatTimeAgo(item.publishedUtc)}
                                    </Typography>
                                  </Box>
                                  <OpenInNew sx={{ fontSize: 12, ml: 'auto', color: 'text.secondary' }} />
                                </Box>
                              }
                            />
                          </ListItem>
                          {index < news.length - 1 && <Divider />}
                        </React.Fragment>
                      ))}
                    </List>
                  )}
                </Box>
              )}

              {/* About Tab */}
              {tabValue === 2 && (
                <Box>
                  {company?.description ? (
                    <>
                      <Typography variant="body2" color="text.secondary" paragraph>
                        {company.description}
                      </Typography>
                      {company.homepage && (
                        <Link href={company.homepage} target="_blank" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          Visit Website <OpenInNew sx={{ fontSize: 14 }} />
                        </Link>
                      )}
                    </>
                  ) : (
                    <Typography color="text.secondary" textAlign="center" py={4}>
                      Company information not available
                    </Typography>
                  )}
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Fundamental Data */}
          <Box sx={{ mt: 3 }}>
            <FundamentalData symbol={symbol} />
          </Box>
        </Grid>

        {/* Trading Panel - Right Side */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Box sx={{ position: 'sticky', top: 80 }}>
            <TradingPanel
              symbol={symbol}
              currentPrice={quote?.price ?? 0}
              companyName={companyName}
              change={quote?.change ?? 0}
              changePercent={quote?.changePercent ?? 0}
            />
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default StockDetailPage;
