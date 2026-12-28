import { useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, Link, Stack, TextField, Typography } from '@mui/material';
import AuthCardLayout from '../../components/auth/AuthCardLayout';
import { resetPasswordRequest } from '../../services/auth.service';
import { TOKEN_STORAGE_KEY } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Reset token is missing from the URL.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPasswordRequest({ token, password });
      localStorage.setItem(TOKEN_STORAGE_KEY, res.data.token);
      setUser(res.data.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.friendlyMessage || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCardLayout
      title="Reset password"
      subtitle="Choose a strong new password for your Skill Bridge account."
      footer={
        <Typography variant="body2" color="text.secondary">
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

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <TextField
            label="New password"
            type="password"
            required
            fullWidth
            helperText="At least 8 characters with letters and numbers"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <TextField
            label="Confirm new password"
            type="password"
            required
            fullWidth
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting}>
            {submitting ? 'Updating password...' : 'Update Password'}
          </Button>
        </Stack>
      </Box>
    </AuthCardLayout>
  );
}

export default ResetPasswordPage;
