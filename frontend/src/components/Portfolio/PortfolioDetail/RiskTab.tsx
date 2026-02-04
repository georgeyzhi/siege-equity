import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  LinearProgress,
  Skeleton,
  Tooltip,
  IconButton,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { Info as InfoIcon } from '@mui/icons-material';
import { portfoliosApi } from '../../../services/api';
import { PortfolioRiskMetrics } from '../../../types';

interface RiskTabProps {
  portfolioId: string;
}

interface MetricCardProps {
  title: string;
  value: string | number;
  description: string;
  color?: 'success' | 'warning' | 'error' | 'primary';
  progress?: number;
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  description,
  color = 'primary',
  progress,
}) => {
  const colorMap = {
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    primary: '#3B82F6',
  };

  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Typography variant="body2" color="text.secondary">
            {title}
          </Typography>
          <Tooltip title={description} arrow>
            <IconButton size="small">
              <InfoIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            </IconButton>
          </Tooltip>
        </Box>
        <Typography variant="h4" fontWeight={700} sx={{ color: colorMap[color], mb: 1 }}>
          {value}
        </Typography>
        {progress !== undefined && (
          <LinearProgress
            variant="determinate"
            value={Math.min(Math.max(progress, 0), 100)}
            sx={{
              height: 6,
              borderRadius: 3,
              bgcolor: 'action.hover',
              '& .MuiLinearProgress-bar': {
                bgcolor: colorMap[color],
                borderRadius: 3,
              },
            }}
          />
        )}
      </CardContent>
    </Card>
  );
};

const RiskTab: React.FC<RiskTabProps> = ({ portfolioId }) => {
  const [metrics, setMetrics] = useState<PortfolioRiskMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRiskMetrics = async () => {
      try {
        setLoading(true);
        const data = await portfoliosApi.getRiskMetrics(portfolioId);
        setMetrics(data);
      } catch (err) {
        console.error('Error fetching risk metrics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRiskMetrics();
  }, [portfolioId]);

  const getRiskLevel = (beta: number): { level: string; color: 'success' | 'warning' | 'error' } => {
    if (beta < 1) return { level: 'Low', color: 'success' };
    if (beta < 1.5) return { level: 'Medium', color: 'warning' };
    return { level: 'High', color: 'error' };
  };

  if (loading) {
    return (
      <Grid container spacing={3}>
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={i}>
            <Skeleton variant="rectangular" height={140} sx={{ borderRadius: 2 }} />
          </Grid>
        ))}
      </Grid>
    );
  }

  if (!metrics) {
    return (
      <Typography color="text.secondary">
        Unable to load risk metrics
      </Typography>
    );
  }

  const riskLevel = getRiskLevel(metrics.beta);

  return (
    <Box>
      {/* Overall Risk Level */}
      <Card sx={{ mb: 3, bgcolor: 'primary.main', color: 'white' }}>
        <CardContent>
          <Typography variant="body2" sx={{ opacity: 0.8 }}>
            Overall Risk Level
          </Typography>
          <Typography variant="h3" fontWeight={700}>
            {riskLevel.level}
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.8 }}>
            Based on portfolio beta and volatility
          </Typography>
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <MetricCard
            title="Beta"
            value={metrics.beta.toFixed(2)}
            description="Measures portfolio volatility relative to the market. Beta > 1 means more volatile than market."
            color={riskLevel.color}
            progress={Math.min(metrics.beta * 50, 100)}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <MetricCard
            title="Volatility"
            value={`${metrics.volatility.toFixed(1)}%`}
            description="Annualized standard deviation of returns. Higher values indicate more price fluctuation."
            color={metrics.volatility < 15 ? 'success' : metrics.volatility < 25 ? 'warning' : 'error'}
            progress={Math.min(metrics.volatility * 4, 100)}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <MetricCard
            title="Sharpe Ratio"
            value={metrics.sharpeRatio.toFixed(2)}
            description="Risk-adjusted return. Higher is better. Above 1 is considered good, above 2 is excellent."
            color={metrics.sharpeRatio < 0.5 ? 'error' : metrics.sharpeRatio < 1 ? 'warning' : 'success'}
            progress={Math.min(metrics.sharpeRatio * 40, 100)}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <MetricCard
            title="Max Drawdown"
            value={`${metrics.maxDrawdown.toFixed(1)}%`}
            description="Maximum observed loss from peak to trough. Lower (less negative) is better."
            color={metrics.maxDrawdown > -10 ? 'success' : metrics.maxDrawdown > -20 ? 'warning' : 'error'}
            progress={Math.min(Math.abs(metrics.maxDrawdown) * 4, 100)}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <MetricCard
            title="Value at Risk (95%)"
            value={`${metrics.var95.toFixed(2)}%`}
            description="Expected maximum daily loss with 95% confidence. Lower (less negative) is better."
            color={metrics.var95 > -2 ? 'success' : metrics.var95 > -4 ? 'warning' : 'error'}
            progress={Math.min(Math.abs(metrics.var95) * 20, 100)}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Last Calculated
              </Typography>
              <Typography variant="h6" fontWeight={600}>
                {new Date(metrics.calculatedAt).toLocaleString()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default RiskTab;
