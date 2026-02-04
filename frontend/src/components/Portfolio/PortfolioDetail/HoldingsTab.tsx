import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Button,
  Skeleton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Avatar,
  Chip,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  TrendingUp,
  TrendingDown,
} from '@mui/icons-material';
import { portfoliosApi } from '../../../services/api';
import { PortfolioHolding } from '../../../types';

interface HoldingsTabProps {
  portfolioId: string;
  portfolioType: 'proposal' | 'live';
}

const getLogoUrl = (symbol: string): string | null => {
  const companyDomains: Record<string, string> = {
    'AAPL': 'apple.com', 'MSFT': 'microsoft.com', 'GOOGL': 'google.com',
    'AMZN': 'amazon.com', 'NVDA': 'nvidia.com', 'META': 'meta.com',
    'TSLA': 'tesla.com', 'JPM': 'jpmorganchase.com', 'V': 'visa.com',
    'BAC': 'bankofamerica.com', 'GS': 'goldmansachs.com', 'MS': 'morganstanley.com',
    'C': 'citigroup.com', 'WFC': 'wellsfargo.com',
  };
  const domain = companyDomains[symbol];
  return domain ? `https://logo.clearbit.com/${domain}` : null;
};

const HoldingsTab: React.FC<HoldingsTabProps> = ({ portfolioId, portfolioType }) => {
  const navigate = useNavigate();
  const [holdings, setHoldings] = useState<PortfolioHolding[]>([]);
  const [loading, setLoading] = useState(true);

  // Add dialog state
  const [addOpen, setAddOpen] = useState(false);
  const [newSymbol, setNewSymbol] = useState('');
  const [newShares, setNewShares] = useState('');
  const [newCostBasis, setNewCostBasis] = useState('');
  const [adding, setAdding] = useState(false);

  // Delete dialog state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteSymbol, setDeleteSymbol] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canEdit = portfolioType === 'live';

  useEffect(() => {
    fetchHoldings();
  }, [portfolioId]);

  const fetchHoldings = async () => {
    try {
      setLoading(true);
      const data = await portfoliosApi.getHoldings(portfolioId);
      setHoldings(data);
    } catch (err) {
      console.error('Error fetching holdings:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number = 0) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const handleAddOpen = () => {
    setNewSymbol('');
    setNewShares('');
    setNewCostBasis('');
    setAddOpen(true);
  };

  const handleAddClose = () => {
    setAddOpen(false);
  };

  const handleAdd = async () => {
    if (!newSymbol.trim() || !newShares) return;

    try {
      setAdding(true);
      await portfoliosApi.addHolding(portfolioId, {
        symbol: newSymbol.trim().toUpperCase(),
        shares: parseFloat(newShares),
        avgCostBasis: newCostBasis ? parseFloat(newCostBasis) : undefined,
      });
      await fetchHoldings();
      handleAddClose();
    } catch (err) {
      console.error('Error adding holding:', err);
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteClick = (symbol: string) => {
    setDeleteSymbol(symbol);
    setDeleteOpen(true);
  };

  const handleDeleteClose = () => {
    setDeleteOpen(false);
    setDeleteSymbol(null);
  };

  const handleDelete = async () => {
    if (!deleteSymbol) return;

    try {
      setDeleting(true);
      await portfoliosApi.removeHolding(portfolioId, deleteSymbol);
      setHoldings(holdings.filter(h => h.symbol !== deleteSymbol));
      handleDeleteClose();
    } catch (err) {
      console.error('Error deleting holding:', err);
    } finally {
      setDeleting(false);
    }
  };

  const handleRowClick = (symbol: string) => {
    navigate(`/trade/${symbol}`);
  };

  if (loading) {
    return (
      <Box>
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} variant="rectangular" height={60} sx={{ mb: 1, borderRadius: 1 }} />
        ))}
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" fontWeight={600}>
          Holdings ({holdings.length})
        </Typography>
        {canEdit && (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={handleAddOpen}
          >
            Add Holding
          </Button>
        )}
      </Box>

      {holdings.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <Typography color="text.secondary">
            No holdings in this portfolio.
          </Typography>
          {canEdit && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAddOpen}
              sx={{ mt: 2 }}
            >
              Add Your First Holding
            </Button>
          )}
        </Box>
      ) : (
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Asset</TableCell>
                <TableCell align="right">Shares</TableCell>
                <TableCell align="right">Avg Cost</TableCell>
                <TableCell align="right">Current Price</TableCell>
                <TableCell align="right">Market Value</TableCell>
                <TableCell align="right">Weight</TableCell>
                <TableCell align="right">P&L</TableCell>
                {canEdit && <TableCell align="right">Actions</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {holdings.map((holding) => {
                const logoUrl = getLogoUrl(holding.symbol);
                const isPositive = (holding.unrealizedPL || 0) >= 0;

                return (
                  <TableRow
                    key={holding.symbol}
                    hover
                    onClick={() => handleRowClick(holding.symbol)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar
                          src={logoUrl || undefined}
                          sx={{ width: 36, height: 36, bgcolor: 'primary.main', fontSize: 12 }}
                        >
                          {holding.symbol?.slice(0, 2) || '??'}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={600}>
                            {holding.symbol}
                          </Typography>
                          {holding.sector && (
                            <Chip label={holding.sector} size="small" sx={{ height: 18, fontSize: 10 }} />
                          )}
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2">{holding.shares.toLocaleString()}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2">{formatCurrency(holding.avgCostBasis)}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2">{formatCurrency(holding.currentPrice)}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={500}>
                        {formatCurrency(holding.marketValue)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2">{(holding.weight || 0).toFixed(1)}%</Typography>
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
                            {isPositive ? '+' : ''}{formatCurrency(holding.unrealizedPL || 0)}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ color: isPositive ? 'success.main' : 'error.main' }}
                          >
                            {isPositive ? '+' : ''}{(holding.unrealizedPLPercent || 0).toFixed(2)}%
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    {canEdit && (
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteClick(holding.symbol);
                          }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Add Holding Dialog */}
      <Dialog open={addOpen} onClose={handleAddClose} maxWidth="sm" fullWidth>
        <DialogTitle>Add Holding</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Symbol"
              value={newSymbol}
              onChange={(e) => setNewSymbol(e.target.value.toUpperCase())}
              fullWidth
              required
              autoFocus
              placeholder="e.g., AAPL"
            />
            <TextField
              label="Number of Shares"
              value={newShares}
              onChange={(e) => setNewShares(e.target.value)}
              fullWidth
              required
              type="number"
              inputProps={{ min: 0, step: 0.01 }}
            />
            <TextField
              label="Average Cost Basis (optional)"
              value={newCostBasis}
              onChange={(e) => setNewCostBasis(e.target.value)}
              fullWidth
              type="number"
              inputProps={{ min: 0, step: 0.01 }}
              helperText="Leave empty to use current market price"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleAddClose} disabled={adding}>
            Cancel
          </Button>
          <Button
            onClick={handleAdd}
            variant="contained"
            disabled={!newSymbol.trim() || !newShares || adding}
          >
            {adding ? 'Adding...' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onClose={handleDeleteClose}>
        <DialogTitle>Remove Holding</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to remove {deleteSymbol} from this portfolio?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteClose} disabled={deleting}>
            Cancel
          </Button>
          <Button
            onClick={handleDelete}
            color="error"
            variant="contained"
            disabled={deleting}
          >
            {deleting ? 'Removing...' : 'Remove'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default HoldingsTab;
