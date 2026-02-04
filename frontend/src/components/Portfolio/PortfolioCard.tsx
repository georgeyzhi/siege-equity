import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  IconButton,
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  MoreVert,
  AccountBalance,
} from '@mui/icons-material';
import { ManagedPortfolio } from '../../types';

interface PortfolioCardProps {
  portfolio: ManagedPortfolio;
  onMenuClick?: (event: React.MouseEvent<HTMLElement>, portfolio: ManagedPortfolio) => void;
}

const PortfolioCard: React.FC<PortfolioCardProps> = ({ portfolio, onMenuClick }) => {
  const navigate = useNavigate();

  const formatCurrency = (value: number = 0) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: portfolio.currency || 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const handleClick = () => {
    navigate(`/portfolio/${portfolio.id}`);
  };

  const handleMenuClick = (e: React.MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    if (onMenuClick) {
      onMenuClick(e, portfolio);
    }
  };

  const isPositive = (portfolio.unrealizedPL || 0) >= 0;

  return (
    <Card
      sx={{
        cursor: 'pointer',
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: 4,
        },
      }}
      onClick={handleClick}
    >
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                bgcolor: portfolio.type === 'proposal' ? 'primary.main' : 'success.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AccountBalance sx={{ color: 'white', fontSize: 20 }} />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={600} noWrap sx={{ maxWidth: 180 }}>
                {portfolio.name}
              </Typography>
              <Chip
                label={portfolio.type === 'proposal' ? 'Proposal' : 'Live'}
                size="small"
                color={portfolio.type === 'proposal' ? 'primary' : 'success'}
                variant="outlined"
                sx={{ height: 20, fontSize: 11 }}
              />
            </Box>
          </Box>
          {portfolio.type === 'live' && (
            <IconButton size="small" onClick={handleMenuClick}>
              <MoreVert fontSize="small" />
            </IconButton>
          )}
        </Box>

        <Typography variant="h4" fontWeight={700} sx={{ mb: 0.5 }}>
          {formatCurrency(portfolio.marketValue)}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          {isPositive ? (
            <TrendingUp sx={{ fontSize: 18, color: 'success.main' }} />
          ) : (
            <TrendingDown sx={{ fontSize: 18, color: 'error.main' }} />
          )}
          <Typography
            variant="body2"
            fontWeight={500}
            sx={{ color: isPositive ? 'success.main' : 'error.main' }}
          >
            {isPositive ? '+' : ''}{formatCurrency(portfolio.unrealizedPL || 0)}
            {' '}
            ({isPositive ? '+' : ''}{(portfolio.unrealizedPLPercent || 0).toFixed(2)}%)
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Currency
            </Typography>
            <Typography variant="body2" fontWeight={500}>
              {portfolio.currency || 'USD'}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="caption" color="text.secondary">
              Holdings
            </Typography>
            <Typography variant="body2" fontWeight={500}>
              {portfolio.holdingsCount || 0}
            </Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};

export default PortfolioCard;
