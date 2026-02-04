import React, { useState, useEffect } from 'react';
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
  Chip,
  IconButton,
  Skeleton,
  useTheme,
  LinearProgress,
  Alert,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  TrendingUp,
  TrendingDown,
  MoreVert,
  PieChart as PieChartIcon,
} from '@mui/icons-material';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { useStore } from '../../store/useStore';
import { portfolioApi } from '../../services/api';
import { PortfolioItem } from '../../types';

const COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#6366F1'];

const Portfolio: React.FC = () => {
  const theme = useTheme();
  const { user } = useStore();
  const [loading, setLoading] = useState(true);
  const [holdings, setHoldings] = useState<PortfolioItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPortfolio = async () => {
      if (!user?.id) {
        setLoading(false);
        setError('Please log in to view your portfolio');
        return;
      }

      try {
        setError(null);
        const response = await portfolioApi.getPortfolio(user.id);

        // Map the response holdings to PortfolioItem format
        const portfolioItems: PortfolioItem[] = (response.holdings || []).map((h: any) => ({
          symbol: h.symbol,
          companyName: h.companyName || h.symbol,
          balance: h.balance,
          avgPurchasePrice: h.avgPurchasePrice,
          currentPrice: h.currentMarketPrice || h.currentPrice || h.avgPurchasePrice,
          totalValue: h.currentValue || h.totalValue || h.balance * h.avgPurchasePrice,
          profitLoss: h.unrealizedPL || 0,
          profitLossPercentage: h.unrealizedPLPercent || 0,
        }));

        setHoldings(portfolioItems);
      } catch (err: any) {
        console.error('Error fetching portfolio:', err);
        if (err.response?.status === 404) {
          // No holdings yet - this is normal for new users
          setHoldings([]);
        } else {
          setError(err.message || 'Failed to load portfolio');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchPortfolio();
  }, [user]);

  const totalValue = holdings.reduce((sum, h) => sum + h.totalValue, 0);
  const totalCost = holdings.reduce((sum, h) => sum + h.balance * h.avgPurchasePrice, 0);
  const totalPL = totalValue - totalCost;
  const totalPLPercent = totalCost > 0 ? (totalPL / totalCost) * 100 : 0;

  const pieData = holdings.map((h) => ({
    name: h.symbol,
    value: h.totalValue,
  }));

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={200} height={40} />
        <Grid container spacing={3} sx={{ mt: 2 }}>
          {[1, 2, 3, 4].map((i) => (
            <Grid size={{ xs: 12, sm: 6, md: 3 }} key={i}>
              <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 2 }} />
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>
        Portfolio
      </Typography>

      {error && (
        <Alert severity="info" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {holdings.length === 0 && !loading && !error && (
        <Alert severity="info" sx={{ mb: 3 }}>
          You don't have any holdings yet. Start trading to build your portfolio!
        </Alert>
      )}

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Total Value
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {formatCurrency(totalValue)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Total Cost Basis
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {formatCurrency(totalCost)}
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
              <Typography
                variant="h4"
                fontWeight={700}
                sx={{ color: totalPL >= 0 ? 'success.main' : 'error.main' }}
              >
                {totalPL >= 0 ? '+' : ''}{formatCurrency(totalPL)}
              </Typography>
              <Chip
                icon={totalPL >= 0 ? <TrendingUp sx={{ fontSize: 16 }} /> : <TrendingDown sx={{ fontSize: 16 }} />}
                label={`${totalPL >= 0 ? '+' : ''}${totalPLPercent.toFixed(2)}%`}
                size="small"
                color={totalPL >= 0 ? 'success' : 'error'}
                sx={{ mt: 1 }}
              />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Positions
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {holdings.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Holdings Table */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
                Holdings
              </Typography>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Asset</TableCell>
                      <TableCell align="right">Quantity</TableCell>
                      <TableCell align="right">Avg Cost</TableCell>
                      <TableCell align="right">Current Price</TableCell>
                      <TableCell align="right">Total Value</TableCell>
                      <TableCell align="right">P&L</TableCell>
                      <TableCell align="right"></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {holdings.map((holding) => (
                      <TableRow key={holding.symbol} hover>
                        <TableCell>
                          <Box>
                            <Typography variant="body2" fontWeight={600}>
                              {holding.symbol}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {holding.companyName}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="right">
                          {holding.balance} tokens
                        </TableCell>
                        <TableCell align="right">
                          {formatCurrency(holding.avgPurchasePrice)}
                        </TableCell>
                        <TableCell align="right">
                          {formatCurrency(holding.currentPrice)}
                        </TableCell>
                        <TableCell align="right">
                          <Typography fontWeight={500}>
                            {formatCurrency(holding.totalValue)}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Box sx={{ textAlign: 'right' }}>
                            <Typography
                              variant="body2"
                              fontWeight={500}
                              sx={{ color: holding.profitLoss >= 0 ? 'success.main' : 'error.main' }}
                            >
                              {holding.profitLoss >= 0 ? '+' : ''}{formatCurrency(holding.profitLoss)}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{ color: holding.profitLossPercentage >= 0 ? 'success.main' : 'error.main' }}
                            >
                              {holding.profitLossPercentage >= 0 ? '+' : ''}
                              {holding.profitLossPercentage.toFixed(2)}%
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="right">
                          <IconButton size="small">
                            <MoreVert />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Allocation Chart */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PieChartIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6" fontWeight={600}>
                  Allocation
                </Typography>
              </Box>
              <Box sx={{ width: '100%', height: 250, overflow: 'hidden' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value))}
                      contentStyle={{
                        backgroundColor: theme.palette.background.paper,
                        border: `1px solid ${theme.palette.divider}`,
                        borderRadius: 8,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </Box>

              {/* Allocation List */}
              <Box sx={{ mt: 2 }}>
                {holdings.map((holding, index) => {
                  const percentage = (holding.totalValue / totalValue) * 100;
                  return (
                    <Box key={holding.symbol} sx={{ mb: 1.5 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2">{holding.symbol}</Typography>
                        <Typography variant="body2" fontWeight={500}>
                          {percentage.toFixed(1)}%
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={percentage}
                        sx={{
                          height: 6,
                          borderRadius: 3,
                          bgcolor: 'action.hover',
                          '& .MuiLinearProgress-bar': {
                            bgcolor: COLORS[index % COLORS.length],
                            borderRadius: 3,
                          },
                        }}
                      />
                    </Box>
                  );
                })}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Portfolio;
