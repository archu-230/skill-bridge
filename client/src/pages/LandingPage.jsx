import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Grid2 as Grid,
  Stack,
  Typography,
} from '@mui/material';
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import VideoCallRoundedIcon from '@mui/icons-material/VideoCallRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import CurrencyRupeeRoundedIcon from '@mui/icons-material/CurrencyRupeeRounded';
import VerifiedUserRoundedIcon from '@mui/icons-material/VerifiedUserRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import { fetchHealthStatus } from '../services/health.service';
import { getPalette, pastelCardSx } from '../utils/cardTemplates';

const categories = [
  { label: 'Technology', color: '#5B4BFF', bg: '#ECEAFF' },
  { label: 'Languages', color: '#FF5C8A', bg: '#FFEAF0' },
  { label: 'Art', color: '#FF9F1C', bg: '#FFF3DF' },
  { label: 'Cooking', color: '#00B894', bg: '#E3FBF5' },
  { label: 'Music', color: '#00A8E8', bg: '#E3F6FD' },
  { label: 'Business', color: '#7B61FF', bg: '#F0ECFF' },
];

const features = [
  {
    icon: <SwapHorizRoundedIcon />,
    title: 'Smart Skill Matching',
    description:
      'Get matched automatically with people who can teach what you want to learn and learn what you teach.',
    accent: '#5B4BFF',
  },
  {
    icon: <ChatBubbleOutlineRoundedIcon />,
    title: 'Real-Time Chat',
    description:
      'Once an exchange is accepted, collaborate instantly with text messages, images, and voice notes.',
    accent: '#FF5C8A',
  },
  {
    icon: <VideoCallRoundedIcon />,
    title: 'Online Learning Sessions',
    description:
      'Schedule online sessions with date, time, meeting links, and timely reminders right inside the app.',
    accent: '#00A8E8',
  },
  {
    icon: <EmojiEventsRoundedIcon />,
    title: 'Points & Badges for Teachers',
    description:
      'Earn teaching points, build your activity history, and unlock badges every time you share knowledge.',
    accent: '#FF9F1C',
  },
  {
    icon: <CurrencyRupeeRoundedIcon />,
    title: 'Optional Paid Services',
    description:
      'Offer dedicated paid learning services in INR with secure Razorpay checkout, separate from free exchanges.',
    accent: '#00B894',
  },
  {
    icon: <VerifiedUserRoundedIcon />,
    title: 'Safe & Moderated Community',
    description:
      'Verified accounts, block/report controls, ratings, and dedicated admin oversight keep exchanges trustworthy.',
    accent: '#7B61FF',
  },
];

function LandingPage() {
  const [health, setHealth] = useState({ loading: true, data: null, error: null });

  useEffect(() => {
    let active = true;
    fetchHealthStatus()
      .then((res) => {
        if (active) setHealth({ loading: false, data: res.data, error: null });
      })
      .catch((err) => {
        if (active) {
          setHealth({
            loading: false,
            data: null,
            error: err.friendlyMessage || 'Backend API unreachable',
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const dbConnected = health.data?.database?.isConnected;

  return (
    <Box>
      {/* Hero Section */}
      <Box className="sb-hero-bg" sx={{ pt: { xs: 7, md: 11 }, pb: { xs: 8, md: 12 } }}>
        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid size={{ xs: 12, md: 7 }}>
              <Chip
                label="Free Skill Exchanges & Paid Learning"
                color="primary"
                variant="outlined"
                sx={{
                  bgcolor: 'rgba(255,255,255,0.85)',
                  mb: 2.5,
                  fontWeight: 700,
                }}
              />
              <Typography
                variant="h1"
                sx={{
                  fontSize: { xs: '2.4rem', sm: '3.2rem', md: '3.9rem' },
                  lineHeight: 1.08,
                  mb: 2.5,
                }}
              >
                Share what you know.{' '}
                <Box component="span" className="sb-gradient-text">
                  Learn what you love.
                </Box>
              </Typography>
              <Typography
                variant="h6"
                color="text.secondary"
                sx={{ fontWeight: 400, lineHeight: 1.6, mb: 4, maxWidth: 580 }}
              >
                Skill Bridge connects curious learners and passionate teachers across technology,
                languages, art, cooking, music, and business — all in one vibrant community.
              </Typography>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={4}>
                <Button
                  component={RouterLink}
                  to="/register"
                  variant="contained"
                  size="large"
                  endIcon={<ArrowForwardRoundedIcon />}
                >
                  Start Exchanging Skills
                </Button>
                <Button
                  component={RouterLink}
                  to="/about"
                  variant="outlined"
                  size="large"
                  sx={{ bgcolor: 'rgba(255,255,255,0.8)' }}
                >
                  Explore How It Works
                </Button>
              </Stack>

              <Stack direction="row" flexWrap="wrap" gap={1}>
                {categories.map((cat) => (
                  <Chip
                    key={cat.label}
                    label={cat.label}
                    sx={{ bgcolor: cat.bg, color: cat.color, fontWeight: 700 }}
                  />
                ))}
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <Card
                className="sb-glass-card"
                sx={{
                  p: 1,
                  boxShadow: '0 24px 60px rgba(91, 75, 255, 0.14)',
                }}
              >
                <CardContent>
                  <Typography variant="subtitle2" color="primary" fontWeight={700} gutterBottom>
                    EXAMPLE MUTUAL MATCH
                  </Typography>
                  <Stack spacing={2} mt={2}>
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: 3,
                        bgcolor: '#F3F1FF',
                        border: '1px solid #DFDAFF',
                      }}
                    >
                      <Typography fontWeight={700}>Ananya Sharma</Typography>
                      <Typography variant="body2" color="text.secondary" mt={0.5}>
                        Can teach: <strong>JavaScript</strong>
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Wants to learn: <strong>Python</strong>
                      </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: '50%',
                          display: 'grid',
                          placeItems: 'center',
                          background: 'linear-gradient(135deg, #5B4BFF 0%, #FF5C8A 100%)',
                          color: '#fff',
                          boxShadow: '0 8px 20px rgba(255, 92, 138, 0.35)',
                        }}
                      >
                        <SwapHorizRoundedIcon />
                      </Box>
                    </Box>

                    <Box
                      sx={{
                        p: 2,
                        borderRadius: 3,
                        bgcolor: '#FFF0F4',
                        border: '1px solid #FFD6E2',
                      }}
                    >
                      <Typography fontWeight={700}>Rohan Verma</Typography>
                      <Typography variant="body2" color="text.secondary" mt={0.5}>
                        Can teach: <strong>Python</strong>
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Wants to learn: <strong>JavaScript</strong>
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 9 } }}>
        <Box textAlign="center" maxWidth={640} mx="auto" mb={6}>
          <Typography variant="overline" color="primary" fontWeight={800} letterSpacing={1.4}>
            EVERYTHING YOU NEED
          </Typography>
          <Typography variant="h2" sx={{ fontSize: { xs: '1.9rem', md: '2.6rem' }, mt: 1, mb: 1.5 }}>
            Built for real skill sharing
          </Typography>
          <Typography color="text.secondary">
            From mutual matching and live chat to online sessions, teaching rewards, and optional
            paid services in INR.
          </Typography>
        </Box>

        <Grid container spacing={3}>
          {features.map((feature, index) => {
            const palette = getPalette(index);
            return (
              <Grid key={feature.title} size={{ xs: 12, sm: 6, md: 4 }}>
                <Card sx={{ height: '100%', ...pastelCardSx(index) }}>
                  <CardContent sx={{ p: 3.25 }}>
                    <Box
                      sx={{
                        width: 52,
                        height: 52,
                        borderRadius: 3,
                        display: 'grid',
                        placeItems: 'center',
                        background: palette.solidGradient,
                        color: '#FFFFFF',
                        boxShadow: `0 8px 18px ${palette.shadow}`,
                        mb: 2.25,
                      }}
                    >
                      {feature.icon}
                    </Box>
                    <Typography variant="h6" gutterBottom>
                      {feature.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" lineHeight={1.65}>
                      {feature.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>

        {/* System Status Check (Phase 1 connectivity indicator) */}
        <Box mt={7}>
          <Card variant="outlined" sx={{ bgcolor: '#FFFFFF' }}>
            <CardContent sx={{ p: 3 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', sm: 'center' }}
                spacing={2}
              >
                <Box>
                  <Typography variant="subtitle1" fontWeight={700}>
                    Platform Connectivity Status
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Live connection check between the React client, Express API, and MongoDB.
                  </Typography>
                </Box>

                {health.loading ? (
                  <Stack direction="row" spacing={1} alignItems="center">
                    <CircularProgress size={18} />
                    <Typography variant="body2">Checking API...</Typography>
                  </Stack>
                ) : health.error ? (
                  <Alert
                    severity="warning"
                    icon={<ErrorOutlineRoundedIcon fontSize="inherit" />}
                    sx={{ py: 0.25 }}
                  >
                    API offline ({health.error})
                  </Alert>
                ) : (
                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    <Chip
                      icon={<CheckCircleRoundedIcon />}
                      label="API Connected"
                      color="success"
                      variant="filled"
                      size="small"
                    />
                    <Chip
                      label={
                        dbConnected
                          ? `MongoDB: ${health.data.database.state}`
                          : `MongoDB: ${health.data.database.state}`
                      }
                      color={dbConnected ? 'success' : 'warning'}
                      variant={dbConnected ? 'filled' : 'outlined'}
                      size="small"
                    />
                  </Stack>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Box>
      </Container>
    </Box>
  );
}

export default LandingPage;
