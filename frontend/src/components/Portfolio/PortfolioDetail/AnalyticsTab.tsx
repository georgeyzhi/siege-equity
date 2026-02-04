import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Skeleton,
  LinearProgress,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
} from 'recharts';
import { portfoliosApi } from '../../../services/api';
import { PortfolioAnalytics } from '../../../types';

interface AnalyticsTabProps {
  portfolioId: string;
}

const COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#6366F1', '#EC4899', '#14B8A6'];

const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ portfolioId }) => {
  const [analytics, setAnalytics] = useState<PortfolioAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const data = await portfoliosApi.getAnalytics(portfolioId);
        setAnalytics(data);
      } catch (err) {
        console.error('Error fetching analytics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [portfolioId]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (loading) {
    return (
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Skeleton variant="rectangular" height={350} sx={{ borderRadius: 2 }} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Skeleton variant="rectangular" height={350} sx={{ borderRadius: 2 }} />
        </Grid>
      </Grid>
    );
  }

  if (!analytics) {
    return (
      <Typography color="text.secondary">
        Unable to load analytics
      </Typography>
    );
  }

  return (
    <Box>
      <Grid container spacing={3}>
        {/* Sector Allocation */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
                Sector Allocation
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Box sx={{ width: 200, height: 200 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={analytics.sectorAllocation}
                        dataKey="weight"
                        nameKey="sector"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                      >
                        {analytics.sectorAllocation.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => `${(value as number).toFixed(1)}%`}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
                <Box sx={{ flex: 1, pl: 2 }}>
                  {analytics.sectorAllocation.map((sector, index) => (
                    <Box key={sector.sector} sx={{ mb: 1.5 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box
                            sx={{
                              width: 12,
                              height: 12,
                              borderRadius: '50%',
                              bgcolor: COLORS[index % COLORS.length],
                            }}
                          />
                          <Typography variant="body2">{sector.sector}</Typography>
                        </Box>
                        <Typography variant="body2" fontWeight={500}>
                          {sector.weight.toFixed(1)}%
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Concentration Risk */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 3 }}>
                Concentration Risk
              </Typography>

              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Herfindahl-Hirschman Index (HHI)
                  </Typography>
                  <Typography variant="body2" fontWeight={500}>
                    {analytics.concentrationRisk.herfindahlIndex.toFixed(0)}
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={Math.min(analytics.concentrationRisk.herfindahlIndex / 100, 100)}
                  sx={{
                    height: 8,
                    borderRadius: 4,
                    bgcolor: 'action.hover',
                    '& .MuiLinearProgress-bar': {
                      bgcolor: analytics.concentrationRisk.herfindahlIndex < 1500 ? 'success.main' :
                        analytics.concentrationRisk.herfindahlIndex < 2500 ? 'warning.main' : 'error.main',
                      borderRadius: 4,
                    },
                  }}
                />
                <Typography variant="caption" color="text.secondary">
                  {analytics.concentrationRisk.herfindahlIndex < 1500 ? 'Diversified' :
                    analytics.concentrationRisk.herfindahlIndex < 2500 ? 'Moderately Concentrated' : 'Highly Concentrated'}
                </Typography>
              </Box>

              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Top 5 Holdings Weight
                  </Typography>
                  <Typography variant="body2" fontWeight={500}>
                    {analytics.concentrationRisk.top5Weight.toFixed(1)}%
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={analytics.concentrationRisk.top5Weight}
                  sx={{
                    height: 8,
                    borderRadius: 4,
                    bgcolor: 'action.hover',
                    '& .MuiLinearProgress-bar': {
                      bgcolor: 'primary.main',
                      borderRadius: 4,
                    },
                  }}
                />
              </Box>

              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Top 10 Holdings Weight
                  </Typography>
                  <Typography variant="body2" fontWeight={500}>
                    {analytics.concentrationRisk.top10Weight.toFixed(1)}%
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={analytics.concentrationRisk.top10Weight}
                  sx={{
                    height: 8,
                    borderRadius: 4,
                    bgcolor: 'action.hover',
                    '& .MuiLinearProgress-bar': {
                      bgcolor: 'secondary.main',
                      borderRadius: 4,
                    },
                  }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Top Holdings */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
                Top Holdings by Weight
              </Typography>
              <Box sx={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <BarChart
                    data={analytics.topHoldings}
                    layout="vertical"
                    margin={{ left: 80 }}
                  >
                    <XAxis
                      type="number"
                      domain={[0, 'dataMax']}
                      tickFormatter={(value) => `${value.toFixed(0)}%`}
                    />
                    <YAxis
                      type="category"
                      dataKey="symbol"
                      width={80}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(value, name) => [
                        name === 'weight' ? `${(value as number).toFixed(1)}%` : formatCurrency(value as number),
                        name === 'weight' ? 'Weight' : 'Market Value'
                      ]}
                    />
                    <Bar dataKey="weight" fill="#3B82F6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AnalyticsTab;
