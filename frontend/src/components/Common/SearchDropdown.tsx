import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  InputBase,
  Paper,
  Typography,
  Avatar,
  CircularProgress,
  ClickAwayListener,
  Popper,
  alpha,
  useTheme,
} from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';
import { marketApi } from '../../services/api';

interface SearchResult {
  symbol: string;
  name: string;
  type?: string;
}

interface SearchDropdownProps {
  placeholder?: string;
  minSearchLength?: number;
  debounceMs?: number;
  maxWidth?: number | string;
}

const getLogoUrl = (symbol: string): string | null => {
  const companyDomains: Record<string, string> = {
    'AAPL': 'apple.com',
    'MSFT': 'microsoft.com',
    'GOOGL': 'google.com',
    'AMZN': 'amazon.com',
    'NVDA': 'nvidia.com',
    'META': 'meta.com',
    'TSLA': 'tesla.com',
    'BRK.B': 'berkshirehathaway.com',
    'JPM': 'jpmorganchase.com',
    'V': 'visa.com',
    'UNH': 'unitedhealthgroup.com',
    'JNJ': 'jnj.com',
    'WMT': 'walmart.com',
    'MA': 'mastercard.com',
    'PG': 'pg.com',
    'HD': 'homedepot.com',
    'XOM': 'exxonmobil.com',
    'COST': 'costco.com',
    'CVX': 'chevron.com',
    'ABBV': 'abbvie.com',
    'MRK': 'merck.com',
    'PEP': 'pepsico.com',
    'KO': 'coca-cola.com',
    'LLY': 'lilly.com',
    'BAC': 'bankofamerica.com',
    'AVGO': 'broadcom.com',
    'ORCL': 'oracle.com',
    'TMO': 'thermofisher.com',
    'MCD': 'mcdonalds.com',
    'CSCO': 'cisco.com',
    'GS': 'goldmansachs.com',
    'MS': 'morganstanley.com',
    'C': 'citigroup.com',
    'WFC': 'wellsfargo.com',
  };
  const domain = companyDomains[symbol];
  return domain ? `https://logo.clearbit.com/${domain}` : null;
};

const SearchDropdown: React.FC<SearchDropdownProps> = ({
  placeholder = 'Search stocks...',
  minSearchLength = 1,
  debounceMs = 300,
  maxWidth = 400,
}) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Debounced search
  useEffect(() => {
    if (query.length < minSearchLength) {
      setResults([]);
      setOpen(false);
      return;
    }

    const searchStocks = async () => {
      setLoading(true);
      try {
        const data = await marketApi.search(query, 15);
        setResults(data);
        setOpen(data.length > 0);
        setSelectedIndex(-1);
      } catch (err) {
        console.error('Search error:', err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(searchStocks, debounceMs);
    return () => clearTimeout(timer);
  }, [query, minSearchLength, debounceMs]);

  const handleSelect = (symbol: string) => {
    navigate(`/trade/${symbol}`);
    setQuery('');
    setResults([]);
    setOpen(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < results.length) {
          handleSelect(results[selectedIndex].symbol);
        }
        break;
      case 'Escape':
        setOpen(false);
        inputRef.current?.blur();
        break;
    }
  };

  const handleClickAway = () => {
    setOpen(false);
  };

  return (
    <ClickAwayListener onClickAway={handleClickAway}>
      <Box
        ref={anchorRef}
        sx={{
          position: 'relative',
          borderRadius: 2,
          backgroundColor: alpha(theme.palette.common.black, 0.05),
          '&:hover': {
            backgroundColor: alpha(theme.palette.common.black, 0.08),
          },
          width: { xs: '100%', sm: 'auto' },
          maxWidth: maxWidth,
          mr: 'auto',
        }}
      >
        <Box
          sx={{
            padding: theme.spacing(0, 2),
            height: '100%',
            position: 'absolute',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'text.secondary',
            pointerEvents: 'none',
          }}
        >
          {loading ? (
            <CircularProgress size={18} color="inherit" />
          ) : (
            <SearchIcon />
          )}
        </Box>
        <InputBase
          inputRef={inputRef}
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (results.length > 0) setOpen(true);
          }}
          sx={{
            color: 'text.primary',
            padding: theme.spacing(1, 1, 1, 0),
            paddingLeft: `calc(1em + ${theme.spacing(4)})`,
            width: '100%',
            minWidth: 200,
          }}
        />

        <Popper
          open={open}
          anchorEl={anchorRef.current}
          placement="bottom-start"
          style={{
            width: anchorRef.current?.offsetWidth,
            zIndex: theme.zIndex.modal,
          }}
        >
          <Paper
            elevation={8}
            sx={{
              mt: 0.5,
              maxHeight: 400,
              overflow: 'auto',
              borderRadius: 2,
            }}
          >
            {results.map((result, index) => {
              const logoUrl = getLogoUrl(result.symbol);
              const isSelected = index === selectedIndex;

              return (
                <Box
                  key={result.symbol}
                  onClick={() => handleSelect(result.symbol)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    p: 1.5,
                    cursor: 'pointer',
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    bgcolor: isSelected ? 'action.selected' : 'transparent',
                    '&:hover': {
                      bgcolor: 'action.hover',
                    },
                    '&:last-child': {
                      borderBottom: 'none',
                    },
                  }}
                >
                  <Avatar
                    src={logoUrl || undefined}
                    sx={{
                      width: 32,
                      height: 32,
                      bgcolor: theme.palette.primary.main,
                      fontSize: 12,
                    }}
                  >
                    {result.symbol?.slice(0, 2) || '??'}
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={600}>
                      {result.symbol}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{
                        display: 'block',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {result.name}
                    </Typography>
                  </Box>
                  {result.type && (
                    <Typography variant="caption" color="text.secondary">
                      {result.type}
                    </Typography>
                  )}
                </Box>
              );
            })}

            {results.length === 0 && query.length >= minSearchLength && !loading && (
              <Box sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  No results found for "{query}"
                </Typography>
              </Box>
            )}
          </Paper>
        </Popper>
      </Box>
    </ClickAwayListener>
  );
};

export default SearchDropdown;
