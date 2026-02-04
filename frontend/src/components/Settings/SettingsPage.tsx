import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Switch,
  FormControlLabel,
  Divider,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Alert,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  DarkMode,
  Notifications,
  Security,
  Language,
  AccountBalance,
} from '@mui/icons-material';
import { useStore } from '../../store/useStore';

const SettingsPage: React.FC = () => {
  const { isDarkMode, toggleDarkMode, user } = useStore();
  const [currency, setCurrency] = useState('USD');
  const [language, setLanguage] = useState('en');
  const [notifications, setNotifications] = useState({
    priceAlerts: true,
    tradeConfirmations: true,
    marketNews: false,
    portfolioUpdates: true,
  });
  const [saved, setSaved] = useState(false);

  const handleNotificationChange = (key: keyof typeof notifications) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = () => {
    // Save settings to backend
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>
        Settings
      </Typography>

      {saved && (
        <Alert severity="success" sx={{ mb: 3 }}>
          Settings saved successfully!
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Appearance */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <DarkMode color="primary" />
                <Typography variant="h6" fontWeight={600}>
                  Appearance
                </Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <FormControlLabel
                control={
                  <Switch
                    checked={isDarkMode}
                    onChange={toggleDarkMode}
                    color="primary"
                  />
                }
                label="Dark Mode"
              />
              <Typography variant="body2" color="text.secondary" sx={{ ml: 4 }}>
                Enable dark theme for better visibility in low light
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Regional Settings */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Language color="primary" />
                <Typography variant="h6" fontWeight={600}>
                  Regional
                </Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Currency</InputLabel>
                <Select
                  value={currency}
                  label="Currency"
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <MenuItem value="USD">USD ($)</MenuItem>
                  <MenuItem value="EUR">EUR (&#8364;)</MenuItem>
                  <MenuItem value="GBP">GBP (&#163;)</MenuItem>
                  <MenuItem value="HKD">HKD (HK$)</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Language</InputLabel>
                <Select
                  value={language}
                  label="Language"
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <MenuItem value="en">English</MenuItem>
                  <MenuItem value="zh">Chinese (Simplified)</MenuItem>
                  <MenuItem value="zh-TW">Chinese (Traditional)</MenuItem>
                </Select>
              </FormControl>
            </CardContent>
          </Card>
        </Grid>

        {/* Notifications */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Notifications color="primary" />
                <Typography variant="h6" fontWeight={600}>
                  Notifications
                </Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={notifications.priceAlerts}
                      onChange={() => handleNotificationChange('priceAlerts')}
                    />
                  }
                  label="Price Alerts"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={notifications.tradeConfirmations}
                      onChange={() => handleNotificationChange('tradeConfirmations')}
                    />
                  }
                  label="Trade Confirmations"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={notifications.marketNews}
                      onChange={() => handleNotificationChange('marketNews')}
                    />
                  }
                  label="Market News"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={notifications.portfolioUpdates}
                      onChange={() => handleNotificationChange('portfolioUpdates')}
                    />
                  }
                  label="Portfolio Updates"
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Trading Preferences */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <AccountBalance color="primary" />
                <Typography variant="h6" fontWeight={600}>
                  Trading
                </Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Configure your default trading preferences
              </Typography>

              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Confirm before placing orders"
              />
              <Typography variant="body2" color="text.secondary" sx={{ ml: 4, mb: 2 }}>
                Show confirmation dialog before executing trades
              </Typography>

              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Show real-time price updates"
              />
              <Typography variant="body2" color="text.secondary" sx={{ ml: 4 }}>
                Update prices in real-time on trading screens
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Security */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Security color="primary" />
                <Typography variant="h6" fontWeight={600}>
                  Security
                </Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body1" fontWeight={500}>
                    Two-Factor Authentication
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Add an extra layer of security to your account
                  </Typography>
                  <Button variant="outlined" size="small" disabled>
                    Coming Soon
                  </Button>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body1" fontWeight={500}>
                    Active Sessions
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Manage your active login sessions
                  </Typography>
                  <Button variant="outlined" size="small" disabled>
                    View Sessions
                  </Button>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
        <Button variant="contained" size="large" onClick={handleSave}>
          Save Settings
        </Button>
      </Box>
    </Box>
  );
};

export default SettingsPage;
