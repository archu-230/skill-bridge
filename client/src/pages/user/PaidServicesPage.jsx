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
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CurrencyRupeeRoundedIcon from '@mui/icons-material/CurrencyRupeeRounded';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import LoadingScreen from '../../components/common/LoadingScreen';
import { createPaidService, fetchPaidServices } from '../../services/paidService.service';
import { fetchCategories, fetchSkills } from '../../services/skill.service';
import { resolveAssetUrl } from '../../utils/media';
import { hexAccentCardSx } from '../../utils/cardTemplates';

function PaidServicesPage() {
  const [tab, setTab] = useState(0); // 0 browse all, 1 my listings
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryId: '',
    skillId: '',
    priceInr: '',
    durationMinutes: 60,
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchPaidServices({
        mine: tab === 1 ? 'true' : 'false',
        search,
        category: categoryFilter,
      });
      setServices(res.data.services || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not load paid services.' });
    } finally {
      setLoading(false);
    }
  }, [tab, search, categoryFilter]);

  useEffect(() => {
    Promise.all([fetchCategories(), fetchSkills({ limit: 200 })])
      .then(([catRes, skillRes]) => {
        const cats = catRes.data.categories || [];
        setCategories(cats);
        setSkills(skillRes.data.skills || []);
        if (cats.length > 0) setForm((prev) => ({ ...prev, categoryId: cats[0]._id }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      await createPaidService({
        ...form,
        skillId: form.skillId || null,
        priceInr: Number(form.priceInr),
        durationMinutes: Number(form.durationMinutes),
      });
      setCreateOpen(false);
      setForm((prev) => ({
        ...prev,
        title: '',
        description: '',
        skillId: '',
        priceInr: '',
        durationMinutes: 60,
      }));
      setFeedback({ type: 'success', message: 'Paid service listing created!' });
      setTab(1);
      loadServices();
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not create listing.' });
    } finally {
      setSaving(false);
    }
  };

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
          <Typography variant="h4">Paid Learning Services</Typography>
          <Typography variant="body2" color="text.secondary">
            Optional paid sessions priced in Indian Rupees (INR), separate from free skill exchanges.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button component={RouterLink} to="/bookings" variant="outlined">
            My Bookings &amp; Payments
          </Button>
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={() => setCreateOpen(true)}
          >
            Offer Paid Service
          </Button>
        </Stack>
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

      <Tabs
        value={tab}
        onChange={(_, val) => setTab(val)}
        sx={{ mb: 3, bgcolor: '#FFFFFF', borderRadius: 3, p: 0.5, border: '1px solid', borderColor: 'divider' }}
      >
        <Tab label="Browse Paid Services" />
        <Tab label="My Service Listings" />
      </Tabs>

      {tab === 0 ? (
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 2.5 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Search paid services"
                  fullWidth
                  size="small"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <FormControl fullWidth size="small">
                  <InputLabel id="svc-cat-filter">Category</InputLabel>
                  <Select
                    labelId="svc-cat-filter"
                    label="Category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    <MenuItem value="">All Categories</MenuItem>
                    {categories.map((cat) => (
                      <MenuItem key={cat._id} value={cat._id}>
                        {cat.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 2 }}>
                <Button fullWidth variant="outlined" onClick={() => { setSearch(''); setCategoryFilter(''); }}>
                  Reset
                </Button>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      ) : null}

      {loading ? (
        <LoadingScreen message="Loading paid services..." />
      ) : services.length === 0 ? (
        <Card sx={{ p: 5, textAlign: 'center' }}>
          <CurrencyRupeeRoundedIcon color="success" sx={{ fontSize: 52, mb: 1 }} />
          <Typography variant="h6" gutterBottom>
            No paid service listings found
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Teachers can optionally create paid learning services priced in INR here.
          </Typography>
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setCreateOpen(true)}>
            Create First Listing
          </Button>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {services.map((svc) => (
            <Grid key={svc._id} size={{ xs: 12, sm: 6, md: 4 }}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  ...hexAccentCardSx(svc.category?.color || '#00B894'),
                }}
              >
                <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                    <Chip
                      label={svc.category?.name || 'Service'}
                      size="small"
                      sx={{
                        bgcolor: `${svc.category?.color || '#5B4BFF'}18`,
                        color: svc.category?.color || '#5B4BFF',
                      }}
                    />
                    <Chip
                      label={`₹${svc.priceInr}`}
                      color="success"
                      size="small"
                      sx={{ fontWeight: 700 }}
                    />
                  </Stack>

                  <Typography variant="h6" gutterBottom>
                    {svc.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    mb={2}
                    sx={{
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      flex: 1,
                    }}
                  >
                    {svc.description}
                  </Typography>

                  <Stack direction="row" spacing={1} alignItems="center" mb={2}>
                    <Avatar
                      src={resolveAssetUrl(svc.teacher?.profilePicture?.url)}
                      alt={svc.teacher?.fullName}
                      sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: '0.85rem' }}
                    >
                      {svc.teacher?.fullName?.charAt(0)?.toUpperCase()}
                    </Avatar>
                    <Typography variant="caption" fontWeight={700} noWrap>
                      {svc.teacher?.fullName}
                    </Typography>
                    <Stack direction="row" spacing={0.25} alignItems="center" ml="auto" color="text.secondary">
                      <AccessTimeRoundedIcon sx={{ fontSize: 14 }} />
                      <Typography variant="caption">{svc.durationMinutes}m</Typography>
                    </Stack>
                  </Stack>

                  <Button
                    component={RouterLink}
                    to={`/services/${svc._id}`}
                    variant="contained"
                    size="small"
                    fullWidth
                  >
                    View Details &amp; Book
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Create Paid Service Dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleCreate}>
          <DialogTitle>Offer a Paid Learning Service</DialogTitle>
          <DialogContent>
            <Stack spacing={2} mt={1}>
              <TextField
                label="Service title"
                required
                fullWidth
                placeholder="e.g., 1-on-1 React & Interview Coaching"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth required>
                    <InputLabel id="new-svc-cat">Category</InputLabel>
                    <Select
                      labelId="new-svc-cat"
                      label="Category"
                      value={form.categoryId}
                      onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    >
                      {categories.map((cat) => (
                        <MenuItem key={cat._id} value={cat._id}>
                          {cat.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel id="new-svc-skill">Related Skill (optional)</InputLabel>
                    <Select
                      labelId="new-svc-skill"
                      label="Related Skill (optional)"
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
                </Grid>
              </Grid>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Price (INR ₹)"
                    type="number"
                    required
                    fullWidth
                    inputProps={{ min: 1 }}
                    value={form.priceInr}
                    onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Duration (minutes)"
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
                label="Description"
                required
                multiline
                rows={4}
                fullWidth
                placeholder="Describe what learners will gain, topics covered, and prerequisites..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2.5, pt: 1 }}>
            <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Publishing...' : 'Publish Listing'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Container>
  );
}

export default PaidServicesPage;
