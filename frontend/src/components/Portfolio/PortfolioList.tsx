import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Skeleton,
  Alert,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { Add as AddIcon } from '@mui/icons-material';
import PortfolioCard from './PortfolioCard';
import { portfoliosApi } from '../../services/api';
import { ManagedPortfolio } from '../../types';

const PortfolioList: React.FC = () => {
  const [portfolios, setPortfolios] = useState<ManagedPortfolio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCurrency, setNewCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'CNY'>('USD');
  const [creating, setCreating] = useState(false);

  // Context menu state
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedPortfolio, setSelectedPortfolio] = useState<ManagedPortfolio | null>(null);

  // Delete dialog state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchPortfolios();
  }, []);

  const fetchPortfolios = async () => {
    try {
      setLoading(true);
      const data = await portfoliosApi.getPortfolios();
      setPortfolios(data);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching portfolios:', err);
      setError(err.message || 'Failed to load portfolios');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOpen = () => {
    setNewName('');
    setNewDescription('');
    setNewCurrency('USD');
    setCreateOpen(true);
  };

  const handleCreateClose = () => {
    setCreateOpen(false);
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;

    try {
      setCreating(true);
      const portfolio = await portfoliosApi.createPortfolio({
        name: newName.trim(),
        description: newDescription.trim() || undefined,
        currency: newCurrency,
      });
      setPortfolios([...portfolios, portfolio]);
      handleCreateClose();
    } catch (err: any) {
      console.error('Error creating portfolio:', err);
      setError(err.message || 'Failed to create portfolio');
    } finally {
      setCreating(false);
    }
  };

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>, portfolio: ManagedPortfolio) => {
    setMenuAnchor(event.currentTarget);
    setSelectedPortfolio(portfolio);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    // Don't clear selectedPortfolio here - it's needed for delete dialog
  };

  const handleDeleteClick = () => {
    handleMenuClose();
    setDeleteOpen(true);
  };

  const handleDeleteClose = () => {
    setDeleteOpen(false);
    setSelectedPortfolio(null);
  };

  const handleDelete = async () => {
    if (!selectedPortfolio) return;

    try {
      setDeleting(true);
      await portfoliosApi.deletePortfolio(selectedPortfolio.id);
      setPortfolios(portfolios.filter(p => p.id !== selectedPortfolio.id));
      handleDeleteClose();
    } catch (err: any) {
      console.error('Error deleting portfolio:', err);
      setError(err.message || 'Failed to delete portfolio');
    } finally {
      setDeleting(false);
    }
  };

  // Separate proposals and live portfolios
  const proposals = portfolios.filter(p => p.type === 'proposal');
  const livePortfolios = portfolios.filter(p => p.type === 'live');

  if (loading) {
    return (
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Skeleton variant="text" width={200} height={40} />
          <Skeleton variant="rectangular" width={150} height={40} sx={{ borderRadius: 1 }} />
        </Box>
        <Grid container spacing={3}>
          {[1, 2, 3, 4].map((i) => (
            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={i}>
              <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 2 }} />
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>
          Portfolios
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreateOpen}
        >
          Create Portfolio
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Proposal Portfolios */}
      {proposals.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
            Proposal Portfolios
          </Typography>
          <Grid container spacing={3}>
            {proposals.map((portfolio) => (
              <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={portfolio.id}>
                <PortfolioCard portfolio={portfolio} />
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Live Portfolios */}
      <Box>
        <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
          My Portfolios
        </Typography>
        {livePortfolios.length === 0 ? (
          <Alert severity="info">
            You don't have any portfolios yet. Click "Create Portfolio" to get started.
          </Alert>
        ) : (
          <Grid container spacing={3}>
            {livePortfolios.map((portfolio) => (
              <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={portfolio.id}>
                <PortfolioCard
                  portfolio={portfolio}
                  onMenuClick={handleMenuClick}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      {/* Context Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleDeleteClick}>Delete</MenuItem>
      </Menu>

      {/* Create Portfolio Dialog */}
      <Dialog open={createOpen} onClose={handleCreateClose} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Portfolio</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Portfolio Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              fullWidth
              required
              autoFocus
            />
            <TextField
              label="Description"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              fullWidth
              multiline
              rows={2}
            />
            <FormControl fullWidth>
              <InputLabel>Currency</InputLabel>
              <Select
                value={newCurrency}
                label="Currency"
                onChange={(e) => setNewCurrency(e.target.value as any)}
              >
                <MenuItem value="USD">USD - US Dollar</MenuItem>
                <MenuItem value="EUR">EUR - Euro</MenuItem>
                <MenuItem value="GBP">GBP - British Pound</MenuItem>
                <MenuItem value="CNY">CNY - Chinese Yuan</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCreateClose} disabled={creating}>
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            variant="contained"
            disabled={!newName.trim() || creating}
          >
            {creating ? 'Creating...' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onClose={handleDeleteClose}>
        <DialogTitle>Delete Portfolio</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{selectedPortfolio?.name}"? This action cannot be undone.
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
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PortfolioList;
