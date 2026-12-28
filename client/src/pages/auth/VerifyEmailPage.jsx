import { useEffect, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import AuthCardLayout from '../../components/auth/AuthCardLayout';
import { useAuth } from '../../context/AuthContext';
import { resendVerificationRequest } from '../../services/auth.service';

function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const { verifyEmail, isAuthenticated, user } = useAuth();

  const [status, setStatus] = useState(token ? 'verifying' : 'idle');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [devUrl, setDevUrl] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    verifyEmail(token)
      .then(() => {
        if (active) {
          setStatus('success');
          setMessage('Your email address has been verified. Welcome to Skill Bridge!');
        }
      })
      .catch((err) => {
        if (active) {
          setStatus('error');
          setMessage(err.friendlyMessage || 'Verification link is invalid or expired.');
        }
      });
    return () => {
      active = false;
    };
  }, [token, verifyEmail]);

  const handleResend = async (e) => {
    e.preventDefault();
    setSending(true);
    setMessage('');
    setDevUrl('');
    try {
      const res = await resendVerificationRequest(email.trim());
      setStatus('resent');
      setMessage(res.message);
      if (res.data?.devVerificationUrl) {
        setDevUrl(res.data.devVerificationUrl);
      }
    } catch (err) {
      setStatus('error');
      setMessage(err.friendlyMessage || 'Could not resend verification email.');
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthCardLayout
      title="Email Verification"
      subtitle="Verify your email address to unlock all Skill Bridge features."
    >
      {status === 'verifying' ? (
        <Stack alignItems="center" spacing={2} py={3}>
          <CircularProgress />
          <Typography color="text.secondary">Verifying your email address...</Typography>
        </Stack>
      ) : null}

      {status === 'success' ? (
        <Stack alignItems="center" spacing={2} textAlign="center">
          <CheckCircleRoundedIcon color="success" sx={{ fontSize: 56 }} />
          <Alert severity="success" sx={{ width: '100%' }}>
            {message}
          </Alert>
          <Button
            component={RouterLink}
            to={isAuthenticated ? '/dashboard' : '/login'}
            variant="contained"
            size="large"
          >
            {isAuthenticated ? 'Go to Dashboard' : 'Proceed to Login'}
          </Button>
        </Stack>
      ) : null}

      {status !== 'verifying' && status !== 'success' ? (
        <Stack spacing={2}>
          {message ? (
            <Alert severity={status === 'error' ? 'error' : 'info'}>{message}</Alert>
          ) : null}
          {devUrl ? (
            <Alert severity="info">
              Dev mode link:{' '}
              <a href={devUrl} style={{ fontWeight: 700, textDecoration: 'underline' }}>
                Click to verify now
              </a>
            </Alert>
          ) : null}
          <Box component="form" onSubmit={handleResend}>
            <Stack spacing={2}>
              <TextField
                label="Email address"
                type="email"
                required
                fullWidth
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button type="submit" variant="contained" size="large" fullWidth disabled={sending}>
                {sending ? 'Sending...' : 'Resend Verification Link'}
              </Button>
            </Stack>
          </Box>
        </Stack>
      ) : null}
    </AuthCardLayout>
  );
}

export default VerifyEmailPage;
