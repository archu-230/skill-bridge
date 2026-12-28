import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid2 as Grid,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import LoadingScreen from '../../components/common/LoadingScreen';
import { useAuth } from '../../context/AuthContext';
import {
  createAdminCategory,
  fetchAdminCategories,
  fetchAdminCommerce,
  fetchAdminExchanges,
  fetchAdminReports,
  fetchAdminSkills,
  fetchAdminStats,
  fetchAdminUsers,
  overrideAdminExchange,
  toggleAdminCategory,
  toggleAdminService,
  toggleAdminSkill,
  updateAdminPayout,
  updateAdminReport,
  updateAdminUserStatus,
} from '../../services/admin.service';
import { gradientStatCardSx } from '../../utils/cardTemplates';

const PIE_COLORS = ['#FF9F1C', '#00B894', '#FF5C8A'];

function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [statsData, setStatsData] = useState(null);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [skills, setSkills] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [reports, setReports] = useState([]);
  const [commerce, setCommerce] = useState({ services: [], bookings: [], payments: [], payouts: [] });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, uRes, cRes, skRes, exRes, repRes, comRes] = await Promise.all([
        fetchAdminStats(),
        fetchAdminUsers({ search: userSearch }),
        fetchAdminCategories(),
        fetchAdminSkills(),
        fetchAdminExchanges(),
        fetchAdminReports(),
        fetchAdminCommerce(),
      ]);
      setStatsData(sRes.data);
      setUsers(uRes.data.users || []);
      setCategories(cRes.data.categories || []);
      setSkills(skRes.data.skills || []);
      setExchanges(exRes.data.exchanges || []);
      setReports(repRes.data.reports || []);
      setCommerce(comRes.data);
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not load admin dashboard.' });
    } finally {
      setLoading(false);
    }
  }, [userSearch]);

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runAction = async (fn, successMsg) => {
    setFeedback({ type: '', message: '' });
    try {
      await fn();
      setFeedback({ type: 'success', message: successMsg });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Action failed.' });
    }
  };

  if (loading && !statsData) return <LoadingScreen message="Loading admin control center..." />;

  const stats = statsData?.stats;

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Chip label="ADMIN CONTROL CENTER" color="primary" size="small" sx={{ mb: 1 }} />
          <Typography variant="h4">Admin Dashboard</Typography>
          <Typography variant="body2" color="text.secondary">
            Signed in as {user?.fullName} ({user?.email})
          </Typography>
        </Box>
        <Button variant="outlined" color="inherit" onClick={logout}>
          Log out
        </Button>
      </Stack>

      {feedback.message ? (
        <Alert
          severity={feedback.type || 'info'}
          sx={{ mb: 2.5 }}
          onClose={() => setFeedback({ type: '', message: '' })}
        >
          {feedback.message}
        </Alert>
      ) : null}

      <Tabs
        value={tab}
        onChange={(_, val) => setTab(val)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: 3, bgcolor: '#FFFFFF', borderRadius: 3, p: 0.5, border: '1px solid', borderColor: 'divider' }}
      >
        <Tab label="Overview & Charts" />
        <Tab label={`Users (${users.length})`} />
        <Tab label="Skills & Categories" />
        <Tab label={`Exchanges (${exchanges.length})`} />
        <Tab label={`Reports (${reports.length})`} />
        <Tab label="Services, Bookings & Payments" />
      </Tabs>

      {/* TAB 0: Overview & Recharts */}
      {tab === 0 && stats ? (
        <Box>
          <Grid container spacing={2.5} mb={3}>
            {[
              { label: 'Total Users', value: stats.users.total },
              { label: 'Active Users', value: stats.users.active },
              { label: 'Suspended Users', value: stats.users.suspended },
              { label: 'Total Skills', value: stats.skills },
              { label: 'Exchange Requests', value: stats.exchanges.total },
              { label: 'Open Reports', value: stats.openReports },
              { label: 'Paid Services', value: stats.paidServices },
              { label: 'Revenue (INR)', value: `₹${stats.payments.totalRevenueInr}` },
            ].map((kpi, index) => (
              <Grid key={kpi.label} size={{ xs: 6, sm: 4, md: 3 }}>
                <Card sx={{ height: '100%', ...gradientStatCardSx(index) }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 700, letterSpacing: 0.4 }}>
                      {kpi.label}
                    </Typography>
                    <Typography variant="h4" sx={{ mt: 0.75, fontWeight: 700 }}>
                      {kpi.value}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Card>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Platform Activity Overview
                  </Typography>
                  <Box sx={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer>
                      <BarChart data={statsData.charts.platformOverview}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E6E9F4" />
                        <XAxis dataKey="name" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#5B4BFF" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <Card>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Exchange Request Status
                  </Typography>
                  <Box sx={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={statsData.charts.exchangeStatus}
                          dataKey="count"
                          nameKey="name"
                          outerRadius={95}
                          label
                        >
                          {statsData.charts.exchangeStatus.map((_, i) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Box>
      ) : null}

      {/* TAB 1: Users */}
      {tab === 1 ? (
        <Box>
          <Stack direction="row" spacing={1.5} mb={2}>
            <TextField
              size="small"
              placeholder="Search users by name, email, location..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              sx={{ width: { xs: '100%', sm: 340 } }}
            />
            <Button variant="contained" onClick={loadAll}>
              Search
            </Button>
          </Stack>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Points</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u._id}>
                    <TableCell>{u.fullName}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>{u.role}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={u.status}
                        color={u.status === 'active' ? 'success' : u.status === 'suspended' ? 'warning' : 'error'}
                      />
                    </TableCell>
                    <TableCell>{u.pointsBalance || 0}</TableCell>
                    <TableCell align="right">
                      {u._id !== user?._id ? (
                        <Stack direction="row" spacing={0.75} justifyContent="flex-end">
                          {u.status !== 'active' ? (
                            <Button
                              size="small"
                              color="success"
                              onClick={() =>
                                runAction(
                                  () => updateAdminUserStatus(u._id, { status: 'active' }),
                                  `${u.fullName} reactivated.`
                                )
                              }
                            >
                              Activate
                            </Button>
                          ) : (
                            <Button
                              size="small"
                              color="warning"
                              onClick={() =>
                                runAction(
                                  () =>
                                    updateAdminUserStatus(u._id, {
                                      status: 'suspended',
                                      reason: 'Suspended by administrator',
                                    }),
                                  `${u.fullName} suspended.`
                                )
                              }
                            >
                              Suspend
                            </Button>
                          )}
                          {u.status !== 'deactivated' ? (
                            <Button
                              size="small"
                              color="error"
                              onClick={() =>
                                runAction(
                                  () =>
                                    updateAdminUserStatus(u._id, {
                                      status: 'deactivated',
                                      reason: 'Deactivated by administrator',
                                    }),
                                  `${u.fullName} deactivated.`
                                )
                              }
                            >
                              Deactivate
                            </Button>
                          ) : null}
                        </Stack>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      ) : null}

      {/* TAB 2: Skills & Categories */}
      {tab === 2 ? (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Categories
                </Typography>
                <Stack direction="row" spacing={1} mb={2}>
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="New category name"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                  />
                  <Button
                    variant="contained"
                    onClick={() => {
                      if (!newCategoryName.trim()) return;
                      runAction(async () => {
                        await createAdminCategory({ name: newCategoryName.trim() });
                        setNewCategoryName('');
                      }, 'Category added.');
                    }}
                  >
                    Add
                  </Button>
                </Stack>
                <Stack spacing={1}>
                  {categories.map((cat) => (
                    <Stack
                      key={cat._id}
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{ p: 1.25, borderRadius: 2, bgcolor: '#F6F7FC' }}
                    >
                      <Typography fontWeight={700}>{cat.name}</Typography>
                      <Button
                        size="small"
                        color={cat.isActive ? 'warning' : 'success'}
                        onClick={() =>
                          runAction(() => toggleAdminCategory(cat._id), 'Category status updated.')
                        }
                      >
                        {cat.isActive ? 'Disable' : 'Enable'}
                      </Button>
                    </Stack>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 7 }}>
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Skills ({skills.length})
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  {skills.map((sk) => (
                    <Chip
                      key={sk._id}
                      label={`${sk.name} (${sk.isActive ? 'On' : 'Off'})`}
                      color={sk.isActive ? 'primary' : 'default'}
                      variant={sk.isActive ? 'outlined' : 'filled'}
                      onClick={() =>
                        runAction(() => toggleAdminSkill(sk._id), `Toggled "${sk.name}".`)
                      }
                    />
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      ) : null}

      {/* TAB 3: Exchanges */}
      {tab === 3 ? (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Sender</TableCell>
                <TableCell>Receiver</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Skills</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Admin Override</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {exchanges.map((ex) => (
                <TableRow key={ex._id}>
                  <TableCell>{ex.sender?.fullName}</TableCell>
                  <TableCell>{ex.receiver?.fullName}</TableCell>
                  <TableCell>{ex.requestType}</TableCell>
                  <TableCell>
                    {ex.offeredSkill?.name ? `${ex.offeredSkill.name} ⇄ ` : ''}
                    {ex.requestedSkill?.name}
                  </TableCell>
                  <TableCell>
                    <Chip size="small" label={ex.status} />
                  </TableCell>
                  <TableCell align="right">
                    {ex.status === 'accepted' ? (
                      <Button
                        size="small"
                        color="error"
                        onClick={() =>
                          runAction(
                            () =>
                              overrideAdminExchange(ex._id, {
                                status: 'rejected',
                                adminNote: 'Resolved exceptionally by admin',
                              }),
                            'Exchange closed by admin.'
                          )
                        }
                      >
                        Close Exceptionally
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : null}

      {/* TAB 4: Reports */}
      {tab === 4 ? (
        <Stack spacing={1.5}>
          {reports.length === 0 ? (
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary">No user reports submitted yet.</Typography>
            </Card>
          ) : (
            reports.map((rep) => (
              <Card key={rep._id}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    spacing={1.5}
                  >
                    <Box>
                      <Typography fontWeight={700}>
                        {rep.reporter?.fullName} reported {rep.reportedUser?.fullName} ({rep.reason})
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {rep.description || 'No additional description.'}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip size="small" label={rep.status} color={rep.status === 'resolved' ? 'success' : 'warning'} />
                      {rep.status !== 'resolved' ? (
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() =>
                            runAction(
                              () => updateAdminReport(rep._id, { status: 'resolved', adminNote: 'Reviewed' }),
                              'Report marked resolved.'
                            )
                          }
                        >
                          Resolve
                        </Button>
                      ) : null}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            ))
          )}
        </Stack>
      ) : null}

      {/* TAB 5: Paid Services, Bookings & Payments */}
      {tab === 5 ? (
        <Stack spacing={3}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Paid Service Listings ({commerce.services.length})
              </Typography>
              <Stack spacing={1}>
                {commerce.services.map((svc) => (
                  <Stack
                    key={svc._id}
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ p: 1.5, borderRadius: 2, bgcolor: '#F6F7FC' }}
                  >
                    <Box>
                      <Typography fontWeight={700}>
                        {svc.title} — ₹{svc.priceInr}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {svc.teacher?.fullName} · {svc.category?.name}
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      color={svc.isActive ? 'warning' : 'success'}
                      onClick={() =>
                        runAction(() => toggleAdminService(svc._id), 'Service status updated.')
                      }
                    >
                      {svc.isActive ? 'Disable' : 'Enable'}
                    </Button>
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>

          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Teacher Payouts ({commerce.payouts.length})
              </Typography>
              <Stack spacing={1}>
                {commerce.payouts.map((po) => (
                  <Stack
                    key={po._id}
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ p: 1.5, borderRadius: 2, bgcolor: '#F6F7FC' }}
                  >
                    <Box>
                      <Typography fontWeight={700}>
                        {po.teacher?.fullName} — ₹{po.netAmountInr} INR
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Gross ₹{po.grossAmountInr} · Fee ₹{po.platformFeeInr} · {po.status}
                      </Typography>
                    </Box>
                    {po.status !== 'transferred' ? (
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        onClick={() =>
                          runAction(
                            () =>
                              updateAdminPayout(po._id, {
                                status: 'transferred',
                                transferReference: `MANUAL-${Date.now()}`,
                              }),
                            'Payout marked transferred.'
                          )
                        }
                      >
                        Mark Transferred
                      </Button>
                    ) : (
                      <Chip label="Transferred" color="success" size="small" />
                    )}
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      ) : null}
    </Container>
  );
}

export default AdminDashboardPage;
