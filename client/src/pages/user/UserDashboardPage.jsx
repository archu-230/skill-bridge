import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid2 as Grid,
  Stack,
  Typography,
} from '@mui/material';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import { useAuth } from '../../context/AuthContext';
import { resendVerificationRequest } from '../../services/auth.service';
import { fetchMyProfile } from '../../services/user.service';
import { gradientStatCardSx, pastelCardSx } from '../../utils/cardTemplates';

function UserDashboardPage() {
  const { user, setUser } = useAuth();
  const location = useLocation();
  const [resendState, setResendState] = useState({
    loading: false,
    message: '',
    error: '',
    devUrl: location.state?.devVerificationUrl || '',
  });

  useEffect(() => {
    fetchMyProfile()
      .then((res) => setUser(res.data.user))
      .catch(() => {});
  }, [setUser]);

  const handleResend = async () => {
    setResendState((prev) => ({ ...prev, loading: true, message: '', error: '' }));
    try {
      const res = await resendVerificationRequest(user.email);
      setResendState({
        loading: false,
        message: res.message,
        error: '',
        devUrl: res.data?.devVerificationUrl || '',
      });
    } catch (err) {
      setResendState((prev) => ({
        ...prev,
        loading: false,
        error: err.friendlyMessage || err.message,
      }));
    }
  };

  const teachCount = user?.skillsToTeach?.length || 0;
  const learnCount = user?.skillsToLearn?.length || 0;

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        mb={4}
      >
        <Box>
          <Typography variant="h4">Welcome, {user?.fullName}</Typography>
          <Stack direction="row" spacing={1} alignItems="center" mt={1} flexWrap="wrap" useFlexGap>
            <Chip
              label={`Role: ${user?.participationRole}`}
              color="primary"
              variant="outlined"
              size="small"
            />
            <Chip
              icon={user?.isEmailVerified ? <VerifiedRoundedIcon /> : <WarningAmberRoundedIcon />}
              label={user?.isEmailVerified ? 'Email Verified' : 'Email Not Verified'}
              color={user?.isEmailVerified ? 'success' : 'warning'}
              size="small"
            />
            <Chip
              icon={<EmojiEventsRoundedIcon />}
              label={`${user?.pointsBalance || 0} Teaching Points`}
              color="secondary"
              variant="outlined"
              size="small"
            />
          </Stack>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button
            component={RouterLink}
            to="/profile/edit"
            variant="outlined"
            startIcon={<EditRoundedIcon />}
          >
            Edit Profile
          </Button>
          <Button
            component={RouterLink}
            to="/skills"
            variant="contained"
            startIcon={<AutoAwesomeRoundedIcon />}
          >
            Manage Skills
          </Button>
        </Stack>
      </Stack>

      {!user?.isEmailVerified ? (
        <Alert
          severity="warning"
          sx={{ mb: 3 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={handleResend}
              disabled={resendState.loading}
            >
              {resendState.loading ? 'Sending...' : 'Resend Link'}
            </Button>
          }
        >
          Please verify your email address ({user?.email}) to activate full platform features.
          {resendState.devUrl ? (
            <Box mt={0.5}>
              Dev preview link:{' '}
              <a
                href={resendState.devUrl}
                style={{ fontWeight: 700, textDecoration: 'underline' }}
              >
                Verify Email Now
              </a>
            </Box>
          ) : null}
          {resendState.message ? <Box mt={0.5}>{resendState.message}</Box> : null}
          {resendState.error ? <Box mt={0.5}>{resendState.error}</Box> : null}
        </Alert>
      ) : null}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ height: '100%', ...gradientStatCardSx(0) }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="overline" sx={{ opacity: 0.9, fontWeight: 700 }}>
                Skills I Teach
              </Typography>
              <Typography variant="h2" sx={{ my: 0.5 }}>
                {teachCount}
              </Typography>
              <Button
                component={RouterLink}
                to="/skills"
                size="small"
                sx={{ px: 0, color: '#FFFFFF', fontWeight: 700 }}
              >
                {teachCount > 0 ? 'Update skills' : 'Add teaching skills'} →
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ height: '100%', ...gradientStatCardSx(1) }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="overline" sx={{ opacity: 0.9, fontWeight: 700 }}>
                Skills I Learn
              </Typography>
              <Typography variant="h2" sx={{ my: 0.5 }}>
                {learnCount}
              </Typography>
              <Button
                component={RouterLink}
                to="/skills"
                size="small"
                sx={{ px: 0, color: '#FFFFFF', fontWeight: 700 }}
              >
                {learnCount > 0 ? 'Update skills' : 'Add learning skills'} →
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ height: '100%', ...gradientStatCardSx(2) }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="overline" sx={{ opacity: 0.9, fontWeight: 700 }}>
                Certificates
              </Typography>
              <Typography variant="h2" sx={{ my: 0.5 }}>
                {user?.certificates?.length || 0}
              </Typography>
              <Button
                component={RouterLink}
                to="/profile/edit"
                size="small"
                sx={{ px: 0, color: '#FFFFFF', fontWeight: 700 }}
              >
                Manage proof of skills →
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%', ...pastelCardSx(4) }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" spacing={1} alignItems="center" mb={1.5}>
                <PersonRoundedIcon color="info" />
                <Typography variant="h6">Your Profile Summary</Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" mb={2}>
                {user?.bio || 'Tell others about your experience and what you are excited to share.'}
              </Typography>
              <Stack spacing={0.5} mb={2}>
                <Typography variant="body2">
                  <strong>Location:</strong> {user?.location || 'Not added'}
                </Typography>
                <Typography variant="body2">
                  <strong>Online Availability:</strong>{' '}
                  {user?.isOnlineAvailable !== false ? 'Available' : 'Unavailable'}
                </Typography>
              </Stack>
              <Button component={RouterLink} to="/profile" variant="outlined" color="info" size="small">
                Open Full Profile
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%', ...pastelCardSx(3) }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Discover &amp; Match
              </Typography>
              <Typography variant="body2" color="text.secondary" lineHeight={1.65} mb={2}>
                Find mutual skill matches automatically or search the community by skill name,
                category, location, and online availability.
              </Typography>
              <Stack direction="row" spacing={1.5}>
                <Button component={RouterLink} to="/matches" variant="contained" size="small">
                  View Matches
                </Button>
                <Button component={RouterLink} to="/discover" variant="outlined" color="warning" size="small">
                  Search Users
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
}

export default UserDashboardPage;
