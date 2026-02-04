import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Container,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  useTheme,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  TrendingUp,
  Security,
  Speed,
  AccountBalance,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store/useStore';
import { authApi } from '../../services/api';

const GOOGLE_CLIENT_ID = '305744147648-7ui04qn7cpj9t1n2f5cc0ck4t8o8aqbj.apps.googleusercontent.com';

declare global {
  interface Window {
    google: any;
  }
}

const features = [
  {
    icon: <TrendingUp sx={{ fontSize: 40 }} />,
    title: 'Fractional Ownership',
    description: 'Own pieces of premium stocks with as little as $1. Trade tokenized equities 24/7.',
  },
  {
    icon: <Security sx={{ fontSize: 40 }} />,
    title: 'Blockchain Security',
    description: 'All transactions are secured and recorded on Hyperledger Fabric blockchain.',
  },
  {
    icon: <Speed sx={{ fontSize: 40 }} />,
    title: 'Instant Settlement',
    description: 'No T+2 waiting. Your trades settle instantly on the blockchain.',
  },
  {
    icon: <AccountBalance sx={{ fontSize: 40 }} />,
    title: 'Real Market Data',
    description: 'Live prices from Polygon.io API. Trade based on real-time market information.',
  },
];

const LandingPage: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { setUser, setToken, user } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const googleButtonRef = useRef<{ click: () => void } | null>(null);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Google login callback - defined before useEffect
  const googleLoginCallback = async (response: any) => {
    try {
      console.log('Google login initiated...');
      setLoading(true);
      setError(null);

      const result = await authApi.googleLogin(response.credential);
      console.log('Login successful:', result);

      if (result.user && result.token) {
        setUser(result.user);
        setToken(result.token);
        localStorage.setItem('token', result.token);
        navigate('/dashboard');
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (err: any) {
      console.error('Google login error:', err.response?.data || err.message);
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Create hidden Google button wrapper
  const createFakeGoogleWrapper = () => {
    const googleLoginWrapper = document.createElement('div');
    googleLoginWrapper.style.display = 'none';
    googleLoginWrapper.classList.add('custom-google-button');
    document.body.appendChild(googleLoginWrapper);

    window.google.accounts.id.renderButton(googleLoginWrapper, {
      type: 'icon',
      theme: 'outline',
      size: 'large',
      width: '200',
    });

    const googleLoginWrapperButton = googleLoginWrapper.querySelector('div[role=button]') as HTMLElement;
    return {
      click: () => {
        if (googleLoginWrapperButton) {
          googleLoginWrapperButton.click();
        } else {
          console.error('Google login button not found');
          setError('Google login initialization failed. Please refresh the page.');
        }
      },
    };
  };

  // Initialize Google Sign-In
  useEffect(() => {
    let initializationAttempts = 0;
    const maxAttempts = 20;

    const initializeGSI = () => {
      if (window.google?.accounts?.id) {
        try {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            ux_mode: 'popup',
            callback: googleLoginCallback,
            auto_select: false,
            cancel_on_tap_outside: true,
          });

          googleButtonRef.current = createFakeGoogleWrapper();
          console.log('Google GSI initialized successfully');
          return true;
        } catch (err) {
          console.error('Error initializing Google GSI:', err);
          return false;
        }
      }
      return false;
    };

    const intervalId = setInterval(() => {
      initializationAttempts++;

      if (initializeGSI()) {
        clearInterval(intervalId);
      } else if (initializationAttempts >= maxAttempts) {
        clearInterval(intervalId);
        console.error('Failed to initialize Google GSI after maximum attempts');
        setError('Failed to load Google login. Please refresh the page.');
      }
    }, 500);

    return () => {
      clearInterval(intervalId);
      const wrapper = document.querySelector('.custom-google-button');
      if (wrapper && wrapper.parentNode) {
        wrapper.parentNode.removeChild(wrapper);
      }
    };
  }, []);

  const handleGoogleLogin = () => {
    if (loading) return;
    if (googleButtonRef.current) {
      googleButtonRef.current.click();
    } else {
      setError('Google login not ready. Please wait a moment and try again.');
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Hero Section */}
      <Box
        sx={{
          background: theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)'
            : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          py: { xs: 8, md: 12 },
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Background pattern */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            opacity: 0.1,
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />

        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          {/* Header */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 8 }}>
            <Typography variant="h5" fontWeight={700}>
              Siege Equity
            </Typography>
          </Box>

          {/* Hero Content */}
          <Grid container spacing={6} alignItems="center">
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography
                variant="h2"
                fontWeight={800}
                sx={{
                  fontSize: { xs: '2.5rem', md: '3.5rem' },
                  lineHeight: 1.2,
                  mb: 3,
                }}
              >
                Trade Tokenized
                <br />
                <Box
                  component="span"
                  sx={{
                    background: 'linear-gradient(90deg, #00d9ff 0%, #00ff88 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Equities
                </Box>
              </Typography>
              <Typography
                variant="h6"
                sx={{ opacity: 0.9, mb: 4, fontWeight: 400, lineHeight: 1.6 }}
              >
                Own fractions of premium stocks. Trade 24/7 with instant blockchain settlement.
                Powered by Hyperledger Fabric and real-time Polygon market data.
              </Typography>

              {/* Google Login Button */}
              <Button
                variant="contained"
                size="large"
                onClick={handleGoogleLogin}
                disabled={loading}
                sx={{
                  py: 2,
                  px: 4,
                  fontSize: '1.1rem',
                  fontWeight: 600,
                  borderRadius: 2,
                  bgcolor: 'white',
                  color: '#333',
                  textTransform: 'none',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
                  '&:hover': {
                    bgcolor: '#f5f5f5',
                    boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
                  },
                }}
              >
                {loading ? (
                  <CircularProgress size={24} sx={{ mr: 1 }} />
                ) : (
                  <Box
                    component="img"
                    src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                    alt="Google"
                    sx={{ width: 24, height: 24, mr: 2 }}
                  />
                )}
                {loading ? 'Signing in...' : 'Sign in with Google'}
              </Button>

              {error && (
                <Alert severity="error" sx={{ mt: 2, maxWidth: 400 }}>
                  {error}
                </Alert>
              )}
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              {/* Stats Card */}
              <Card
                sx={{
                  bgcolor: 'rgba(255,255,255,0.1)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: 3,
                }}
              >
                <CardContent sx={{ p: 4 }}>
                  <Typography variant="overline" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                    Platform Statistics
                  </Typography>
                  <Grid container spacing={3} sx={{ mt: 1 }}>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="h4" fontWeight={700} color="white">
                        30+
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                        Tokenized Stocks
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="h4" fontWeight={700} color="white">
                        24/7
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                        Trading Hours
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="h4" fontWeight={700} color="white">
                        $1
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                        Minimum Trade
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="h4" fontWeight={700} color="white">
                        0%
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                        Commission
                      </Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: { xs: 8, md: 12 } }}>
        <Typography
          variant="h3"
          fontWeight={700}
          textAlign="center"
          sx={{ mb: 2 }}
        >
          Why Choose Siege Equity?
        </Typography>
        <Typography
          variant="h6"
          textAlign="center"
          color="text.secondary"
          sx={{ mb: 6, maxWidth: 600, mx: 'auto' }}
        >
          Experience the future of stock trading with blockchain technology
        </Typography>

        <Grid container spacing={4}>
          {features.map((feature, index) => (
            <Grid size={{ xs: 12, sm: 6, md: 3 }} key={index}>
              <Card
                sx={{
                  height: '100%',
                  textAlign: 'center',
                  p: 3,
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: theme.palette.mode === 'dark'
                      ? '0 8px 30px rgba(0,0,0,0.4)'
                      : '0 8px 30px rgba(0,0,0,0.1)',
                  },
                }}
              >
                <CardContent>
                  <Box sx={{ color: 'primary.main', mb: 2 }}>
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" fontWeight={600} sx={{ mb: 1 }}>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* CTA Section */}
      <Box
        sx={{
          bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.100',
          py: { xs: 6, md: 8 },
        }}
      >
        <Container maxWidth="md" sx={{ textAlign: 'center' }}>
          <Typography variant="h4" fontWeight={700} sx={{ mb: 2 }}>
            Ready to Start Trading?
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            Join thousands of investors trading tokenized equities on the blockchain.
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={handleGoogleLogin}
            disabled={loading}
            sx={{
              py: 1.5,
              px: 4,
              fontSize: '1rem',
              fontWeight: 600,
              borderRadius: 2,
              textTransform: 'none',
            }}
          >
            Get Started Free
          </Button>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ bgcolor: 'background.paper', py: 4, borderTop: 1, borderColor: 'divider' }}>
        <Container maxWidth="lg">
          <Typography variant="body2" color="text.secondary" textAlign="center">
            Siege Equity - Tokenized Stock Trading Platform
          </Typography>
        </Container>
      </Box>
    </Box>
  );
};

export default LandingPage;
