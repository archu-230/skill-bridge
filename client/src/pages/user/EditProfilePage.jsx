import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  Grid2 as Grid,
  IconButton,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import PhotoCameraRoundedIcon from '@mui/icons-material/PhotoCameraRounded';
import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import LoadingScreen from '../../components/common/LoadingScreen';
import { useAuth } from '../../context/AuthContext';
import {
  deleteMyCertificate,
  fetchMyProfile,
  updateMyProfile,
  uploadMyAvatar,
  uploadMyCertificate,
} from '../../services/user.service';
import { resolveAssetUrl } from '../../utils/media';

function EditProfilePage() {
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    fullName: '',
    phoneNumber: '',
    bio: '',
    location: '',
    participationRole: 'both',
    isOnlineAvailable: true,
  });
  const [profile, setProfile] = useState(null);
  const [certForm, setCertForm] = useState({ title: '', issuer: '', file: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCert, setUploadingCert] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    fetchMyProfile()
      .then((res) => {
        const u = res.data.user;
        setProfile(u);
        setForm({
          fullName: u.fullName || '',
          phoneNumber: u.phoneNumber || '',
          bio: u.bio || '',
          location: u.location || '',
          participationRole: u.participationRole || 'both',
          isOnlineAvailable: u.isOnlineAvailable !== false,
        });
      })
      .catch((err) => {
        setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not load profile.' });
      })
      .finally(() => setLoading(false));
  }, []);

  const syncUser = (updated) => {
    setProfile(updated);
    setUser(updated);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await updateMyProfile(form);
      syncUser(res.data.user);
      setFeedback({ type: 'success', message: 'Profile updated successfully!' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not update profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await uploadMyAvatar(file);
      syncUser(res.data.user);
      setFeedback({ type: 'success', message: 'Profile picture updated!' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not upload photo.' });
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleAddCertificate = async (e) => {
    e.preventDefault();
    if (!certForm.file) {
      setFeedback({ type: 'error', message: 'Please choose an image or PDF certificate file.' });
      return;
    }
    setUploadingCert(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await uploadMyCertificate(certForm);
      syncUser(res.data.user);
      setCertForm({ title: '', issuer: '', file: null });
      setFeedback({ type: 'success', message: 'Certificate uploaded!' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not upload certificate.' });
    } finally {
      setUploadingCert(false);
    }
  };

  const confirmDeleteCert = async () => {
    if (!deleteTarget) return;
    try {
      const res = await deleteMyCertificate(deleteTarget._id);
      syncUser(res.data.user);
      setFeedback({ type: 'success', message: 'Certificate removed.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not remove certificate.' });
    } finally {
      setDeleteTarget(null);
    }
  };

  if (loading) return <LoadingScreen message="Loading profile editor..." />;

  return (
    <Container maxWidth="md" sx={{ py: 5 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4">Edit Profile</Typography>
          <Typography variant="body2" color="text.secondary">
            Keep your bio, photo, location, and optional skill certificates up to date.
          </Typography>
        </Box>
        <Button variant="outlined" onClick={() => navigate('/profile')}>
          View Profile
        </Button>
      </Stack>

      {feedback.message ? (
        <Alert
          severity={feedback.type || 'info'}
          sx={{ mb: 3 }}
          onClose={() => setFeedback({ type: '', message: '' })}
        >
          {feedback.message}
        </Alert>
      ) : null}

      {/* Avatar Upload Card */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems="center">
            <Avatar
              src={resolveAssetUrl(profile?.profilePicture?.url)}
              alt={profile?.fullName}
              sx={{ width: 92, height: 92, bgcolor: 'primary.main', fontSize: '2rem' }}
            >
              {profile?.fullName?.charAt(0)?.toUpperCase()}
            </Avatar>
            <Box>
              <Typography variant="h6">Profile Picture</Typography>
              <Typography variant="body2" color="text.secondary" mb={1.5}>
                JPG, PNG, WEBP, or GIF — up to 5 MB.
              </Typography>
              <Button
                component="label"
                variant="outlined"
                startIcon={<PhotoCameraRoundedIcon />}
                disabled={uploadingAvatar}
              >
                {uploadingAvatar ? 'Uploading...' : 'Change Photo'}
                <input hidden accept="image/*" type="file" onChange={handleAvatarChange} />
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Main Profile Form */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 3.5 }}>
          <Box component="form" onSubmit={handleSave}>
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Full name"
                  required
                  fullWidth
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Phone number"
                  placeholder="+919876543210"
                  fullWidth
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Location"
                  placeholder="e.g., Chennai, India"
                  fullWidth
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Short biography"
                  multiline
                  rows={3}
                  fullWidth
                  inputProps={{ maxLength: 500 }}
                  helperText={`${form.bio.length}/500 characters`}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 1, fontSize: '0.875rem', fontWeight: 600 }}>
                    How do you want to participate?
                  </FormLabel>
                  <ToggleButtonGroup
                    exclusive
                    fullWidth
                    color="primary"
                    value={form.participationRole}
                    onChange={(_, val) => {
                      if (val) setForm({ ...form, participationRole: val });
                    }}
                  >
                    <ToggleButton value="teach">Teach</ToggleButton>
                    <ToggleButton value="learn">Learn</ToggleButton>
                    <ToggleButton value="both">Both</ToggleButton>
                  </ToggleButtonGroup>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={form.isOnlineAvailable}
                      onChange={(e) => setForm({ ...form, isOnlineAvailable: e.target.checked })}
                      color="success"
                    />
                  }
                  label="Available for online learning sessions"
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Button type="submit" variant="contained" size="large" disabled={saving}>
                  {saving ? 'Saving changes...' : 'Save Changes'}
                </Button>
              </Grid>
            </Grid>
          </Box>
        </CardContent>
      </Card>

      {/* Certificates Card */}
      <Card>
        <CardContent sx={{ p: 3.5 }}>
          <Typography variant="h6" gutterBottom>
            Certificates &amp; Proof of Skills (Optional)
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2.5}>
            Upload optional images or PDFs to showcase your expertise.
          </Typography>

          <Box component="form" onSubmit={handleAddCertificate} mb={3}>
            <Grid container spacing={2} alignItems="center">
              <Grid size={{ xs: 12, sm: 5 }}>
                <TextField
                  label="Certificate title"
                  required
                  fullWidth
                  size="small"
                  value={certForm.title}
                  onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  label="Issuer (optional)"
                  fullWidth
                  size="small"
                  value={certForm.issuer}
                  onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}>
                <Button
                  component="label"
                  variant="outlined"
                  fullWidth
                  startIcon={<UploadFileRoundedIcon />}
                >
                  {certForm.file ? 'File Ready' : 'Choose File'}
                  <input
                    hidden
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) =>
                      setCertForm({ ...certForm, file: e.target.files?.[0] || null })
                    }
                  />
                </Button>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Button
                  type="submit"
                  variant="contained"
                  color="secondary"
                  disabled={uploadingCert}
                >
                  {uploadingCert ? 'Uploading...' : 'Add Certificate'}
                </Button>
                {certForm.file ? (
                  <Typography variant="caption" color="text.secondary" ml={2}>
                    Selected: {certForm.file.name}
                  </Typography>
                ) : null}
              </Grid>
            </Grid>
          </Box>

          <Divider sx={{ my: 2 }} />

          {profile?.certificates?.length > 0 ? (
            <Stack spacing={1.5}>
              {profile.certificates.map((cert) => (
                <Stack
                  key={cert._id}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ p: 1.5, borderRadius: 2.5, bgcolor: '#F6F7FC' }}
                >
                  <Box minWidth={0}>
                    <Typography fontWeight={700} noWrap>
                      {cert.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {cert.issuer || 'Uploaded proof'}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <IconButton
                      href={resolveAssetUrl(cert.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open certificate"
                    >
                      <OpenInNewRoundedIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      color="error"
                      onClick={() => setDeleteTarget(cert)}
                      aria-label="Delete certificate"
                    >
                      <DeleteOutlineRoundedIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Stack>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No certificates added yet.
            </Typography>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Remove Certificate?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Are you sure you want to delete <strong>{deleteTarget?.title}</strong>?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={confirmDeleteCert}>
            Remove
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default EditProfilePage;
