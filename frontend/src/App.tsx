import React, { Component, ErrorInfo, ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline, Box, Typography, Button } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useStore } from './store/useStore';
import { darkTheme, lightTheme } from './theme';

// Layout
import MainLayout from './components/Layout/MainLayout';

// Pages
import LandingPage from './components/Landing/LandingPage';
import Dashboard from './components/Dashboard/Dashboard';
import Portfolio from './components/Portfolio/Portfolio';
import PortfolioList from './components/Portfolio/PortfolioList';
import PortfolioDetailPage from './components/Portfolio/PortfolioDetail/PortfolioDetailPage';
import StockDetailPage from './components/Trading/StockDetailPage';
import Watchlist from './components/Markets/Watchlist';
import SettingsPage from './components/Settings/SettingsPage';
import AccountPage from './components/Account/AccountPage';
import HistoryPage from './components/History/HistoryPage';
import GeneratePage from './components/Generate/GeneratePage';

// Error Boundary
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('React Error Boundary caught:', error, errorInfo);
  }

  handleReset = () => {
    localStorage.clear();
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <Box sx={{ p: 4, textAlign: 'center', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', bgcolor: '#0F172A', color: 'white' }}>
          <Typography variant="h4" gutterBottom>Something went wrong</Typography>
          <Typography variant="body1" sx={{ mb: 2, color: '#EF4444', fontFamily: 'monospace' }}>
            {this.state.error?.message}
          </Typography>
          <Typography variant="body2" sx={{ mb: 3, maxWidth: 600, color: '#94A3B8' }}>
            {this.state.error?.stack?.split('\n').slice(0, 5).join('\n')}
          </Typography>
          <Button variant="contained" onClick={this.handleReset}>
            Clear Storage & Reload
          </Button>
        </Box>
      );
    }
    return this.props.children;
  }
}

// Protected Route wrapper - redirects to landing if not logged in
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useStore();
  if (!user) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

// Create React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  const { isDarkMode } = useStore();

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider theme={isDarkMode ? darkTheme : lightTheme}>
          <CssBaseline />
          <BrowserRouter>
            <Routes>
            {/* Public landing page */}
            <Route path="/" element={<LandingPage />} />

            {/* Protected routes with layout */}
            <Route path="/dashboard" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
              <Route index element={<Dashboard />} />
            </Route>
            <Route path="/trade" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
              <Route index element={<Watchlist />} />
              <Route path=":symbol" element={<StockDetailPage />} />
            </Route>
            <Route path="/portfolio" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
              <Route index element={<PortfolioList />} />
              <Route path=":portfolioId" element={<PortfolioDetailPage />} />
            </Route>
            <Route path="/generate" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
              <Route index element={<GeneratePage />} />
            </Route>
            <Route path="/markets" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
              <Route index element={<Watchlist />} />
            </Route>
            <Route path="/history" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
              <Route index element={<HistoryPage />} />
            </Route>
            <Route path="/settings" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
              <Route index element={<SettingsPage />} />
            </Route>
            <Route path="/account" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
              <Route index element={<AccountPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
