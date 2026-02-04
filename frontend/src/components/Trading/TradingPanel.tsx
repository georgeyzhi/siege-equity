import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  ToggleButton,
  ToggleButtonGroup,
  Divider,
  Alert,
  CircularProgress,
  InputAdornment,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  Info,
  SwapVert,
} from '@mui/icons-material';
import { useStore } from '../../store/useStore';
import { portfoliosApi } from '../../services/api';
import { ManagedPortfolio } from '../../types';

interface TradingPanelProps {
  symbol?: string;
  currentPrice?: number;
  companyName?: string;
  change?: number;
  changePercent?: number;
}

const TradingPanel: React.FC<TradingPanelProps> = ({
  symbol = 'AAPL',
  currentPrice = 0,
  companyName = 'Apple Inc.',
  change = 0,
  changePercent = 0,
}) => {
  const { user } = useStore();
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [amount, setAmount] = useState<string>('');
  const [limitPrice, setLimitPrice] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Portfolio state
  const [portfolios, setPortfolios] = useState<ManagedPortfolio[]>([]);
  const [selectedPortfolioId, setSelectedPortfolioId] = useState<string>('default-holdings-portfolio');
  const [loadingPortfolios, setLoadingPortfolios] = useState(true);

  // Load portfolios on mount
  useEffect(() => {
    const fetchPortfolios = async () => {
      try {
        setLoadingPortfolios(true);
        const data = await portfoliosApi.getPortfolios();
        // Only show live portfolios for trading
        const livePortfolios = data.filter(p => p.type === 'live');
        setPortfolios(livePortfolios);
        // Default to Default Holdings if available
        const defaultHoldings = livePortfolios.find(p => p.id === 'default-holdings-portfolio');
        if (defaultHoldings) {
          setSelectedPortfolioId(defaultHoldings.id);
        } else if (livePortfolios.length > 0) {
          setSelectedPortfolioId(livePortfolios[0].id);
        }
      } catch (err) {
        console.error('Error fetching portfolios:', err);
      } finally {
        setLoadingPortfolios(false);
      }
    };
    fetchPortfolios();
  }, []);

  const numAmount = parseFloat(amount) || 0;
  const numLimitPrice = parseFloat(limitPrice) || currentPrice;
  const totalCost = numAmount * (orderType === 'MARKET' ? currentPrice : numLimitPrice);

  const handleSideChange = (
    event: React.MouseEvent<HTMLElement>,
    newSide: 'BUY' | 'SELL' | null,
  ) => {
    if (newSide !== null) {
      setSide(newSide);
    }
  };

  const handleOrderTypeChange = (
    event: React.MouseEvent<HTMLElement>,
    newType: 'MARKET' | 'LIMIT' | null,
  ) => {
    if (newType !== null) {
      setOrderType(newType);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      setError('Please login to trade');
      return;
    }

    if (!selectedPortfolioId) {
      setError('Please select a portfolio');
      return;
    }

    if (numAmount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (side === 'BUY') {
        // Add holding to selected portfolio
        await portfoliosApi.addHolding(selectedPortfolioId, {
          symbol,
          shares: numAmount,
          avgCostBasis: orderType === 'MARKET' ? currentPrice : numLimitPrice,
        });
        setSuccess(`Successfully added ${numAmount} shares of ${symbol} to portfolio`);
      } else {
        // For sell, we would need to update/remove holdings
        // For now, just show a message
        await portfoliosApi.addHolding(selectedPortfolioId, {
          symbol,
          shares: -numAmount, // Negative shares to reduce
          avgCostBasis: orderType === 'MARKET' ? currentPrice : numLimitPrice,
        });
        setSuccess(`Successfully sold ${numAmount} shares of ${symbol}`);
      }
      setAmount('');
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Trade failed');
    } finally {
      setLoading(false);
    }
  };

  const quickAmounts = [10, 25, 50, 100];

  return (
    <Card>
      <CardContent>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h5" fontWeight={700}>
              {symbol}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {companyName}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="h5" fontWeight={700}>
              ${currentPrice.toFixed(2)}
            </Typography>
            <Chip
              icon={changePercent >= 0 ? <TrendingUp sx={{ fontSize: 16 }} /> : <TrendingDown sx={{ fontSize: 16 }} />}
              label={`${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%`}
              size="small"
              color={changePercent >= 0 ? 'success' : 'error'}
            />
          </Box>
        </Box>

        <Divider sx={{ mb: 3 }} />

        {/* Portfolio Selector */}
        <FormControl fullWidth sx={{ mb: 3 }}>
          <InputLabel>Target Portfolio</InputLabel>
          <Select
            value={selectedPortfolioId}
            label="Target Portfolio"
            onChange={(e) => setSelectedPortfolioId(e.target.value)}
            disabled={loadingPortfolios}
          >
            {portfolios.map((portfolio) => (
              <MenuItem key={portfolio.id} value={portfolio.id}>
                {portfolio.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {/* Buy/Sell Toggle */}
        <ToggleButtonGroup
          value={side}
          exclusive
          onChange={handleSideChange}
          fullWidth
          sx={{ mb: 3 }}
        >
          <ToggleButton
            value="BUY"
            sx={{
              py: 1.5,
              '&.Mui-selected': {
                bgcolor: 'success.main',
                color: 'white',
                '&:hover': { bgcolor: 'success.dark' },
              },
            }}
          >
            <TrendingUp sx={{ mr: 1 }} />
            Buy
          </ToggleButton>
          <ToggleButton
            value="SELL"
            sx={{
              py: 1.5,
              '&.Mui-selected': {
                bgcolor: 'error.main',
                color: 'white',
                '&:hover': { bgcolor: 'error.dark' },
              },
            }}
          >
            <TrendingDown sx={{ mr: 1 }} />
            Sell
          </ToggleButton>
        </ToggleButtonGroup>

        {/* Order Type */}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Order Type
        </Typography>
        <ToggleButtonGroup
          value={orderType}
          exclusive
          onChange={handleOrderTypeChange}
          fullWidth
          size="small"
          sx={{ mb: 3 }}
        >
          <ToggleButton value="MARKET">Market</ToggleButton>
          <ToggleButton value="LIMIT">Limit</ToggleButton>
        </ToggleButtonGroup>

        {/* Amount Input */}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Number of Shares
        </Typography>
        <TextField
          fullWidth
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SwapVert color="action" />
              </InputAdornment>
            ),
          }}
          sx={{ mb: 2 }}
        />

        {/* Quick Amount Buttons */}
        <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
          {quickAmounts.map((qty) => (
            <Button
              key={qty}
              variant="outlined"
              size="small"
              onClick={() => setAmount(qty.toString())}
              sx={{ flex: 1 }}
            >
              {qty}
            </Button>
          ))}
        </Box>

        {/* Limit Price (if limit order) */}
        {orderType === 'LIMIT' && (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Limit Price
            </Typography>
            <TextField
              fullWidth
              type="number"
              value={limitPrice}
              onChange={(e) => setLimitPrice(e.target.value)}
              placeholder={currentPrice.toString()}
              InputProps={{
                startAdornment: <InputAdornment position="start">$</InputAdornment>,
              }}
              sx={{ mb: 3 }}
            />
          </>
        )}

        <Divider sx={{ mb: 2 }} />

        {/* Order Summary */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Price per Share
            </Typography>
            <Typography variant="body2">
              ${(orderType === 'MARKET' ? currentPrice : numLimitPrice).toFixed(2)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Quantity
            </Typography>
            <Typography variant="body2">
              {numAmount} shares
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Platform Fee (0.1%)
            </Typography>
            <Typography variant="body2">
              ${(totalCost * 0.001).toFixed(2)}
            </Typography>
          </Box>
          <Divider sx={{ my: 1 }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="body1" fontWeight={600}>
              Total {side === 'BUY' ? 'Cost' : 'Proceeds'}
            </Typography>
            <Typography variant="body1" fontWeight={600}>
              ${(totalCost + (side === 'BUY' ? totalCost * 0.001 : -totalCost * 0.001)).toFixed(2)}
            </Typography>
          </Box>
        </Box>

        {/* Alerts */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
            {success}
          </Alert>
        )}

        {/* Submit Button */}
        <Button
          fullWidth
          variant="contained"
          size="large"
          onClick={handleSubmit}
          disabled={loading || numAmount <= 0 || !selectedPortfolioId}
          sx={{
            py: 1.5,
            bgcolor: side === 'BUY' ? 'success.main' : 'error.main',
            '&:hover': {
              bgcolor: side === 'BUY' ? 'success.dark' : 'error.dark',
            },
          }}
        >
          {loading ? (
            <CircularProgress size={24} color="inherit" />
          ) : (
            `${side === 'BUY' ? 'Buy' : 'Sell'} ${numAmount || 0} ${symbol} Shares`
          )}
        </Button>

        {/* Info */}
        <Box sx={{ display: 'flex', alignItems: 'center', mt: 2, gap: 0.5 }}>
          <Info sx={{ fontSize: 16, color: 'text.secondary' }} />
          <Typography variant="caption" color="text.secondary">
            Shares will be added to your selected portfolio
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};

export default TradingPanel;
