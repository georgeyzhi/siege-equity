import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Card,
  CardContent,
  Chip,
  IconButton,
  Skeleton,
  Alert,
  Button,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  ArrowBack,
  TrendingUp,
  TrendingDown,
} from '@mui/icons-material';
import SummaryTab from './SummaryTab';
import RiskTab from './RiskTab';
import AnalyticsTab from './AnalyticsTab';
import HoldingsTab from './HoldingsTab';
import { portfoliosApi } from '../../../services/api';
import { ManagedPortfolio } from '../../../types';

const PortfolioDetailPage: React.FC = () => {
  const { portfolioId } = useParams<{ portfolioId: string }>();
  const navigate = useNavigate();

  const [portfolio, setPortfolio] = useState<ManagedPortfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabValue, setTabValue] = useState(0);

  useEffect(() => {
    if (!portfolioId) return;

    const fetchPortfolio = async () => {
      try {
        setLoading(true);
        const data = await portfoliosApi.getPortfolio(portfolioId);
        setPortfolio(data);
        setError(null);
      } catch (err: any) {
        console.error('Error fetching portfolio:', err);
        setError(err.message || 'Failed to load portfolio');
      } finally {
        setLoading(false);
      }
    };

    fetchPortfolio();
  }, [portfolioId]);

  const formatCurrency = (value: number = 0) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: portfolio?.currency || 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const handleBack = () => {
    navigate('/portfolio');
  };

  if (loading) {
    return (
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <Skeleton variant="circular" width={40} height={40} />
          <Skeleton variant="text" width={200} height={40} />
        </Box>
        <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 2, mb: 3 }} />
        <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 2 }} />
      </Box>
    );
  }

  if (error || !portfolio) {
    return (
      <Box>
        <Button startIcon={<ArrowBack />} onClick={handleBack} sx={{ mb: 2 }}>
          Back to Portfolios
        </Button>
        <Alert severity="error">
          {error || 'Portfolio not found'}
        </Alert>
      </Box>
    );
  }

  const isPositive = (portfolio.unrealizedPL || 0) >= 0;

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <IconButton onClick={handleBack}>
          <ArrowBack />
        </IconButton>
        <Box sx={{ flex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="h4" fontWeight={700}>
              {portfolio.name}
            </Typography>
            <Chip
              label={portfolio.type === 'proposal' ? 'Proposal' : 'Live'}
              size="small"
              color={portfolio.type === 'proposal' ? 'primary' : 'success'}
            />
          </Box>
          {portfolio.description && (
            <Typography variant="body2" color="text.secondary">
              {portfolio.description}
            </Typography>
          )}
        </Box>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Market Value
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {formatCurrency(portfolio.marketValue)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Cost Basis
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {formatCurrency(portfolio.totalCostBasis)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Unrealized P&L
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {isPositive ? (
                  <TrendingUp sx={{ color: 'success.main' }} />
                ) : (
                  <TrendingDown sx={{ color: 'error.main' }} />
                )}
                <Typography
                  variant="h4"
                  fontWeight={700}
                  sx={{ color: isPositive ? 'success.main' : 'error.main' }}
                >
                  {isPositive ? '+' : ''}{formatCurrency(portfolio.unrealizedPL)}
                </Typography>
              </Box>
              <Typography
                variant="body2"
                sx={{ color: isPositive ? 'success.main' : 'error.main' }}
              >
                {isPositive ? '+' : ''}{(portfolio.unrealizedPLPercent || 0).toFixed(2)}%
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Holdings
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {portfolio.holdingsCount || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Card>
        <Tabs
          value={tabValue}
          onChange={(_, v) => setTabValue(v)}
          sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}
        >
          <Tab label="Summary" />
          <Tab label="Risk" />
          <Tab label="Analytics" />
          <Tab label="Holdings" />
        </Tabs>
        <CardContent>
          {tabValue === 0 && <SummaryTab portfolioId={portfolioId!} />}
          {tabValue === 1 && <RiskTab portfolioId={portfolioId!} />}
          {tabValue === 2 && <AnalyticsTab portfolioId={portfolioId!} />}
          {tabValue === 3 && <HoldingsTab portfolioId={portfolioId!} portfolioType={portfolio.type} />}
        </CardContent>
      </Card>
    </Box>
  );
};

export default PortfolioDetailPage;
