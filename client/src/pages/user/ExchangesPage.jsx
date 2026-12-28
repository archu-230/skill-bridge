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
  Grid2 as Grid,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import { useNavigate } from 'react-router-dom';
import LoadingScreen from '../../components/common/LoadingScreen';
import { useAuth } from '../../context/AuthContext';
import {
  acceptExchangeRequest,
  fetchExchanges,
  rejectExchangeRequest,
} from '../../services/exchange.service';
import { openConversationForExchange } from '../../services/chat.service';
import { resolveAssetUrl } from '../../utils/media';
import { hexAccentCardSx } from '../../utils/cardTemplates';

const STATUS_COLOR = {
  pending: 'warning',
  accepted: 'success',
  rejected: 'error',
};

function ExchangesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState(0); // 0 incoming, 1 outgoing, 2 accepted, 3 history
  const [loading, setLoading] = useState(true);
  const [exchanges, setExchanges] = useState([]);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [acceptTarget, setAcceptTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [acting, setActing] = useState(false);

  const loadExchanges = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchExchanges({ box: 'all', status: 'all', limit: 100 });
      setExchanges(res.data.exchanges || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.friendlyMessage || 'Could not load exchange requests.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExchanges();
  }, [loadExchanges]);

  const myId = user?._id;
  const incomingPending = exchanges.filter(
    (e) => e.receiver?._id === myId && e.status === 'pending'
  );
  const outgoingPending = exchanges.filter(
    (e) => e.sender?._id === myId && e.status === 'pending'
  );
  const acceptedList = exchanges.filter((e) => e.status === 'accepted');
  const historyList = exchanges.filter((e) => e.status !== 'pending');

  const currentList =
    tab === 0
      ? incomingPending
      : tab === 1
      ? outgoingPending
      : tab === 2
      ? acceptedList
      : historyList;

  const confirmAccept = async () => {
    if (!acceptTarget) return;
    setActing(true);
    setFeedback({ type: '', message: '' });
    try {
      await acceptExchangeRequest(acceptTarget._id);
      setFeedback({
        type: 'success',
        message: 'Exchange request accepted! Chat will unlock for this exchange in Phase 6.',
      });
      await loadExchanges();
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not accept request.' });
    } finally {
      setActing(false);
      setAcceptTarget(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    setActing(true);
    setFeedback({ type: '', message: '' });
    try {
      await rejectExchangeRequest(rejectTarget._id, rejectReason.trim());
      setFeedback({ type: 'info', message: 'Exchange request declined.' });
      await loadExchanges();
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not reject request.' });
    } finally {
      setActing(false);
      setRejectTarget(null);
      setRejectReason('');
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
          <Typography variant="h4">Skill Exchange Requests</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage incoming requests, track sent requests, and view your exchange history.
          </Typography>
        </Box>
        <Button component={RouterLink} to="/discover" variant="contained">
          Find People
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

      <Tabs
        value={tab}
        onChange={(_, val) => setTab(val)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          mb: 3,
          bgcolor: '#FFFFFF',
          borderRadius: 3,
          p: 0.5,
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Tab label={`Incoming (${incomingPending.length})`} />
        <Tab label={`Sent (${outgoingPending.length})`} />
        <Tab label={`Accepted (${acceptedList.length})`} />
        <Tab label={`History (${historyList.length})`} />
      </Tabs>

      {loading ? (
        <LoadingScreen message="Loading exchange requests..." />
      ) : currentList.length === 0 ? (
        <Card>
          <CardContent sx={{ p: 5, textAlign: 'center' }}>
            <SwapHorizRoundedIcon color="primary" sx={{ fontSize: 48, mb: 1 }} />
            <Typography variant="h6" gutterBottom>
              No requests in this view
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>
              Discover people who share your interests and start a mutual or one-way skill exchange.
            </Typography>
            <Button component={RouterLink} to="/matches" variant="outlined">
              View Automatic Matches
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2.5}>
          {currentList.map((ex) => {
            const isSender = ex.sender?._id === myId;
            const other = isSender ? ex.receiver : ex.sender;
            const dateLabel = new Date(ex.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <Grid key={ex._id} size={{ xs: 12, md: 6 }}>
                <Card
                  sx={{
                    height: '100%',
                    ...hexAccentCardSx(
                      ex.status === 'accepted'
                        ? '#00B894'
                        : ex.status === 'rejected'
                        ? '#FF5C8A'
                        : '#FF9F1C'
                    ),
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={2}>
                      <Stack direction="row" spacing={1.5} alignItems="center" minWidth={0}>
                        <Avatar
                          src={resolveAssetUrl(other?.profilePicture?.url)}
                          alt={other?.fullName}
                          sx={{ width: 48, height: 48, bgcolor: 'primary.main' }}
                        >
                          {other?.fullName?.charAt(0)?.toUpperCase()}
                        </Avatar>
                        <Box minWidth={0}>
                          <Typography
                            component={RouterLink}
                            to={`/users/${other?._id}`}
                            variant="subtitle1"
                            fontWeight={700}
                            noWrap
                            sx={{ '&:hover': { color: 'primary.main' } }}
                          >
                            {other?.fullName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {isSender ? 'Sent by you' : 'Received from them'} · {dateLabel}
                          </Typography>
                        </Box>
                      </Stack>
                      <Stack direction="row" spacing={0.5}>
                        <Chip
                          label={ex.requestType === 'mutual' ? 'Mutual' : 'One-Way'}
                          size="small"
                          variant="outlined"
                        />
                        <Chip
                          label={ex.status}
                          color={STATUS_COLOR[ex.status] || 'default'}
                          size="small"
                          sx={{ textTransform: 'capitalize' }}
                        />
                      </Stack>
                    </Stack>

                    {/* Skill Exchange Summary */}
                    <Box sx={{ p: 1.75, borderRadius: 2.5, bgcolor: '#F6F7FC', mb: 2 }}>
                      {ex.requestType === 'mutual' ? (
                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                          <Chip
                            label={ex.offeredSkill?.name || 'Skill'}
                            color="primary"
                            size="small"
                          />
                          <SwapHorizRoundedIcon fontSize="small" color="action" />
                          <Chip
                            label={ex.requestedSkill?.name || 'Skill'}
                            color="secondary"
                            size="small"
                          />
                        </Stack>
                      ) : (
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography variant="caption" color="text.secondary">
                            Requested skill:
                          </Typography>
                          <ArrowForwardRoundedIcon fontSize="small" color="action" />
                          <Chip
                            label={ex.requestedSkill?.name || 'Skill'}
                            color="secondary"
                            size="small"
                          />
                        </Stack>
                      )}
                    </Box>

                    {ex.message ? (
                      <Typography variant="body2" color="text.secondary" mb={2}>
                        &ldquo;{ex.message}&rdquo;
                      </Typography>
                    ) : null}

                    {ex.status === 'rejected' && ex.rejectionReason ? (
                      <Typography variant="caption" color="error.main" display="block" mb={1.5}>
                        Note: {ex.rejectionReason}
                      </Typography>
                    ) : null}

                    {ex.status === 'accepted' ? (
                      <Stack spacing={1.5}>
                        <Stack direction="row" spacing={1} alignItems="center" color="success.main">
                          <LockRoundedIcon sx={{ fontSize: 16 }} />
                          <Typography variant="caption" fontWeight={600}>
                            Accepted — cannot be cancelled by users.
                          </Typography>
                        </Stack>
                        <Box>
                          <Button
                            variant="contained"
                            size="small"
                            startIcon={<ChatBubbleOutlineRoundedIcon fontSize="small" />}
                            onClick={async () => {
                              try {
                                const res = await openConversationForExchange(ex._id);
                                navigate(`/chat/${res.data.conversation._id}`);
                              } catch (err) {
                                setFeedback({
                                  type: 'error',
                                  message: err.friendlyMessage || 'Could not open chat.',
                                });
                              }
                            }}
                          >
                            Open Chat
                          </Button>
                        </Box>
                      </Stack>
                    ) : null}

                    {!isSender && ex.status === 'pending' ? (
                      <Stack direction="row" spacing={1.5} mt={2}>
                        <Button
                          variant="contained"
                          color="success"
                          size="small"
                          startIcon={<CheckCircleRoundedIcon />}
                          onClick={() => setAcceptTarget(ex)}
                        >
                          Accept
                        </Button>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          startIcon={<CancelRoundedIcon />}
                          onClick={() => setRejectTarget(ex)}
                        >
                          Reject
                        </Button>
                      </Stack>
                    ) : null}
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Accept confirmation dialog */}
      <Dialog open={Boolean(acceptTarget)} onClose={() => setAcceptTarget(null)}>
        <DialogTitle>Accept Skill Exchange?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" lineHeight={1.6}>
            Once you accept this request with{' '}
            <strong>{acceptTarget?.sender?.fullName}</strong>, users cannot cancel it themselves.
            Real-time chat will unlock for both of you.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAcceptTarget(null)}>Cancel</Button>
          <Button
            color="success"
            variant="contained"
            onClick={confirmAccept}
            disabled={acting}
          >
            {acting ? 'Accepting...' : 'Accept Exchange'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject confirmation dialog */}
      <Dialog open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Reject Request</DialogTitle>
        <DialogContent>
          <Typography variant="body2" mb={2}>
            Decline the exchange request from{' '}
            <strong>{rejectTarget?.sender?.fullName}</strong>? They can send a new request later if
            needed.
          </Typography>
          <TextField
            label="Optional note"
            fullWidth
            multiline
            rows={2}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectTarget(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={confirmReject} disabled={acting}>
            {acting ? 'Rejecting...' : 'Reject Request'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default ExchangesPage;
