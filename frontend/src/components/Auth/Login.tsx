import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  useTheme,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store/useStore';
import { authApi } from '../../services/api';

// Google Client ID - same as siege-pptx
const GOOGLE_CLIENT_ID = '305744147648-7ui04qn7cpj9t1n2f5cc0ck4t8o8aqbj.apps.googleusercontent.com';

declare global {
  interface Window {
    google: any;
  }
}

const Login: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { setUser, setToken, user } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const googleButtonRef = useRef<any>(null);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  // Initialize Google Sign-In
  useEffect(() => {
    const initializeGoogle = () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleCallback,
          ux_mode: 'popup',
          auto_select: false,
        });

        // Create hidden button for programmatic click
        const wrapper = document.createElement('div');
        wrapper.style.display = 'none';
        document.body.appendChild(wrapper);

        window.google.accounts.id.renderButton(wrapper, {
          type: 'icon',
          theme: 'outline',
          size: 'large',
        });

        const button = wrapper.querySelector('div[role=button]') as HTMLElement;
        googleButtonRef.current = {
          click: () => button?.click(),
        };
      }
    };

    // Check if Google script is loaded
    const checkGoogle = setInterval(() => {
      if (window.google?.accounts?.id) {
        clearInterval(checkGoogle);
        initializeGoogle();
      }
    }, 100);

    // Timeout after 10 seconds
    setTimeout(() => clearInterval(checkGoogle), 10000);

    return () => clearInterval(checkGoogle);
  }, []);

  const handleGoogleCallback = async (response: any) => {
    try {
      setLoading(true);
      setError(null);

      const result = await authApi.googleLogin(response.credential);

      if (result.user && result.token) {
        setUser(result.user);
        setToken(result.token);
        localStorage.setItem('token', result.token);
        navigate('/');
      }
    } catch (err: any) {
      console.error('Google login error:', err);
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    if (loading) return;

    if (googleButtonRef.current) {
      googleButtonRef.current.click();
    } else {
      setError('Google Sign-In is loading. Please wait and try again.');
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        padding: 3,
      }}
    >
      <Card
        sx={{
          maxWidth: 440,
          width: '100%',
          boxShadow: theme.palette.mode === 'dark'
            ? '0 8px 32px rgba(0, 0, 0, 0.3)'
            : '0 8px 32px rgba(0, 0, 0, 0.1)',
        }}
      >
        <CardContent sx={{ p: 4 }}>
          {/* Logo/Branding */}
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography
              variant="h4"
              fontWeight={700}
              sx={{
                background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                mb: 1,
              }}
            >
              Siege Equity
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Tokenized Equity Investment Platform
            </Typography>
          </Box>

          {/* Welcome Text */}
          <Typography variant="h6" fontWeight={600} sx={{ mb: 1, textAlign: 'center' }}>
            Welcome Back
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 3, textAlign: 'center' }}
          >
            Sign in to access your portfolio and start trading tokenized equities
          </Typography>

          {/* Error Alert */}
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {/* Google Sign-In Button */}
          <Button
            fullWidth
            variant="outlined"
            size="large"
            onClick={handleGoogleLogin}
            disabled={loading}
            sx={{
              py: 1.5,
              borderColor: theme.palette.divider,
              color: theme.palette.text.primary,
              backgroundColor: theme.palette.background.paper,
              '&:hover': {
                borderColor: theme.palette.primary.main,
                backgroundColor: theme.palette.action.hover,
              },
              textTransform: 'none',
              fontSize: '1rem',
              fontWeight: 500,
            }}
          >
            {loading ? (
              <CircularProgress size={24} sx={{ mr: 1 }} />
            ) : (
              <Box
                component="img"
                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                alt="Google"
                sx={{ width: 20, height: 20, mr: 2 }}
              />
            )}
            {loading ? 'Signing in...' : 'Continue with Google'}
          </Button>

          {/* Divider */}
          <Box sx={{ display: 'flex', alignItems: 'center', my: 3 }}>
            <Box sx={{ flex: 1, height: 1, bgcolor: 'divider' }} />
            <Typography variant="body2" color="text.secondary" sx={{ px: 2 }}>
              Secure authentication
            </Typography>
            <Box sx={{ flex: 1, height: 1, bgcolor: 'divider' }} />
          </Box>

          {/* Features */}
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              Trade tokenized stocks with instant settlement on blockchain
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Footer */}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ mt: 3, textAlign: 'center' }}
      >
        By signing in, you agree to our Terms of Service and Privacy Policy
      </Typography>
    </Box>
  );
};

export default Login;
