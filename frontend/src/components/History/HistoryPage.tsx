import React, { useEffect, useState } from 'react';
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
  Skeleton,
  Alert,
  TextField,
  InputAdornment,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  Search,
  TrendingUp,
  TrendingDown,
  SwapHoriz,
  Receipt,
} from '@mui/icons-material';
import { useStore } from '../../store/useStore';
import { portfoliosApi } from '../../services/api';

interface PortfolioTransaction {
  id: string;
  txId: string;
  portfolioId: string;
  portfolioName: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  amount: number;
  price: number;
  totalValue: number;
  timestamp: string;
  status: 'COMPLETED' | 'PENDING' | 'FAILED';
}

const HistoryPage: React.FC = () => {
  const { user } = useStore();
  const [transactions, setTransactions] = useState<PortfolioTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        setError(null);
        const data = await portfoliosApi.getTransactions();
        setTransactions(data?.transactions || []);
      } catch (err: any) {
        console.error('Error fetching transactions:', err);
        setError(err.message || 'Failed to load transaction history');
        setTransactions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [user]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'BUY':
        return <TrendingUp sx={{ color: 'success.main' }} />;
      case 'SELL':
        return <TrendingDown sx={{ color: 'error.main' }} />;
      case 'TRANSFER_IN':
      case 'TRANSFER_OUT':
        return <SwapHoriz sx={{ color: 'info.main' }} />;
      default:
        return <Receipt />;
    }
  };

  const getTypeColor = (type: string): 'success' | 'error' | 'info' | 'default' => {
    switch (type) {
      case 'BUY':
        return 'success';
      case 'SELL':
        return 'error';
      case 'TRANSFER_IN':
      case 'TRANSFER_OUT':
        return 'info';
      default:
        return 'default';
    }
  };

  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = tx.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.txId.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'all' || tx.type === typeFilter;
    return matchesSearch && matchesType;
  });

  // Calculate summary stats
  const totalBuys = transactions.filter(t => t.type === 'BUY').reduce((sum, t) => sum + t.totalValue, 0);
  const totalSells = transactions.filter(t => t.type === 'SELL').reduce((sum, t) => sum + t.totalValue, 0);
  const totalTrades = transactions.length;

  if (loading) {
    return (
      <Box>
        <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>
          Transaction History
        </Typography>
        <Card>
          <CardContent>
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} variant="rectangular" height={60} sx={{ mb: 1, borderRadius: 1 }} />
            ))}
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>
        Transaction History
      </Typography>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Total Trades
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {totalTrades}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Total Bought
              </Typography>
              <Typography variant="h4" fontWeight={700} color="success.main">
                {formatCurrency(totalBuys)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Total Sold
              </Typography>
              <Typography variant="h4" fontWeight={700} color="error.main">
                {formatCurrency(totalSells)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {error && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Search by symbol or transaction ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                size="small"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search color="action" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Type</InputLabel>
                <Select
                  value={typeFilter}
                  label="Type"
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <MenuItem value="all">All Types</MenuItem>
                  <MenuItem value="BUY">Buy</MenuItem>
                  <MenuItem value="SELL">Sell</MenuItem>
                  <MenuItem value="TRANSFER_IN">Transfer In</MenuItem>
                  <MenuItem value="TRANSFER_OUT">Transfer Out</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <Chip
                label={`${filteredTransactions.length} transactions`}
                color="primary"
                variant="outlined"
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card>
        {filteredTransactions.length === 0 ? (
          <CardContent>
            <Box
              sx={{
                textAlign: 'center',
                py: 6,
                color: 'text.secondary',
              }}
            >
              <Receipt sx={{ fontSize: 48, mb: 2, opacity: 0.5 }} />
              <Typography variant="h6">No transactions yet</Typography>
              <Typography variant="body2">
                Your trading history will appear here once you make your first trade
              </Typography>
            </Box>
          </CardContent>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Symbol</TableCell>
                  <TableCell>Portfolio</TableCell>
                  <TableCell align="right">Shares</TableCell>
                  <TableCell align="right">Price</TableCell>
                  <TableCell align="right">Total Value</TableCell>
                  <TableCell>Transaction ID</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredTransactions.map((tx) => (
                  <TableRow key={tx.txId} hover>
                    <TableCell>
                      <Typography variant="body2">
                        {formatDate(tx.timestamp)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {getTypeIcon(tx.type)}
                        <Chip
                          label={tx.type.replace('_', ' ')}
                          size="small"
                          color={getTypeColor(tx.type)}
                          variant="outlined"
                        />
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body1" fontWeight={600}>
                        {tx.symbol}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {tx.portfolioName}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2">
                        {tx.amount} shares
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2">
                        {formatCurrency(tx.price)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body1" fontWeight={600}>
                        {formatCurrency(tx.totalValue)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: 'monospace',
                          color: 'text.secondary',
                        }}
                      >
                        {tx.txId.slice(0, 12)}...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Box>
  );
};

export default HistoryPage;
