import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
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
  Divider,
  FormControl,
  Grid2 as Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import LoadingScreen from '../../components/common/LoadingScreen';
import { fetchMyRewards, recordTeachingActivity } from '../../services/reward.service';
import { fetchSkills } from '../../services/skill.service';
import { useAuth } from '../../context/AuthContext';
import { hexAccentCardSx } from '../../utils/cardTemplates';

function RewardsPage() {
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    pointsBalance: 0,
    config: { pointsPerTeachingSession: 50 },
    badges: [],
    history: [],
  });
  const [skills, setSkills] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ activityTitle: '', description: '', skillId: '' });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rewRes, skillRes] = await Promise.all([
        fetchMyRewards(),
        fetchSkills({ limit: 200 }),
      ]);
      setData(rewRes.data);
      setSkills(skillRes.data.skills || []);
      if (user) {
        setUser({ ...user, pointsBalance: rewRes.data.pointsBalance });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not load rewards.' });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRecord = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await recordTeachingActivity({
        activityType: 'teaching',
        activityTitle: form.activityTitle.trim(),
        description: form.description.trim(),
        skillId: form.skillId || null,
      });
      const unlocked = res.data.newlyUnlockedBadges || [];
      setFeedback({
        type: 'success',
        message:
          unlocked.length > 0
            ? `${res.message} Unlocked badge: ${unlocked.map((b) => b.name).join(', ')}!`
            : res.message,
      });
      setForm({ activityTitle: '', description: '', skillId: '' });
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not record activity.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingScreen message="Loading points and badges..." />;

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      {/* Hero Balance Card */}
      <Card
        sx={{
          mb: 4,
          color: '#FFFFFF',
          background: 'linear-gradient(135deg, #5B4BFF 0%, #FF5C8A 65%, #FF9F1C 100%)',
        }}
      >
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            spacing={2}
          >
            <Box>
              <Typography variant="overline" sx={{ opacity: 0.9, letterSpacing: 1.4 }}>
                TEACHING REWARDS
              </Typography>
              <Typography variant="h2" sx={{ mt: 0.5 }}>
                {data.pointsBalance} Points
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.92, mt: 1 }}>
                Points are earned exclusively through teaching activities (+
                {data.config?.pointsPerTeachingSession || 50} pts per logged teaching session).
              </Typography>
            </Box>
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={() => setDialogOpen(true)}
              sx={{
                bgcolor: '#FFFFFF',
                color: '#5B4BFF',
                background: '#FFFFFF',
                '&:hover': { bgcolor: '#F4F3FF' },
              }}
            >
              Log Teaching Activity
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {feedback.message ? (
        <Alert
          severity={feedback.type || 'info'}
          sx={{ mb: 3 }}
          onClose={() => setFeedback({ type: '', message: '' })}
        >
          {feedback.message}
        </Alert>
      ) : null}

      {/* Badges */}
      <Typography variant="h5" gutterBottom>
        Badges &amp; Milestones
      </Typography>
      <Grid container spacing={2.5} mb={4}>
        {data.badges.map((badge) => (
          <Grid key={badge._id} size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              sx={{
                height: '100%',
                opacity: badge.unlocked ? 1 : 0.78,
                ...hexAccentCardSx(badge.color || '#5B4BFF'),
              }}
            >
              <CardContent sx={{ p: 3, textAlign: 'center' }}>
                <Box
                  sx={{
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    mx: 'auto',
                    mb: 1.5,
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: `${badge.color}20`,
                    color: badge.color,
                  }}
                >
                  {badge.unlocked ? (
                    <EmojiEventsRoundedIcon fontSize="large" />
                  ) : (
                    <LockRoundedIcon />
                  )}
                </Box>
                <Typography variant="h6" gutterBottom>
                  {badge.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
                  {badge.description}
                </Typography>
                <Chip
                  size="small"
                  icon={badge.unlocked ? <CheckCircleRoundedIcon /> : undefined}
                  label={badge.unlocked ? 'Unlocked' : `${badge.requiredPoints} pts required`}
                  color={badge.unlocked ? 'success' : 'default'}
                  variant={badge.unlocked ? 'filled' : 'outlined'}
                />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Activity History */}
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Stack direction="row" spacing={1} alignItems="center" mb={2}>
            <SchoolRoundedIcon color="primary" />
            <Typography variant="h6">Teaching Activity History</Typography>
          </Stack>
          <Divider sx={{ mb: 2 }} />
          {data.history.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No teaching activities recorded yet. Share a skill to earn your first points!
            </Typography>
          ) : (
            <Stack spacing={1.5}>
              {data.history.map((item) => (
                <Stack
                  key={item._id}
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  sx={{ p: 2, borderRadius: 2.5, bgcolor: '#F6F7FC' }}
                  spacing={1}
                >
                  <Box>
                    <Typography fontWeight={700}>{item.activityTitle}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {item.skill?.name ? `${item.skill.name} · ` : ''}
                      {new Date(item.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </Typography>
                    {item.description ? (
                      <Typography variant="body2" color="text.secondary" mt={0.5}>
                        {item.description}
                      </Typography>
                    ) : null}
                  </Box>
                  <Chip
                    label={
                      item.entryType === 'badge_unlocked'
                        ? 'Badge Unlocked'
                        : `+${item.points} pts`
                    }
                    color={item.entryType === 'badge_unlocked' ? 'warning' : 'success'}
                    size="small"
                  />
                </Stack>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Record Teaching Activity Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <Box component="form" onSubmit={handleRecord}>
          <DialogTitle>Log Teaching Activity</DialogTitle>
          <DialogContent>
            <Stack spacing={2} mt={1}>
              <Alert severity="info">
                Points are awarded only for teaching activities, not ordinary learning.
              </Alert>
              <TextField
                label="What did you teach?"
                required
                fullWidth
                placeholder="e.g., Taught React hooks to a beginner"
                value={form.activityTitle}
                onChange={(e) => setForm({ ...form, activityTitle: e.target.value })}
              />
              <FormControl fullWidth>
                <InputLabel id="rew-skill-label">Skill (optional)</InputLabel>
                <Select
                  labelId="rew-skill-label"
                  label="Skill (optional)"
                  value={form.skillId}
                  onChange={(e) => setForm({ ...form, skillId: e.target.value })}
                >
                  <MenuItem value="">None</MenuItem>
                  {skills.map((s) => (
                    <MenuItem key={s._id} value={s._id}>
                      {s.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Notes (optional)"
                multiline
                rows={2}
                fullWidth
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2.5, pt: 1 }}>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={submitting}>
              {submitting ? 'Saving...' : 'Claim Teaching Points'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Container>
  );
}

export default RewardsPage;
