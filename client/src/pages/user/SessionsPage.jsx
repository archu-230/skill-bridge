import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid2 as Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import VideoCallRoundedIcon from '@mui/icons-material/VideoCallRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import LoadingScreen from '../../components/common/LoadingScreen';
import { useAuth } from '../../context/AuthContext';
import { fetchExchanges } from '../../services/exchange.service';
import {
  fetchUpcomingSessions,
  scheduleSession,
  sendSessionReminder,
  updateSession,
} from '../../services/session.service';
import { resolveAssetUrl } from '../../utils/media';
import { pastelCardSx } from '../../utils/cardTemplates';

const emptyForm = {
  exchangeRequestId: '',
  title: '',
  description: '',
  date: '',
  time: '',
  durationMinutes: 60,
  meetingLink: '',
};

const toDateInput = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const toTimeInput = (iso) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function SessionsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState([]);
  const [acceptedExchanges, setAcceptedExchanges] = useState([]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sessRes, exRes] = await Promise.all([
        fetchUpcomingSessions(),
        fetchExchanges({ box: 'all', status: 'accepted', limit: 100 }),
      ]);
      setSessions(sessRes.data.sessions || []);
      setAcceptedExchanges(exRes.data.exchanges || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not load sessions.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateDialog = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      exchangeRequestId: acceptedExchanges[0]?._id || '',
    });
    setDialogOpen(true);
  };

  const openEditDialog = (session) => {
    setEditingId(session._id);
    setForm({
      exchangeRequestId: session.exchangeRequest?._id || '',
      title: session.title || '',
      description: session.description || '',
      date: toDateInput(session.scheduledAt),
      time: toTimeInput(session.scheduledAt),
      durationMinutes: session.durationMinutes || 60,
      meetingLink: session.meetingLink || '',
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!form.date || !form.time) {
      setFeedback({ type: 'error', message: 'Please pick both a date and a time.' });
      return;
    }

    const scheduledAt = new Date(`${form.date}T${form.time}:00`).toISOString();
    setSaving(true);
    try {
      if (editingId) {
        await updateSession(editingId, {
          title: form.title,
          description: form.description,
          scheduledAt,
          durationMinutes: Number(form.durationMinutes),
          meetingLink: form.meetingLink,
        });
        setFeedback({ type: 'success', message: 'Online session updated!' });
      } else {
        await scheduleSession({
          exchangeRequestId: form.exchangeRequestId,
          title: form.title,
          description: form.description,
          scheduledAt,
          durationMinutes: Number(form.durationMinutes),
          meetingLink: form.meetingLink,
        });
        setFeedback({ type: 'success', message: 'Online session scheduled & reminder sent!' });
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not save session.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRemind = async (sessionId) => {
    setFeedback({ type: '', message: '' });
    try {
      await sendSessionReminder(sessionId);
      setFeedback({ type: 'success', message: 'Reminder notification sent to your partner.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not send reminder.' });
    }
  };

  if (loading) return <LoadingScreen message="Loading upcoming sessions..." />;

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4">Upcoming Online Sessions</Typography>
          <Typography variant="body2" color="text.secondary">
            Schedule online skill-sharing sessions with meeting links and automatic reminders.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon />}
          onClick={openCreateDialog}
          disabled={acceptedExchanges.length === 0}
        >
          Schedule Online Session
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

      {acceptedExchanges.length === 0 ? (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <VideoCallRoundedIcon color="primary" sx={{ fontSize: 52, mb: 1 }} />
          <Typography variant="h6" gutterBottom>
            Accept an exchange first to schedule sessions
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Online sessions are scheduled with your accepted skill-exchange partners.
          </Typography>
          <Button component={RouterLink} to="/exchanges" variant="contained">
            View Exchange Requests
          </Button>
        </Card>
      ) : sessions.length === 0 ? (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <CalendarMonthRoundedIcon color="secondary" sx={{ fontSize: 52, mb: 1 }} />
          <Typography variant="h6" gutterBottom>
            No upcoming online sessions yet
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Pick a date, time, and share an online meeting link (Google Meet, Zoom, Teams, etc.).
          </Typography>
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreateDialog}>
            Schedule Your First Session
          </Button>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {sessions.map((session, index) => {
            const partner = (session.participants || []).find((p) => p._id !== user?._id);
            const dt = new Date(session.scheduledAt);
            const dateStr = dt.toLocaleDateString('en-IN', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            const timeStr = dt.toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <Grid key={session._id} size={{ xs: 12, md: 6 }}>
                <Card sx={{ height: '100%', ...pastelCardSx(index + 2) }}>
                  <CardContent sx={{ p: 3 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={2}>
                      <Box minWidth={0}>
                        <Chip
                          icon={<VideoCallRoundedIcon />}
                          label="Online Session"
                          color="info"
                          size="small"
                          sx={{ mb: 1 }}
                        />
                        <Typography variant="h6">{session.title}</Typography>
                        {session.skill?.name ? (
                          <Chip
                            label={session.skill.name}
                            size="small"
                            variant="outlined"
                            color="primary"
                            sx={{ mt: 0.75 }}
                          />
                        ) : null}
                      </Box>
                      <Button
                        size="small"
                        startIcon={<EditRoundedIcon fontSize="small" />}
                        onClick={() => openEditDialog(session)}
                      >
                        Edit
                      </Button>
                    </Stack>

                    {partner ? (
                      <Stack direction="row" spacing={1.25} alignItems="center" mb={2}>
                        <Avatar
                          src={resolveAssetUrl(partner.profilePicture?.url)}
                          alt={partner.fullName}
                          sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: '0.85rem' }}
                        >
                          {partner.fullName?.charAt(0)?.toUpperCase()}
                        </Avatar>
                        <Typography variant="body2">
                          with <strong>{partner.fullName}</strong>
                        </Typography>
                      </Stack>
                    ) : null}

                    <Stack direction="row" spacing={2.5} flexWrap="wrap" mb={2} color="text.secondary">
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <CalendarMonthRoundedIcon fontSize="small" color="primary" />
                        <Typography variant="body2">{dateStr}</Typography>
                      </Stack>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <AccessTimeRoundedIcon fontSize="small" color="secondary" />
                        <Typography variant="body2">
                          {timeStr} · {session.durationMinutes} min
                        </Typography>
                      </Stack>
                    </Stack>

                    {session.description ? (
                      <Typography variant="body2" color="text.secondary" mb={2}>
                        {session.description}
                      </Typography>
                    ) : null}

                    <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
                      <Button
                        variant="contained"
                        color="primary"
                        size="small"
                        href={session.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        startIcon={<VideoCallRoundedIcon />}
                      >
                        Join Online
                      </Button>
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<NotificationsActiveRoundedIcon />}
                        onClick={() => handleRemind(session._id)}
                      >
                        Send Reminder
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Schedule / Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle>
            {editingId ? 'Edit Online Session' : 'Schedule Online Session'}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} mt={1}>
              {!editingId ? (
                <FormControl fullWidth required>
                  <InputLabel id="sess-exchange-label">Exchange Partner</InputLabel>
                  <Select
                    labelId="sess-exchange-label"
                    label="Exchange Partner"
                    value={form.exchangeRequestId}
                    onChange={(e) => setForm({ ...form, exchangeRequestId: e.target.value })}
                  >
                    {acceptedExchanges.map((ex) => {
                      const other = ex.sender?._id === user?._id ? ex.receiver : ex.sender;
                      return (
                        <MenuItem key={ex._id} value={ex._id}>
                          {other?.fullName} — {ex.requestedSkill?.name || 'Skill Exchange'}
                        </MenuItem>
                      );
                    })}
                  </Select>
                </FormControl>
              ) : null}

              <TextField
                label="Session title"
                required
                fullWidth
                placeholder="e.g., JavaScript Hooks Walkthrough"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    label="Date"
                    type="date"
                    required
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    label="Time"
                    type="time"
                    required
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    label="Duration (min)"
                    type="number"
                    required
                    fullWidth
                    inputProps={{ min: 15, max: 240 }}
                    value={form.durationMinutes}
                    onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                  />
                </Grid>
              </Grid>

              <TextField
                label="Online meeting link"
                type="url"
                required
                fullWidth
                placeholder="https://meet.google.com/abc-defg-hij"
                value={form.meetingLink}
                onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
              />

              <TextField
                label="Session details (optional)"
                multiline
                rows={3}
                fullWidth
                placeholder="Agenda, topics to cover, or prep notes..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2.5, pt: 1 }}>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Schedule Session'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Container>
  );
}

export default SessionsPage;
