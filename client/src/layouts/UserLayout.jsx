import { useEffect, useState } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import ExploreRoundedIcon from '@mui/icons-material/ExploreRounded';
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import VideoCallRoundedIcon from '@mui/icons-material/VideoCallRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import CurrencyRupeeRoundedIcon from '@mui/icons-material/CurrencyRupeeRounded';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { fetchUnreadNotificationCount } from '../services/notification.service';
import { resolveAssetUrl } from '../utils/media';

const userNavItems = [
  { label: 'Dashboard', to: '/dashboard', icon: <DashboardRoundedIcon fontSize="small" /> },
  { label: 'Discover', to: '/discover', icon: <ExploreRoundedIcon fontSize="small" /> },
  { label: 'Exchanges', to: '/exchanges', icon: <SwapHorizRoundedIcon fontSize="small" /> },
  { label: 'Chat', to: '/chat', icon: <ChatBubbleOutlineRoundedIcon fontSize="small" /> },
  { label: 'Sessions', to: '/sessions', icon: <VideoCallRoundedIcon fontSize="small" /> },
  { label: 'Services', to: '/services', icon: <CurrencyRupeeRoundedIcon fontSize="small" /> },
  { label: 'Rewards', to: '/rewards', icon: <EmojiEventsRoundedIcon fontSize="small" /> },
  { label: 'Profile', to: '/profile', icon: <PersonRoundedIcon fontSize="small" /> },
];

function UserLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const { socket } = useSocket();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchUnreadNotificationCount()
      .then((res) => setUnreadCount(res.data.unreadCount || 0))
      .catch(() => {});
  }, [location.pathname]);

  useEffect(() => {
    if (!socket) return;
    const onNew = () => setUnreadCount((c) => c + 1);
    socket.on('notification:new', onNew);
    return () => {
      socket.off('notification:new', onNew);
    };
  }, [socket]);

  const items = isAdmin
    ? [
        ...userNavItems,
        {
          label: 'Admin',
          to: '/admin/dashboard',
          icon: <AdminPanelSettingsRoundedIcon fontSize="small" />,
        },
      ]
    : userNavItems;

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 249, 255, 0.75) 100%)',
          backdropFilter: 'blur(18px) saturate(150%)',
          WebkitBackdropFilter: 'blur(18px) saturate(150%)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.9)',
          boxShadow: '0 8px 24px rgba(26, 26, 46, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
          color: 'text.primary',
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between', py: 0.75 }}>
            <Box component={RouterLink} to="/dashboard" sx={{ display: 'inline-flex' }}>
              <BrandLogo size="sm" />
            </Box>

            <Stack
              direction="row"
              spacing={0.5}
              alignItems="center"
              sx={{ display: { xs: 'none', md: 'flex' } }}
            >
              {items.map((item) => {
                const isActive = location.pathname === item.to;
                return (
                  <Button
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    startIcon={item.icon}
                    color={isActive ? 'primary' : 'inherit'}
                    variant={isActive ? 'tonal' : 'text'}
                    sx={{
                      fontWeight: isActive ? 700 : 500,
                      bgcolor: isActive ? 'rgba(91,75,255,0.09)' : 'transparent',
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}
              <Divider orientation="vertical" flexItem sx={{ mx: 0.75, my: 1 }} />
              <IconButton
                component={RouterLink}
                to="/notifications"
                aria-label="Notifications"
                color={location.pathname === '/notifications' ? 'primary' : 'inherit'}
              >
                <Badge badgeContent={unreadCount} color="secondary" max={99}>
                  <NotificationsRoundedIcon />
                </Badge>
              </IconButton>
              <Avatar
                component={RouterLink}
                to="/profile"
                src={resolveAssetUrl(user?.profilePicture?.url)}
                alt={user?.fullName}
                sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: '0.9rem' }}
              >
                {user?.fullName?.charAt(0)?.toUpperCase()}
              </Avatar>
              <Button
                onClick={handleLogout}
                color="inherit"
                startIcon={<LogoutRoundedIcon fontSize="small" />}
              >
                Log out
              </Button>
            </Stack>

            <IconButton
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              sx={{ display: { xs: 'inline-flex', md: 'none' } }}
            >
              <MenuRoundedIcon />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>

      <Drawer anchor="right" open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <Box sx={{ width: 270, p: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
            <BrandLogo size="sm" />
            <IconButton onClick={() => setMobileOpen(false)} aria-label="Close menu">
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
          <Divider sx={{ mb: 1.5 }} />
          <List>
            {items.map((item) => (
              <ListItemButton
                key={item.to}
                component={RouterLink}
                to={item.to}
                selected={location.pathname === item.to}
                onClick={() => setMobileOpen(false)}
                sx={{ borderRadius: 2, mb: 0.5 }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
          <Divider sx={{ my: 1.5 }} />
          <Button
            fullWidth
            variant="outlined"
            color="inherit"
            startIcon={<LogoutRoundedIcon />}
            onClick={handleLogout}
          >
            Log out
          </Button>
        </Box>
      </Drawer>

      <Box component="main" sx={{ flex: 1 }}>
        <Outlet />
      </Box>

      <Box component="footer" sx={{ py: 3, textAlign: 'center', color: 'text.secondary' }}>
        <Typography variant="caption">© {new Date().getFullYear()} Skill Bridge</Typography>
      </Box>
    </Box>
  );
}

export default UserLayout;
