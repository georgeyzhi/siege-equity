import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
  Skeleton,
} from '@mui/material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { portfoliosApi } from '../../../services/api';
import { PerformanceData } from '../../../types';

interface SummaryTabProps {
  portfolioId: string;
}

const periods = ['1W', '1M', '3M', '6M', '1Y', 'YTD'];

const SummaryTab: React.FC<SummaryTabProps> = ({ portfolioId }) => {
  const [period, setPeriod] = useState('1M');
  const [performance, setPerformance] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPerformance = async () => {
      try {
        setLoading(true);
        const data = await portfoliosApi.getPerformance(portfolioId, period);
        setPerformance(data);
      } catch (err) {
        console.error('Error fetching performance:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPerformance();
  }, [portfolioId, period]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Transform data for chart
  const chartData = performance?.dates.map((date, index) => ({
    date,
    portfolio: performance.values[index],
    benchmark: performance.benchmarkValues[index],
  })) || [];

  if (loading) {
    return (
      <Box>
        <Skeleton variant="rectangular" height={40} width={300} sx={{ mb: 3 }} />
        <Skeleton variant="rectangular" height={350} sx={{ borderRadius: 2 }} />
      </Box>
    );
  }

  // Show message if no performance data (empty portfolio)
  if (!performance || chartData.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          No Performance Data
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Add holdings to this portfolio to see performance charts.
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" fontWeight={600}>
          Performance
        </Typography>
        <ToggleButtonGroup
          value={period}
          exclusive
          onChange={(_, v) => v && setPeriod(v)}
          size="small"
        >
          {periods.map((p) => (
            <ToggleButton key={p} value={p}>
              {p}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>

      <Box sx={{ width: '100%', height: 350 }}>
        <ResponsiveContainer>
          <LineChart data={chartData}>
            <XAxis
              dataKey="date"
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => {
                const date = new Date(value);
                return `${date.getMonth() + 1}/${date.getDate()}`;
              }}
            />
            <YAxis
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
            />
            <Tooltip
              formatter={(value) => formatCurrency(value as number)}
              labelFormatter={(label) => new Date(label).toLocaleDateString()}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="portfolio"
              name="Portfolio"
              stroke="#3B82F6"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="benchmark"
              name="S&P 500"
              stroke="#9CA3AF"
              strokeWidth={2}
              dot={false}
              strokeDasharray="5 5"
            />
          </LineChart>
        </ResponsiveContainer>
      </Box>

      {performance && chartData.length > 0 && (
        <Box sx={{ display: 'flex', gap: 4, mt: 3, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Starting Value
            </Typography>
            <Typography variant="h6" fontWeight={600}>
              {formatCurrency(chartData[0].portfolio)}
            </Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Current Value
            </Typography>
            <Typography variant="h6" fontWeight={600}>
              {formatCurrency(chartData[chartData.length - 1].portfolio)}
            </Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Period Return
            </Typography>
            <Typography
              variant="h6"
              fontWeight={600}
              sx={{
                color: chartData[chartData.length - 1].portfolio >= chartData[0].portfolio
                  ? 'success.main'
                  : 'error.main',
              }}
            >
              {chartData[chartData.length - 1].portfolio >= chartData[0].portfolio ? '+' : ''}
              {(((chartData[chartData.length - 1].portfolio - chartData[0].portfolio) / chartData[0].portfolio) * 100).toFixed(2)}%
            </Typography>
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default SummaryTab;
