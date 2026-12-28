import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Link, Stack, TextField, Typography } from '@mui/material';
import AuthCardLayout from '../../components/auth/AuthCardLayout';
import { useAuth } from '../../context/AuthContext';

function AdminLoginPage() {
  const navigate = useNavigate();
  const { adminLogin } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await adminLogin(form);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.friendlyMessage || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCardLayout
      badge="ADMIN ACCESS"
      title="Admin Sign In"
      subtitle="Restricted portal for Skill Bridge administrators."
      footer={
        <Typography variant="body2" color="text.secondary">
          Not an administrator?{' '}
          <Link component={RouterLink} to="/login" fontWeight={700}>
            User Login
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
            label="Admin email"
            type="email"
            required
            fullWidth
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <TextField
            label="Password"
            type="password"
            required
            fullWidth
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In as Admin'}
          </Button>
        </Stack>
      </Box>
    </AuthCardLayout>
  );
}

export default AdminLoginPage;
