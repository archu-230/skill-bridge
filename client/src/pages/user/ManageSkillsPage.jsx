import { useEffect, useMemo, useState } from 'react';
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
  FormControl,
  Grid2 as Grid,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import LoadingScreen from '../../components/common/LoadingScreen';
import { useAuth } from '../../context/AuthContext';
import { createCustomSkill, fetchCategories, fetchSkills } from '../../services/skill.service';
import { fetchMyProfile, updateMySkills } from '../../services/user.service';

function ManageSkillsPage() {
  const { setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);

  const [teachIds, setTeachIds] = useState([]);
  const [learnIds, setLearnIds] = useState([]);

  const [activeMode, setActiveMode] = useState('teach'); // 'teach' | 'learn'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [customOpen, setCustomOpen] = useState(false);
  const [customForm, setCustomForm] = useState({ name: '', categoryId: '', description: '' });
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    Promise.all([fetchCategories(), fetchSkills({ limit: 200 }), fetchMyProfile()])
      .then(([catRes, skillRes, userRes]) => {
        const cats = catRes.data.categories;
        setCategories(cats);
        setSkills(skillRes.data.skills);
        setTeachIds((userRes.data.user.skillsToTeach || []).map((s) => s._id));
        setLearnIds((userRes.data.user.skillsToLearn || []).map((s) => s._id));
        if (cats.length > 0) {
          setCustomForm((prev) => ({ ...prev, categoryId: cats[0]._id }));
        }
      })
      .catch((err) => {
        setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not load skills.' });
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredSkills = useMemo(() => {
    return skills.filter((skill) => {
      const catMatch =
        selectedCategory === 'all' || skill.category?._id === selectedCategory;
      const searchMatch =
        !searchQuery.trim() ||
        skill.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return catMatch && searchMatch;
    });
  }, [skills, selectedCategory, searchQuery]);

  const skillById = useMemo(() => {
    const map = new Map();
    skills.forEach((s) => map.set(s._id, s));
    return map;
  }, [skills]);

  const toggleSkill = (skillId, mode = activeMode) => {
    if (mode === 'teach') {
      setTeachIds((prev) =>
        prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
      );
    } else {
      setLearnIds((prev) =>
        prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
      );
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await updateMySkills({
        skillsToTeach: teachIds,
        skillsToLearn: learnIds,
      });
      setUser(res.data.user);
      setFeedback({ type: 'success', message: 'Your teaching and learning skills have been saved!' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not save skills.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCustom = async (e) => {
    e.preventDefault();
    setCreating(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await createCustomSkill(customForm);
      const newSkill = res.data.skill;
      setSkills((prev) => {
        if (prev.some((s) => s._id === newSkill._id)) return prev;
        return [...prev, newSkill].sort((a, b) => a.name.localeCompare(b.name));
      });
      // Automatically select it under the current mode
      if (activeMode === 'teach' && !teachIds.includes(newSkill._id)) {
        setTeachIds((prev) => [...prev, newSkill._id]);
      } else if (activeMode === 'learn' && !learnIds.includes(newSkill._id)) {
        setLearnIds((prev) => [...prev, newSkill._id]);
      }
      setCustomForm((prev) => ({ ...prev, name: '', description: '' }));
      setCustomOpen(false);
      setFeedback({
        type: 'success',
        message: res.data.existed
          ? `"${newSkill.name}" already existed and was added to your selection.`
          : `Custom skill "${newSkill.name}" created and selected! Remember to save.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not create custom skill.' });
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <LoadingScreen message="Loading skills & categories..." />;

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
          <Typography variant="h4">Manage Your Skills</Typography>
          <Typography variant="body2" color="text.secondary">
            Pick skills you can teach and skills you want to learn, or add your own custom skill.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<AddRoundedIcon />}
            onClick={() => setCustomOpen(true)}
          >
            Add Custom Skill
          </Button>
          <Button
            variant="contained"
            startIcon={<SaveRoundedIcon />}
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Skills'}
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

      {/* Selected Summary */}
      <Grid container spacing={2.5} mb={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            onClick={() => setActiveMode('teach')}
            sx={{
              cursor: 'pointer',
              borderColor: activeMode === 'teach' ? 'primary.main' : 'divider',
              borderWidth: activeMode === 'teach' ? 2 : 1,
            }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                <Typography fontWeight={700} color="primary">
                  Skills I Can Teach ({teachIds.length})
                </Typography>
                {activeMode === 'teach' ? (
                  <Chip label="Selecting" size="small" color="primary" />
                ) : null}
              </Stack>
              <Stack direction="row" flexWrap="wrap" gap={0.75}>
                {teachIds.length > 0 ? (
                  teachIds.map((id) => (
                    <Chip
                      key={id}
                      label={skillById.get(id)?.name || 'Skill'}
                      size="small"
                      color="primary"
                      onDelete={(e) => {
                        e.stopPropagation();
                        toggleSkill(id, 'teach');
                      }}
                    />
                  ))
                ) : (
                  <Typography variant="caption" color="text.secondary">
                    Click skills below to add what you can teach.
                  </Typography>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            onClick={() => setActiveMode('learn')}
            sx={{
              cursor: 'pointer',
              borderColor: activeMode === 'learn' ? 'secondary.main' : 'divider',
              borderWidth: activeMode === 'learn' ? 2 : 1,
            }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                <Typography fontWeight={700} color="secondary">
                  Skills I Want to Learn ({learnIds.length})
                </Typography>
                {activeMode === 'learn' ? (
                  <Chip label="Selecting" size="small" color="secondary" />
                ) : null}
              </Stack>
              <Stack direction="row" flexWrap="wrap" gap={0.75}>
                {learnIds.length > 0 ? (
                  learnIds.map((id) => (
                    <Chip
                      key={id}
                      label={skillById.get(id)?.name || 'Skill'}
                      size="small"
                      color="secondary"
                      onDelete={(e) => {
                        e.stopPropagation();
                        toggleSkill(id, 'learn');
                      }}
                    />
                  ))
                ) : (
                  <Typography variant="caption" color="text.secondary">
                    Click skills below to add what you want to learn.
                  </Typography>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filter & Skill Catalog */}
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            mb={2.5}
          >
            <TextField
              placeholder="Search skills..."
              size="small"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{ minWidth: { sm: 280 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
            <Typography variant="body2" color="text.secondary">
              Clicking adds to:{' '}
              <strong style={{ color: activeMode === 'teach' ? '#5B4BFF' : '#FF5C8A' }}>
                {activeMode === 'teach' ? 'Skills I Can Teach' : 'Skills I Want to Learn'}
              </strong>
            </Typography>
          </Stack>

          {/* Category filter chips */}
          <Stack direction="row" flexWrap="wrap" gap={1} mb={3}>
            <Chip
              label="All Categories"
              clickable
              color={selectedCategory === 'all' ? 'primary' : 'default'}
              onClick={() => setSelectedCategory('all')}
            />
            {categories.map((cat) => (
              <Chip
                key={cat._id}
                label={cat.name}
                clickable
                onClick={() => setSelectedCategory(cat._id)}
                sx={{
                  bgcolor: selectedCategory === cat._id ? cat.color : `${cat.color}15`,
                  color: selectedCategory === cat._id ? '#FFFFFF' : cat.color,
                  fontWeight: 700,
                }}
              />
            ))}
          </Stack>

          {filteredSkills.length > 0 ? (
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {filteredSkills.map((skill) => {
                const isSelected =
                  activeMode === 'teach'
                    ? teachIds.includes(skill._id)
                    : learnIds.includes(skill._id);
                const color = activeMode === 'teach' ? 'primary' : 'secondary';
                return (
                  <Chip
                    key={skill._id}
                    label={skill.isCustom ? `${skill.name} (Custom)` : skill.name}
                    clickable
                    icon={isSelected ? <CheckRoundedIcon /> : undefined}
                    color={isSelected ? color : 'default'}
                    variant={isSelected ? 'filled' : 'outlined'}
                    onClick={() => toggleSkill(skill._id)}
                  />
                );
              })}
            </Stack>
          ) : (
            <Box textAlign="center" py={4}>
              <Typography color="text.secondary" mb={1.5}>
                No matching skills found.
              </Typography>
              <Button
                variant="outlined"
                startIcon={<AddRoundedIcon />}
                onClick={() => {
                  setCustomForm((prev) => ({ ...prev, name: searchQuery.trim() }));
                  setCustomOpen(true);
                }}
              >
                Add &ldquo;{searchQuery.trim() || 'Custom Skill'}&rdquo;
              </Button>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Add Custom Skill Dialog */}
      <Dialog open={customOpen} onClose={() => setCustomOpen(false)} maxWidth="xs" fullWidth>
        <Box component="form" onSubmit={handleCreateCustom}>
          <DialogTitle>Add Custom Skill</DialogTitle>
          <DialogContent>
            <Stack spacing={2} mt={1}>
              <TextField
                label="Skill name"
                required
                fullWidth
                placeholder="e.g., Flutter, Bharatanatyam, Baking Sourdough"
                value={customForm.name}
                onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })}
              />
              <FormControl fullWidth required>
                <InputLabel id="custom-cat-label">Category</InputLabel>
                <Select
                  labelId="custom-cat-label"
                  label="Category"
                  value={customForm.categoryId}
                  onChange={(e) => setCustomForm({ ...customForm, categoryId: e.target.value })}
                >
                  {categories.map((cat) => (
                    <MenuItem key={cat._id} value={cat._id}>
                      {cat.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Short description (optional)"
                fullWidth
                multiline
                rows={2}
                value={customForm.description}
                onChange={(e) => setCustomForm({ ...customForm, description: e.target.value })}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2.5, pt: 1 }}>
            <Button onClick={() => setCustomOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={creating}>
              {creating ? 'Adding...' : 'Add Skill'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Container>
  );
}

export default ManageSkillsPage;
