import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Stack,
  Typography,
} from '@mui/material';
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';
import LoadingScreen from '../../components/common/LoadingScreen';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notification.service';

const TYPE_COLOR = {
  exchange_request: 'primary',
  exchange_accepted: 'success',
  exchange_rejected: 'error',
  new_message: 'info',
  upcoming_session: 'warning',
  new_review: 'secondary',
  points_earned: 'success',
  badge_earned: 'warning',
  account_activity: 'default',
};

function NotificationsPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchNotifications({ limit: 100 });
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkRead = async (notif) => {
    if (!notif.isRead) {
      await markNotificationRead(notif._id).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead().catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  if (loading) return <LoadingScreen message="Loading notifications..." />;

  return (
    <Container maxWidth="md" sx={{ py: 5 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4">Notifications</Typography>
          <Typography variant="body2" color="text.secondary">
            {unreadCount > 0 ? `${unreadCount} unread updates` : 'You are all caught up!'}
          </Typography>
        </Box>
        {unreadCount > 0 ? (
          <Button
            variant="outlined"
            startIcon={<DoneAllRoundedIcon />}
            onClick={handleMarkAll}
          >
            Mark All as Read
          </Button>
        ) : null}
      </Stack>

      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      {notifications.length === 0 ? (
        <Card sx={{ p: 6, textAlign: 'center' }}>
          <NotificationsNoneRoundedIcon color="action" sx={{ fontSize: 52, mb: 1 }} />
          <Typography variant="h6" gutterBottom>
            No notifications yet
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Exchange requests, messages, upcoming sessions, reviews, and teaching rewards will
            appear here.
          </Typography>
        </Card>
      ) : (
        <Stack spacing={1.5}>
          {notifications.map((notif) => (
            <Card
              key={notif._id}
              onClick={() => handleMarkRead(notif)}
              sx={{
                cursor: 'pointer',
                bgcolor: notif.isRead ? '#FFFFFF' : '#F4F3FF',
                borderColor: notif.isRead ? 'divider' : 'primary.light',
                transition: 'transform 0.15s ease',
                '&:hover': { transform: 'translateY(-1px)' },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                      {!notif.isRead ? (
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            bgcolor: 'primary.main',
                          }}
                        />
                      ) : null}
                      <Typography fontWeight={700}>{notif.title}</Typography>
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {notif.message}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block" mt={0.75}>
                      {new Date(notif.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </Typography>
                  </Box>
                  <Chip
                    label={notif.type.replace(/_/g, ' ')}
                    color={TYPE_COLOR[notif.type] || 'default'}
                    size="small"
                    variant={notif.isRead ? 'outlined' : 'filled'}
                    sx={{ textTransform: 'capitalize' }}
                  />
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Container>
  );
}

export default NotificationsPage;
