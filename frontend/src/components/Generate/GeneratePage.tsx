import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Slider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Chip,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  Search as SearchIcon,
  FilterList as FilterIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { screeningApi, portfoliosApi } from '../../services/api';
import { ScreeningFilter, ScreeningResult, ManagedPortfolio } from '../../types';

const GeneratePage: React.FC = () => {
  // Filter state
  const [filters, setFilters] = useState<ScreeningFilter>({
    peRatioMin: 0,
    peRatioMax: 100,
    marketCapMin: 0,
    marketCapMax: 3000,
    dividendYieldMin: 0,
    dividendYieldMax: 10,
    priceMin: 0,
    priceMax: 1000,
    sector: [],
  });

  const [sectors, setSectors] = useState<string[]>([]);

  // Results state
  const [results, setResults] = useState<ScreeningResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [selectedSymbols, setSelectedSymbols] = useState<Set<string>>(new Set());

  // Portfolio selection state
  const [portfolioDialogOpen, setPortfolioDialogOpen] = useState(false);
  const [portfolios, setPortfolios] = useState<ManagedPortfolio[]>([]);
  const [sharesPerStock, setSharesPerStock] = useState('10');
  const [adding, setAdding] = useState(false);

  // Load sectors on mount
  useEffect(() => {
    const fetchSectors = async () => {
      try {
        const data = await screeningApi.getSectors();
        setSectors(data);
      } catch (err) {
        console.error('Error fetching sectors:', err);
      }
    };
    fetchSectors();
  }, []);

  const handleSearch = async () => {
    try {
      setLoading(true);
      const response = await screeningApi.filterStocks(filters, 100);
      setResults(response.results);
      setSearched(true);
      setSelectedSymbols(new Set());
    } catch (err) {
      console.error('Error filtering stocks:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFilters({
      peRatioMin: 0,
      peRatioMax: 100,
      marketCapMin: 0,
      marketCapMax: 3000,
      dividendYieldMin: 0,
      dividendYieldMax: 10,
      priceMin: 0,
      priceMax: 1000,
      sector: [],
    });
    setResults([]);
    setSearched(false);
    setSelectedSymbols(new Set());
  };

  const handleSelectAll = () => {
    if (selectedSymbols.size === results.length) {
      setSelectedSymbols(new Set());
    } else {
      setSelectedSymbols(new Set(results.map(r => r.symbol)));
    }
  };

  const handleToggleSelect = (symbol: string) => {
    const newSelected = new Set(selectedSymbols);
    if (newSelected.has(symbol)) {
      newSelected.delete(symbol);
    } else {
      newSelected.add(symbol);
    }
    setSelectedSymbols(newSelected);
  };

  const handleOpenPortfolioDialog = async () => {
    try {
      const data = await portfoliosApi.getPortfolios();
      // Only show live portfolios for adding
      setPortfolios(data.filter(p => p.type === 'live'));
      setPortfolioDialogOpen(true);
    } catch (err) {
      console.error('Error fetching portfolios:', err);
    }
  };

  const handleAddToPortfolio = async (portfolioId: string) => {
    try {
      setAdding(true);
      const holdings = Array.from(selectedSymbols).map(symbol => ({
        symbol,
        shares: parseFloat(sharesPerStock) || 10,
      }));
      await portfoliosApi.batchAddHoldings(portfolioId, holdings);
      setPortfolioDialogOpen(false);
      setSelectedSymbols(new Set());
    } catch (err) {
      console.error('Error adding to portfolio:', err);
    } finally {
      setAdding(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatMarketCap = (value: number) => {
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}T`;
    return `$${value.toFixed(0)}B`;
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>
        Generate Portfolio
      </Typography>

      <Grid container spacing={3}>
        {/* Filter Panel */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                <FilterIcon />
                <Typography variant="h6" fontWeight={600}>
                  Screening Filters
                </Typography>
              </Box>

              {/* P/E Ratio */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  P/E Ratio: {filters.peRatioMin} - {filters.peRatioMax === 100 ? '100+' : filters.peRatioMax}
                </Typography>
                <Slider
                  value={[filters.peRatioMin || 0, filters.peRatioMax || 100]}
                  onChange={(_, value) => {
                    const [min, max] = value as number[];
                    setFilters({ ...filters, peRatioMin: min, peRatioMax: max });
                  }}
                  min={0}
                  max={100}
                  valueLabelDisplay="auto"
                />
              </Box>

              {/* Market Cap */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Market Cap: {formatMarketCap(filters.marketCapMin || 0)} - {formatMarketCap(filters.marketCapMax || 3000)}
                </Typography>
                <Slider
                  value={[filters.marketCapMin || 0, filters.marketCapMax || 3000]}
                  onChange={(_, value) => {
                    const [min, max] = value as number[];
                    setFilters({ ...filters, marketCapMin: min, marketCapMax: max });
                  }}
                  min={0}
                  max={3000}
                  step={10}
                  valueLabelDisplay="auto"
                  valueLabelFormat={formatMarketCap}
                />
              </Box>

              {/* Dividend Yield */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Dividend Yield: {filters.dividendYieldMin}% - {filters.dividendYieldMax}%
                </Typography>
                <Slider
                  value={[filters.dividendYieldMin || 0, filters.dividendYieldMax || 10]}
                  onChange={(_, value) => {
                    const [min, max] = value as number[];
                    setFilters({ ...filters, dividendYieldMin: min, dividendYieldMax: max });
                  }}
                  min={0}
                  max={10}
                  step={0.1}
                  valueLabelDisplay="auto"
                  valueLabelFormat={(v) => `${v}%`}
                />
              </Box>

              {/* Price Range */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Price Range: ${filters.priceMin} - ${filters.priceMax}
                </Typography>
                <Slider
                  value={[filters.priceMin || 0, filters.priceMax || 1000]}
                  onChange={(_, value) => {
                    const [min, max] = value as number[];
                    setFilters({ ...filters, priceMin: min, priceMax: max });
                  }}
                  min={0}
                  max={1000}
                  step={10}
                  valueLabelDisplay="auto"
                  valueLabelFormat={(v) => `$${v}`}
                />
              </Box>

              {/* Sector */}
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Sector</InputLabel>
                <Select
                  multiple
                  value={filters.sector || []}
                  label="Sector"
                  onChange={(e) => setFilters({ ...filters, sector: e.target.value as string[] })}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {(selected as string[]).map((value) => (
                        <Chip key={value} label={value} size="small" />
                      ))}
                    </Box>
                  )}
                >
                  {sectors.map((sector) => (
                    <MenuItem key={sector} value={sector}>
                      <Checkbox checked={(filters.sector || []).includes(sector)} />
                      {sector}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* Buttons */}
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                  variant="contained"
                  startIcon={<SearchIcon />}
                  onClick={handleSearch}
                  disabled={loading}
                  fullWidth
                >
                  {loading ? 'Searching...' : 'Search'}
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleReset}
                  disabled={loading}
                >
                  Reset
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Results */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" fontWeight={600}>
                  Results {results.length > 0 && `(${results.length})`}
                </Typography>
                {selectedSymbols.size > 0 && (
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={handleOpenPortfolioDialog}
                  >
                    Add {selectedSymbols.size} to Portfolio
                  </Button>
                )}
              </Box>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                  <CircularProgress />
                </Box>
              ) : !searched ? (
                <Alert severity="info">
                  Configure your filters and click "Search" to find matching stocks.
                </Alert>
              ) : results.length === 0 ? (
                <Alert severity="warning">
                  No stocks found matching your criteria. Try adjusting your filters.
                </Alert>
              ) : (
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={selectedSymbols.size === results.length && results.length > 0}
                            indeterminate={selectedSymbols.size > 0 && selectedSymbols.size < results.length}
                            onChange={handleSelectAll}
                          />
                        </TableCell>
                        <TableCell>Company</TableCell>
                        <TableCell align="right">Price</TableCell>
                        <TableCell align="right">P/E</TableCell>
                        <TableCell align="right">Mkt Cap</TableCell>
                        <TableCell align="right">Div Yield</TableCell>
                        <TableCell>Sector</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {results.map((stock) => (
                        <TableRow
                          key={stock.symbol}
                          hover
                          onClick={() => handleToggleSelect(stock.symbol)}
                          sx={{ cursor: 'pointer' }}
                        >
                          <TableCell padding="checkbox">
                            <Checkbox
                              checked={selectedSymbols.has(stock.symbol)}
                              onClick={(e) => e.stopPropagation()}
                              onChange={() => handleToggleSelect(stock.symbol)}
                            />
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                              <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 12 }}>
                                {stock.symbol?.slice(0, 2) || '??'}
                              </Avatar>
                              <Box>
                                <Typography variant="body2" fontWeight={600}>
                                  {stock.symbol}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 150, display: 'block' }}>
                                  {stock.name}
                                </Typography>
                              </Box>
                            </Box>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2">{formatCurrency(stock.price)}</Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2">{stock.peRatio?.toFixed(1) || '-'}</Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2">{formatMarketCap(stock.marketCap || 0)}</Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2">{stock.dividendYield?.toFixed(1) || '0'}%</Typography>
                          </TableCell>
                          <TableCell>
                            <Chip label={stock.sector || 'N/A'} size="small" />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Add to Portfolio Dialog */}
      <Dialog open={portfolioDialogOpen} onClose={() => setPortfolioDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add to Portfolio</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Select a portfolio to add {selectedSymbols.size} stocks to:
          </Typography>

          <TextField
            label="Shares per stock"
            value={sharesPerStock}
            onChange={(e) => setSharesPerStock(e.target.value)}
            type="number"
            fullWidth
            sx={{ mb: 2 }}
            inputProps={{ min: 1 }}
          />

          {portfolios.length === 0 ? (
            <Alert severity="info">
              You don't have any live portfolios. Create one first from the Portfolio page.
            </Alert>
          ) : (
            <List>
              {portfolios.map((portfolio) => (
                <ListItem key={portfolio.id} disablePadding>
                  <ListItemButton
                    onClick={() => handleAddToPortfolio(portfolio.id)}
                    disabled={adding}
                  >
                    <ListItemText
                      primary={portfolio.name}
                      secondary={`${portfolio.holdingsCount || 0} holdings`}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPortfolioDialogOpen(false)} disabled={adding}>
            Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default GeneratePage;
