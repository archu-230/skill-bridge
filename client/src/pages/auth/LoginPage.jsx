import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded';
import GoogleIcon from '@mui/icons-material/Google';
import SmsRoundedIcon from '@mui/icons-material/SmsRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import AuthCardLayout from '../../components/auth/AuthCardLayout';
import { useAuth } from '../../context/AuthContext';
import { getFirebaseClientAuth, isFirebaseConfigured } from '../../config/firebase';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle, loginWithFirebasePhoneToken } = useAuth();
  const redirectPath = location.state?.from?.pathname || '/dashboard';

  const [tab, setTab] = useState(0);
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);

  // Phone OTP state
  const [phoneForm, setPhoneForm] = useState({
    phoneNumber: '',
    otp: '',
    fullName: '',
    email: '',
  });
  const [confirmationResult, setConfirmationResult] = useState(null);
  const recaptchaRef = useRef(null);

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (recaptchaRef.current) {
        recaptchaRef.current.clear();
        recaptchaRef.current = null;
      }
    };
  }, []);

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await login(form);
      const nextRoute = res.data.user.role === 'admin' ? '/admin/dashboard' : redirectPath;
      navigate(nextRoute, { replace: true });
    } catch (err) {
      setError(err.friendlyMessage || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await loginWithGoogle();
      const nextRoute = res.data.user.role === 'admin' ? '/admin/dashboard' : redirectPath;
      navigate(nextRoute, { replace: true });
    } catch (err) {
      setError(err.friendlyMessage || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!isFirebaseConfigured) {
      setError(
        'Firebase is not yet configured. Add VITE_FIREBASE_* keys to client/.env to enable Phone OTP.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const auth = getFirebaseClientAuth();
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'sb-recaptcha-container', {
          size: 'invisible',
        });
      }
      const confirmation = await signInWithPhoneNumber(
        auth,
        phoneForm.phoneNumber.trim(),
        recaptchaRef.current
      );
      setConfirmationResult(confirmation);
      setInfo(`OTP sent to ${phoneForm.phoneNumber.trim()}. Enter the 6-digit code below.`);
    } catch (err) {
      setError(err.message || 'Could not send OTP. Use E.164 format (e.g. +919876543210).');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const result = await confirmationResult.confirm(phoneForm.otp.trim());
      const idToken = await result.user.getIdToken();
      await loginWithFirebasePhoneToken({
        idToken,
        fullName: phoneForm.fullName.trim() || undefined,
        email: phoneForm.email.trim() || undefined,
      });
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(err.friendlyMessage || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCardLayout
      title="Welcome back"
      subtitle="Sign in to continue teaching, learning, and exchanging skills."
      footer={
        <Stack spacing={1}>
          <Typography variant="body2" color="text.secondary">
            New to Skill Bridge?{' '}
            <Link component={RouterLink} to="/register" fontWeight={700}>
              Create an account
            </Link>
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Administrator?{' '}
            <Link component={RouterLink} to="/admin/login" fontWeight={600}>
              Admin Sign In
            </Link>
          </Typography>
        </Stack>
      }
    >
      <Tabs
        value={tab}
        onChange={(_, val) => {
          setTab(val);
          setError('');
          setInfo('');
        }}
        variant="fullWidth"
        sx={{ mb: 3, bgcolor: '#F4F5FB', borderRadius: 2.5, p: 0.5 }}
      >
        <Tab icon={<EmailRoundedIcon fontSize="small" />} iconPosition="start" label="Email" />
        <Tab icon={<SmsRoundedIcon fontSize="small" />} iconPosition="start" label="Phone OTP" />
      </Tabs>

      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}
      {info ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          {info}
        </Alert>
      ) : null}

      {tab === 0 ? (
        <Box component="form" onSubmit={handleEmailLogin}>
          <Stack spacing={2}>
            <TextField
              label="Email address"
              type="email"
              required
              fullWidth
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <TextField
              label="Password"
              type={showPassword ? 'text' : 'password'}
              required
              fullWidth
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword((prev) => !prev)}
                      edge="end"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <VisibilityOffRoundedIcon /> : <VisibilityRoundedIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <Box textAlign="right">
              <Link component={RouterLink} to="/forgot-password" variant="body2" fontWeight={600}>
                Forgot password?
              </Link>
            </Box>
            <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </Stack>
        </Box>
      ) : (
        <Box>
          {!isFirebaseConfigured ? (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Firebase Phone OTP is ready to connect. Add your <code>VITE_FIREBASE_*</code> keys in{' '}
              <code>client/.env</code> and Firebase Admin keys in <code>server/.env</code>.
            </Alert>
          ) : null}
          {!confirmationResult ? (
            <Box component="form" onSubmit={handleSendOtp}>
              <Stack spacing={2}>
                <TextField
                  label="Phone number (with country code)"
                  placeholder="+919876543210"
                  required
                  fullWidth
                  value={phoneForm.phoneNumber}
                  onChange={(e) => setPhoneForm({ ...phoneForm, phoneNumber: e.target.value })}
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={submitting}
                >
                  {submitting ? 'Sending OTP...' : 'Send OTP'}
                </Button>
              </Stack>
            </Box>
          ) : (
            <Box component="form" onSubmit={handleVerifyOtp}>
              <Stack spacing={2}>
                <TextField
                  label="6-digit OTP"
                  required
                  fullWidth
                  value={phoneForm.otp}
                  onChange={(e) => setPhoneForm({ ...phoneForm, otp: e.target.value })}
                />
                <Typography variant="caption" color="text.secondary">
                  First time signing in with this number? Fill in your name and email below to
                  complete registration:
                </Typography>
                <TextField
                  label="Full name (new users)"
                  fullWidth
                  value={phoneForm.fullName}
                  onChange={(e) => setPhoneForm({ ...phoneForm, fullName: e.target.value })}
                />
                <TextField
                  label="Email address (new users)"
                  type="email"
                  fullWidth
                  value={phoneForm.email}
                  onChange={(e) => setPhoneForm({ ...phoneForm, email: e.target.value })}
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={submitting}
                >
                  {submitting ? 'Verifying...' : 'Verify OTP & Sign In'}
                </Button>
                <Button variant="text" onClick={() => setConfirmationResult(null)}>
                  Change phone number
                </Button>
              </Stack>
            </Box>
          )}
          <Box id="sb-recaptcha-container" />
        </Box>
      )}

      <Divider sx={{ my: 3 }}>
        <Typography variant="caption" color="text.secondary">
          OR CONTINUE WITH
        </Typography>
      </Divider>

      <Button
        variant="outlined"
        size="large"
        fullWidth
        startIcon={<GoogleIcon />}
        onClick={handleGoogleLogin}
        disabled={submitting}
      >
        Continue with Google
      </Button>
    </AuthCardLayout>
  );
}

export default LoginPage;
