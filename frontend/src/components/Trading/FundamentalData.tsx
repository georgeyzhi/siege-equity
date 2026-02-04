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
  Tabs,
  Tab,
  Skeleton,
  Chip,
} from '@mui/material';
import { marketApi } from '../../services/api';

interface FundamentalDataProps {
  symbol: string;
}

interface FinancialItem {
  value: number;
  unit: string;
  label: string;
  order: number;
}

interface FinancialStatement {
  fiscal_year: string;
  fiscal_period: string;
  end_date: string;
  financials: {
    balance_sheet?: Record<string, FinancialItem>;
    income_statement?: Record<string, FinancialItem>;
    cash_flow_statement?: Record<string, FinancialItem>;
  };
}

const formatValue = (value: number, unit: string): string => {
  if (unit === 'USD') {
    if (Math.abs(value) >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
    if (Math.abs(value) >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (Math.abs(value) >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    if (Math.abs(value) >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
    return `$${value.toFixed(2)}`;
  }
  if (unit === 'shares') {
    if (Math.abs(value) >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
    if (Math.abs(value) >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    return value.toLocaleString();
  }
  return value.toLocaleString();
};

// Key metrics to display (most important items)
const KEY_BALANCE_SHEET = [
  'assets', 'current_assets', 'noncurrent_assets',
  'liabilities', 'current_liabilities', 'noncurrent_liabilities',
  'equity', 'equity_attributable_to_parent',
];

const KEY_INCOME_STATEMENT = [
  'revenues', 'cost_of_revenue', 'gross_profit',
  'operating_expenses', 'operating_income_loss',
  'income_loss_from_continuing_operations_before_tax',
  'net_income_loss', 'basic_earnings_per_share',
];

const KEY_CASH_FLOW = [
  'net_cash_flow_from_operating_activities',
  'net_cash_flow_from_investing_activities',
  'net_cash_flow_from_financing_activities',
  'net_cash_flow',
];

const FundamentalData: React.FC<FundamentalDataProps> = ({ symbol }) => {
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [financials, setFinancials] = useState<{
    balanceSheet: FinancialStatement[];
    incomeStatement: FinancialStatement[];
    cashFlow: FinancialStatement[];
  }>({ balanceSheet: [], incomeStatement: [], cashFlow: [] });

  useEffect(() => {
    const fetchFinancials = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await marketApi.getFinancials(symbol, 4);
        setFinancials(data);
      } catch (err: any) {
        console.error('Error fetching financials:', err);
        setError('Failed to load financial data');
      } finally {
        setLoading(false);
      }
    };

    fetchFinancials();
  }, [symbol]);

  const renderTable = (
    statements: FinancialStatement[],
    keyMetrics: string[],
    dataKey: 'balance_sheet' | 'income_statement' | 'cash_flow_statement'
  ) => {
    if (statements.length === 0) {
      return (
        <Typography color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
          No data available
        </Typography>
      );
    }

    // Get all unique metrics from all statements
    const allMetrics = new Set<string>();
    statements.forEach(stmt => {
      const data = stmt.financials[dataKey];
      if (data) {
        Object.keys(data).forEach(key => allMetrics.add(key));
      }
    });

    // Filter to key metrics that exist
    const metrics = keyMetrics.filter(m => allMetrics.has(m));

    return (
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, minWidth: 200 }}>Metric</TableCell>
              {statements.map((stmt, idx) => (
                <TableCell key={idx} align="right" sx={{ fontWeight: 600 }}>
                  {stmt.fiscal_period} {stmt.fiscal_year}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {metrics.map(metricKey => {
              const firstData = statements[0]?.financials[dataKey]?.[metricKey];
              const label = firstData?.label || metricKey.replace(/_/g, ' ');

              return (
                <TableRow key={metricKey} hover>
                  <TableCell sx={{ textTransform: 'capitalize' }}>
                    {label}
                  </TableCell>
                  {statements.map((stmt, idx) => {
                    const item = stmt.financials[dataKey]?.[metricKey];
                    return (
                      <TableCell key={idx} align="right">
                        {item ? (
                          <Typography
                            variant="body2"
                            sx={{
                              color: item.value < 0 ? 'error.main' : 'text.primary',
                            }}
                          >
                            {formatValue(item.value, item.unit)}
                          </Typography>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight={600} gutterBottom>
            Fundamental Data
          </Typography>
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} variant="rectangular" height={40} sx={{ mb: 1 }} />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight={600} gutterBottom>
            Fundamental Data
          </Typography>
          <Typography color="error">{error}</Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" fontWeight={600}>
            Fundamental Data
          </Typography>
          <Chip label="Quarterly" size="small" variant="outlined" />
        </Box>

        <Tabs
          value={tabValue}
          onChange={(_, v) => setTabValue(v)}
          sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}
        >
          <Tab label="Income Statement" />
          <Tab label="Balance Sheet" />
          <Tab label="Cash Flow" />
        </Tabs>

        {tabValue === 0 && renderTable(
          financials.incomeStatement,
          KEY_INCOME_STATEMENT,
          'income_statement'
        )}
        {tabValue === 1 && renderTable(
          financials.balanceSheet,
          KEY_BALANCE_SHEET,
          'balance_sheet'
        )}
        {tabValue === 2 && renderTable(
          financials.cashFlow,
          KEY_CASH_FLOW,
          'cash_flow_statement'
        )}
      </CardContent>
    </Card>
  );
};

export default FundamentalData;
