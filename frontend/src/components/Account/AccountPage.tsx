import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Avatar,
  Divider,
  Chip,
  Button,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  VerifiedUser,
  Email,
  AccountBalance,
  CheckCircle,
  Schedule,
  Security,
  Person,
} from '@mui/icons-material';
import { useStore } from '../../store/useStore';

const AccountPage: React.FC = () => {
  const { user } = useStore();

  const kycSteps = [
    { label: 'Email Verified', completed: true },
    { label: 'Personal Information', completed: true },
    { label: 'ID Verification', completed: user?.kycVerified || false },
    { label: 'Address Verification', completed: user?.kycVerified || false },
  ];

  const completedSteps = kycSteps.filter(s => s.completed).length;
  const kycProgress = (completedSteps / kycSteps.length) * 100;

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>
        Account
      </Typography>

      <Grid container spacing={3}>
        {/* Profile Card */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <Avatar
                src={user?.avatar}
                sx={{
                  width: 100,
                  height: 100,
                  mx: 'auto',
                  mb: 2,
                  bgcolor: 'primary.main',
                  fontSize: 40,
                }}
              >
                {user?.firstName?.charAt(0) || user?.email?.charAt(0).toUpperCase()}
              </Avatar>
              <Typography variant="h5" fontWeight={600}>
                {user?.firstName} {user?.lastName}
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                {user?.email}
              </Typography>
              <Chip
                icon={user?.kycVerified ? <VerifiedUser /> : <Schedule />}
                label={user?.kycVerified ? 'Verified Account' : 'Pending Verification'}
                color={user?.kycVerified ? 'success' : 'warning'}
                variant="outlined"
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Account Details */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Person color="primary" />
                <Typography variant="h6" fontWeight={600}>
                  Account Information
                </Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    First Name
                  </Typography>
                  <Typography variant="body1" fontWeight={500}>
                    {user?.firstName || '-'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    Last Name
                  </Typography>
                  <Typography variant="body1" fontWeight={500}>
                    {user?.lastName || '-'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    Email Address
                  </Typography>
                  <Typography variant="body1" fontWeight={500}>
                    {user?.email || '-'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    Account ID
                  </Typography>
                  <Typography variant="body1" fontWeight={500} sx={{ fontFamily: 'monospace' }}>
                    {user?.id?.slice(0, 8) || '-'}...
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* KYC Status */}
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Security color="primary" />
                <Typography variant="h6" fontWeight={600}>
                  Verification Status (KYC)
                </Typography>
              </Box>
              <Divider sx={{ mb: 3 }} />

              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Verification Progress
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {completedSteps}/{kycSteps.length} completed
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={kycProgress}
                  sx={{ height: 8, borderRadius: 4 }}
                />
              </Box>

              <List disablePadding>
                {kycSteps.map((step, index) => (
                  <ListItem key={index} disablePadding sx={{ py: 1 }}>
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <CheckCircle
                        color={step.completed ? 'success' : 'disabled'}
                        fontSize="small"
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={step.label}
                      primaryTypographyProps={{
                        color: step.completed ? 'text.primary' : 'text.secondary',
                        fontWeight: step.completed ? 500 : 400,
                      }}
                    />
                    {step.completed ? (
                      <Chip label="Completed" size="small" color="success" variant="outlined" />
                    ) : (
                      <Chip label="Pending" size="small" color="default" variant="outlined" />
                    )}
                  </ListItem>
                ))}
              </List>

              {!user?.kycVerified && (
                <Box sx={{ mt: 3 }}>
                  <Button variant="contained" fullWidth>
                    Complete Verification
                  </Button>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, textAlign: 'center' }}>
                    Verification is required to trade more than $10,000
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Account Limits */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <AccountBalance color="primary" />
                <Typography variant="h6" fontWeight={600}>
                  Trading Limits
                </Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    Daily Buy Limit
                  </Typography>
                  <Typography variant="h6" fontWeight={600}>
                    {user?.kycVerified ? '$100,000' : '$10,000'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    Daily Sell Limit
                  </Typography>
                  <Typography variant="h6" fontWeight={600}>
                    {user?.kycVerified ? 'Unlimited' : '$10,000'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    Transfer Limit
                  </Typography>
                  <Typography variant="h6" fontWeight={600}>
                    {user?.kycVerified ? '$50,000' : '$5,000'}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="body2" color="text.secondary">
                    Withdrawal Limit
                  </Typography>
                  <Typography variant="h6" fontWeight={600}>
                    {user?.kycVerified ? '$50,000' : '$5,000'}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Connected Accounts */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Email color="primary" />
                <Typography variant="h6" fontWeight={600}>
                  Connected Accounts
                </Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2, bgcolor: 'action.hover', borderRadius: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box
                    component="img"
                    src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                    alt="Google"
                    sx={{ width: 24, height: 24 }}
                  />
                  <Box>
                    <Typography variant="body1" fontWeight={500}>
                      Google
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {user?.email}
                    </Typography>
                  </Box>
                </Box>
                <Chip label="Connected" size="small" color="success" variant="outlined" />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AccountPage;
