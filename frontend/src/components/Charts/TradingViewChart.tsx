import React, { useEffect, useRef, useState } from 'react';
import {
  createChart,
  ColorType,
  CrosshairMode,
  IChartApi,
  ISeriesApi,
  CandlestickData,
  LineData,
  HistogramData,
  UTCTimestamp,
  CandlestickSeries,
  LineSeries,
  HistogramSeries,
  AreaSeries,
} from 'lightweight-charts';
import { Box, ToggleButton, ToggleButtonGroup, useTheme, CircularProgress, Typography } from '@mui/material';
import { marketApi } from '../../services/api';

interface TradingViewChartProps {
  symbol: string;
  height?: number;
}

const timeframes = [
  { label: '1D', days: 1, timespan: 'minute', multiplier: 5, chartType: 'line' },
  { label: '5D', days: 5, timespan: 'minute', multiplier: 15, chartType: 'line' },
  { label: '3M', days: 90, timespan: 'day', multiplier: 1, chartType: 'candle' },
  { label: '6M', days: 180, timespan: 'day', multiplier: 1, chartType: 'candle' },
  { label: '1Y', days: 365, timespan: 'day', multiplier: 1, chartType: 'candle' },
  { label: 'ALL', days: 1825, timespan: 'week', multiplier: 1, chartType: 'candle' },
];

const TradingViewChart: React.FC<TradingViewChartProps> = ({ symbol, height = 400 }) => {
  const theme = useTheme();
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainSeriesRef = useRef<ISeriesApi<'Candlestick'> | ISeriesApi<'Area'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);

  const [timeframe, setTimeframe] = useState('1D'); // Default to 1D
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isDark = theme.palette.mode === 'dark';
  const currentTf = timeframes.find(t => t.label === timeframe) || timeframes[0];
  const isLineChart = currentTf.chartType === 'line';

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: isDark ? '#0F172A' : '#FFFFFF' },
        textColor: isDark ? '#94A3B8' : '#64748B',
      },
      grid: {
        vertLines: { color: isDark ? '#1E293B' : '#F1F5F9' },
        horzLines: { color: isDark ? '#1E293B' : '#F1F5F9' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: isDark ? '#475569' : '#CBD5E1',
          width: 1,
          style: 2,
          labelBackgroundColor: isDark ? '#334155' : '#E2E8F0',
        },
        horzLine: {
          color: isDark ? '#475569' : '#CBD5E1',
          width: 1,
          style: 2,
          labelBackgroundColor: isDark ? '#334155' : '#E2E8F0',
        },
      },
      rightPriceScale: {
        borderColor: isDark ? '#1E293B' : '#E2E8F0',
        scaleMargins: {
          top: 0.1,
          bottom: 0.2,
        },
      },
      timeScale: {
        borderColor: isDark ? '#1E293B' : '#E2E8F0',
        timeVisible: true,
        secondsVisible: false,
      },
    });

    chartRef.current = chart;

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [height, isDark]);

  // Fetch data and create series when symbol or timeframe changes
  useEffect(() => {
    const fetchData = async () => {
      if (!chartRef.current) return;

      setLoading(true);
      setError(null);

      // Remove existing series
      if (mainSeriesRef.current) {
        chartRef.current.removeSeries(mainSeriesRef.current);
        mainSeriesRef.current = null;
      }
      if (volumeSeriesRef.current) {
        chartRef.current.removeSeries(volumeSeriesRef.current);
        volumeSeriesRef.current = null;
      }

      try {
        const tf = timeframes.find(t => t.label === timeframe) || timeframes[0];
        const to = new Date();
        const from = new Date(to.getTime() - tf.days * 24 * 60 * 60 * 1000);

        const response: any = await marketApi.getHistory(
          symbol,
          from.toISOString().split('T')[0],
          to.toISOString().split('T')[0],
          tf.timespan
        );

        const data = response?.data || [];

        if (data.length === 0) {
          setError('No data available for this timeframe');
          return;
        }

        if (tf.chartType === 'line') {
          // Create area chart for 1D (分时图)
          const areaSeries = chartRef.current.addSeries(AreaSeries, {
            lineColor: '#3B82F6',
            topColor: 'rgba(59, 130, 246, 0.4)',
            bottomColor: 'rgba(59, 130, 246, 0.0)',
            lineWidth: 2,
          });

          const lineData: LineData<UTCTimestamp>[] = data.map((bar: any) => ({
            time: Math.floor(bar.timestamp / 1000) as UTCTimestamp,
            value: bar.close,
          }));

          areaSeries.setData(lineData);
          mainSeriesRef.current = areaSeries as any;
        } else {
          // Create candlestick chart for other timeframes
          const candleSeries = chartRef.current.addSeries(CandlestickSeries, {
            upColor: '#10B981',
            downColor: '#EF4444',
            borderUpColor: '#10B981',
            borderDownColor: '#EF4444',
            wickUpColor: '#10B981',
            wickDownColor: '#EF4444',
          });

          const candleData: CandlestickData<UTCTimestamp>[] = data.map((bar: any) => ({
            time: Math.floor(bar.timestamp / 1000) as UTCTimestamp,
            open: bar.open,
            high: bar.high,
            low: bar.low,
            close: bar.close,
          }));

          candleSeries.setData(candleData);
          mainSeriesRef.current = candleSeries as any;

          // Volume series only for candlestick charts
          const volumeSeries = chartRef.current.addSeries(HistogramSeries, {
            color: '#3B82F6',
            priceFormat: { type: 'volume' },
            priceScaleId: '',
          });

          volumeSeries.priceScale().applyOptions({
            scaleMargins: { top: 0.8, bottom: 0 },
          });

          const volumeData: HistogramData<UTCTimestamp>[] = data.map((bar: any, index: number) => {
            const isUp = index === 0 ? true : bar.close >= data[index - 1].close;
            return {
              time: Math.floor(bar.timestamp / 1000) as UTCTimestamp,
              value: bar.volume,
              color: isUp ? 'rgba(16, 185, 129, 0.5)' : 'rgba(239, 68, 68, 0.5)',
            };
          });

          volumeSeries.setData(volumeData);
          volumeSeriesRef.current = volumeSeries;
        }

        // Fit content
        chartRef.current?.timeScale().fitContent();
      } catch (err: any) {
        console.error('Error fetching chart data:', err);
        setError(err.message || 'Failed to load chart data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [symbol, timeframe]);

  return (
    <Box sx={{ position: 'relative' }}>
      {/* Timeframe selector */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
        <ToggleButtonGroup
          value={timeframe}
          exclusive
          onChange={(_, value) => value && setTimeframe(value)}
          size="small"
        >
          {timeframes.map((tf) => (
            <ToggleButton
              key={tf.label}
              value={tf.label}
              sx={{
                px: 1.5,
                py: 0.5,
                fontSize: '0.75rem',
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: 'white',
                  '&:hover': {
                    bgcolor: 'primary.dark',
                  },
                },
              }}
            >
              {tf.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>

      {/* Chart container */}
      <Box
        ref={chartContainerRef}
        sx={{
          width: '100%',
          height,
          borderRadius: 1,
          overflow: 'hidden',
          position: 'relative',
        }}
      />

      {/* Loading overlay */}
      {loading && (
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <CircularProgress size={32} />
          <Typography variant="caption" color="text.secondary">
            Loading chart...
          </Typography>
        </Box>
      )}

      {/* Error message */}
      {error && !loading && (
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
          }}
        >
          <Typography variant="body2" color="error">
            {error}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default TradingViewChart;
