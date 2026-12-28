import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, Link, Stack, TextField, Typography } from '@mui/material';
import AuthCardLayout from '../../components/auth/AuthCardLayout';
import { forgotPasswordRequest } from '../../services/auth.service';

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [devUrl, setDevUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setDevUrl('');
    setSubmitting(true);
    try {
      const res = await forgotPasswordRequest(email.trim());
      setSuccess(res.message);
      if (res.data?.devResetUrl) {
        setDevUrl(res.data.devResetUrl);
      }
    } catch (err) {
      setError(err.friendlyMessage || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCardLayout
      title="Forgot password?"
      subtitle="Enter your email address and we'll send you a reset link."
      footer={
        <Typography variant="body2" color="text.secondary">
          Remembered your password?{' '}
          <Link component={RouterLink} to="/login" fontWeight={700}>
            Back to Login
          </Link>
        </Typography>
      }
    >
      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}
      {success ? (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      ) : null}
      {devUrl ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Dev preview reset link:{' '}
          <a href={devUrl} style={{ fontWeight: 700, textDecoration: 'underline' }}>
            Reset Password
          </a>
        </Alert>
      ) : null}

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <TextField
            label="Email address"
            type="email"
            required
            fullWidth
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting}>
            {submitting ? 'Sending link...' : 'Send Reset Link'}
          </Button>
        </Stack>
      </Box>
    </AuthCardLayout>
  );
}

export default ForgotPasswordPage;
