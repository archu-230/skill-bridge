import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  FormControl,
  Grid2 as Grid,
  InputAdornment,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import FilterAltOffRoundedIcon from '@mui/icons-material/FilterAltOffRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import LoadingScreen from '../../components/common/LoadingScreen';
import UserDiscoveryCard from '../../components/discovery/UserDiscoveryCard';
import SendExchangeDialog from '../../components/exchanges/SendExchangeDialog';
import { fetchCategories } from '../../services/skill.service';
import { fetchMatches, searchUsers } from '../../services/discovery.service';

function DiscoveryPage({ initialTab = 0 }) {
  const [tab, setTab] = useState(initialTab);
  const [categories, setCategories] = useState([]);
  const [exchangeTarget, setExchangeTarget] = useState(null);
  const [exchangeDefaultType, setExchangeDefaultType] = useState('mutual');
  const [notice, setNotice] = useState('');

  // Automatic matches state
  const [matchesState, setMatchesState] = useState({
    loading: true,
    error: '',
    mutualMatches: [],
    oneWayMatches: [],
    needsSkills: false,
  });

  // Manual search state
  const [filters, setFilters] = useState({
    skill: '',
    category: '',
    location: '',
    online: 'all',
    role: 'all',
  });
  const [searchState, setSearchState] = useState({
    loading: false,
    error: '',
    users: [],
    pagination: { total: 0, page: 1, pages: 0 },
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    fetchCategories()
      .then((res) => setCategories(res.data.categories))
      .catch(() => {});
  }, []);

  const loadMatches = useCallback(async () => {
    setMatchesState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await fetchMatches();
      setMatchesState({
        loading: false,
        error: '',
        mutualMatches: res.data.mutualMatches || [],
        oneWayMatches: res.data.oneWayMatches || [],
        needsSkills: Boolean(res.data.needsSkills),
      });
    } catch (err) {
      setMatchesState((prev) => ({
        ...prev,
        loading: false,
        error: err.friendlyMessage || 'Could not load matches.',
      }));
    }
  }, []);

  const runSearch = useCallback(
    async (page = 1, activeFilters = filters) => {
      setSearchState((prev) => ({ ...prev, loading: true, error: '' }));
      try {
        const res = await searchUsers({ ...activeFilters, page, limit: 12 });
        setSearchState({
          loading: false,
          error: '',
          users: res.data.users || [],
          pagination: res.data.pagination || { total: 0, page: 1, pages: 0 },
        });
      } catch (err) {
        setSearchState((prev) => ({
          ...prev,
          loading: false,
          error: err.friendlyMessage || 'Search failed.',
        }));
      }
    },
    [filters]
  );

  useEffect(() => {
    loadMatches();
    runSearch(1, filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    runSearch(1, filters);
  };

  const handleClearFilters = () => {
    const reset = { skill: '', category: '', location: '', online: 'all', role: 'all' };
    setFilters(reset);
    runSearch(1, reset);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Box mb={3}>
        <Typography variant="h4">Discover People &amp; Skills</Typography>
        <Typography variant="body2" color="text.secondary">
          Explore automatic mutual skill matches or search manually by skill, category, location,
          and online availability.
        </Typography>
      </Box>

      {notice ? (
        <Alert severity="success" sx={{ mb: 2.5 }} onClose={() => setNotice('')}>
          {notice}
        </Alert>
      ) : null}

      <Tabs
        value={tab}
        onChange={(_, val) => setTab(val)}
        sx={{ mb: 3, bgcolor: '#FFFFFF', borderRadius: 3, p: 0.5, border: '1px solid', borderColor: 'divider' }}
      >
        <Tab
          icon={<AutoAwesomeRoundedIcon fontSize="small" />}
          iconPosition="start"
          label="Automatic Matches"
        />
        <Tab
          icon={<SearchRoundedIcon fontSize="small" />}
          iconPosition="start"
          label="Manual Search"
        />
      </Tabs>

      {tab === 0 ? (
        matchesState.loading ? (
          <LoadingScreen message="Finding your skill matches..." />
        ) : matchesState.error ? (
          <Alert severity="error">{matchesState.error}</Alert>
        ) : matchesState.needsSkills ? (
          <Card>
            <CardContent sx={{ p: 5, textAlign: 'center' }}>
              <AutoAwesomeRoundedIcon color="primary" sx={{ fontSize: 48, mb: 1 }} />
              <Typography variant="h6" gutterBottom>
                Add your skills to unlock matching
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={3}>
                Once you pick skills you can teach and want to learn, we&apos;ll recommend mutual
                skill partners automatically.
              </Typography>
              <Button component={RouterLink} to="/skills" variant="contained">
                Manage My Skills
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Stack spacing={4}>
            {/* Mutual Matches */}
            <Box>
              <Typography variant="h5" gutterBottom>
                Mutual Skill Matches ({matchesState.mutualMatches.length})
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>
                People who can teach what you want to learn and want to learn what you teach.
              </Typography>
              {matchesState.mutualMatches.length > 0 ? (
                <Grid container spacing={3}>
                  {matchesState.mutualMatches.map((item) => (
                    <Grid key={item.user._id} size={{ xs: 12, sm: 6, md: 4 }}>
                      <UserDiscoveryCard
                        user={item.user}
                        matchType="mutual"
                        theyCanTeachYou={item.theyCanTeachYou}
                        youCanTeachThem={item.youCanTeachThem}
                        actionButton={
                          <Button
                            variant="contained"
                            size="small"
                            fullWidth
                            startIcon={<SendRoundedIcon fontSize="small" />}
                            onClick={() => {
                              setExchangeDefaultType('mutual');
                              setExchangeTarget(item.user);
                            }}
                          >
                            Request
                          </Button>
                        }
                      />
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Alert severity="info">
                  No mutual matches yet. Add more teaching or learning skills, or browse Manual
                  Search to find someone teaching what you want to learn.
                </Alert>
              )}
            </Box>

            {/* One-Way Recommendations */}
            {matchesState.oneWayMatches.length > 0 ? (
              <Box>
                <Typography variant="h5" gutterBottom>
                  People Who Teach What You Want ({matchesState.oneWayMatches.length})
                </Typography>
                <Grid container spacing={3}>
                  {matchesState.oneWayMatches.map((item) => (
                    <Grid key={item.user._id} size={{ xs: 12, sm: 6, md: 4 }}>
                      <UserDiscoveryCard
                        user={item.user}
                        matchType="one-way"
                        theyCanTeachYou={item.theyCanTeachYou}
                        actionButton={
                          <Button
                            variant="contained"
                            size="small"
                            fullWidth
                            startIcon={<SendRoundedIcon fontSize="small" />}
                            onClick={() => {
                              setExchangeDefaultType('one-way');
                              setExchangeTarget(item.user);
                            }}
                          >
                            Request
                          </Button>
                        }
                      />
                    </Grid>
                  ))}
                </Grid>
              </Box>
            ) : null}
          </Stack>
        )
      ) : (
        <Box>
          {/* Manual Search Filters */}
          <Card sx={{ mb: 3 }}>
            <CardContent sx={{ p: 3 }}>
              <Box component="form" onSubmit={handleSearchSubmit}>
                <Grid container spacing={2} alignItems="center">
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <TextField
                      label="Skill name"
                      fullWidth
                      size="small"
                      placeholder="e.g., JavaScript, Guitar"
                      value={filters.skill}
                      onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchRoundedIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
                    <FormControl fullWidth size="small">
                      <InputLabel id="search-cat-label">Category</InputLabel>
                      <Select
                        labelId="search-cat-label"
                        label="Category"
                        value={filters.category}
                        onChange={(e) => setFilters({ ...filters, category: e.target.value })}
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
                  <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
                    <TextField
                      label="Location"
                      fullWidth
                      size="small"
                      placeholder="e.g., Chennai"
                      value={filters.location}
                      onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LocationOnRoundedIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3, md: 2 }}>
                    <FormControl fullWidth size="small">
                      <InputLabel id="search-online-label">Online</InputLabel>
                      <Select
                        labelId="search-online-label"
                        label="Online"
                        value={filters.online}
                        onChange={(e) => setFilters({ ...filters, online: e.target.value })}
                      >
                        <MenuItem value="all">Any</MenuItem>
                        <MenuItem value="true">Available</MenuItem>
                        <MenuItem value="false">Unavailable</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3, md: 2 }}>
                    <FormControl fullWidth size="small">
                      <InputLabel id="search-role-label">Role</InputLabel>
                      <Select
                        labelId="search-role-label"
                        label="Role"
                        value={filters.role}
                        onChange={(e) => setFilters({ ...filters, role: e.target.value })}
                      >
                        <MenuItem value="all">All</MenuItem>
                        <MenuItem value="teach">Teachers</MenuItem>
                        <MenuItem value="learn">Learners</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <Stack direction="row" spacing={1.5}>
                      <Button type="submit" variant="contained" startIcon={<SearchRoundedIcon />}>
                        Apply Filters
                      </Button>
                      <Button
                        variant="outlined"
                        startIcon={<FilterAltOffRoundedIcon />}
                        onClick={handleClearFilters}
                      >
                        Clear
                      </Button>
                    </Stack>
                  </Grid>
                </Grid>
              </Box>
            </CardContent>
          </Card>

          {searchState.loading ? (
            <LoadingScreen message="Searching community..." />
          ) : searchState.error ? (
            <Alert severity="error">{searchState.error}</Alert>
          ) : searchState.users.length > 0 ? (
            <>
              <Typography variant="body2" color="text.secondary" mb={2}>
                Showing {searchState.users.length} of {searchState.pagination.total} people
              </Typography>
              <Grid container spacing={3}>
                {searchState.users.map((u) => (
                  <Grid key={u._id} size={{ xs: 12, sm: 6, md: 4 }}>
                    <UserDiscoveryCard
                      user={u}
                      actionButton={
                        <Button
                          variant="contained"
                          size="small"
                          fullWidth
                          startIcon={<SendRoundedIcon fontSize="small" />}
                          onClick={() => {
                            setExchangeDefaultType('one-way');
                            setExchangeTarget(u);
                          }}
                        >
                          Request
                        </Button>
                      }
                    />
                  </Grid>
                ))}
              </Grid>
              {searchState.pagination.pages > 1 ? (
                <Stack alignItems="center" mt={4}>
                  <Pagination
                    count={searchState.pagination.pages}
                    page={searchState.pagination.page}
                    onChange={(_, page) => runSearch(page, filters)}
                    color="primary"
                  />
                </Stack>
              ) : null}
            </>
          ) : (
            <Card>
              <CardContent sx={{ p: 5, textAlign: 'center' }}>
                <Typography variant="h6" gutterBottom>
                  No matching people found
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Try widening your skill, category, or location filters.
                </Typography>
              </CardContent>
            </Card>
          )}
        </Box>
      )}

      <SendExchangeDialog
        open={Boolean(exchangeTarget)}
        onClose={() => setExchangeTarget(null)}
        targetUser={exchangeTarget}
        defaultType={exchangeDefaultType}
        onSent={() => setNotice(`Exchange request sent to ${exchangeTarget?.fullName || 'user'}!`)}
      />
    </Container>
  );
}

export default DiscoveryPage;
