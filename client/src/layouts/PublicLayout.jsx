import { useState } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  Container,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  Toolbar,
  Typography,
  Divider,
} from '@mui/material';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
];

function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, logout } = useAuth();

  const dashboardPath = isAdmin ? '/admin/dashboard' : '/dashboard';

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.88) 0%, rgba(248, 249, 255, 0.72) 100%)',
          backdropFilter: 'blur(18px) saturate(150%)',
          WebkitBackdropFilter: 'blur(18px) saturate(150%)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.9)',
          boxShadow: '0 8px 24px rgba(26, 26, 46, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
          color: 'text.primary',
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between', py: 0.75 }}>
            <Box component={RouterLink} to="/" sx={{ display: 'inline-flex' }}>
              <BrandLogo size="sm" />
            </Box>

            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{ display: { xs: 'none', md: 'flex' } }}
            >
              {navLinks.map((item) => {
                const isActive = location.pathname === item.to;
                return (
                  <Button
                    key={item.to}
                    component={RouterLink}
                    to={item.to}
                    color={isActive ? 'primary' : 'inherit'}
                    sx={{ fontWeight: isActive ? 700 : 500 }}
                  >
                    {item.label}
                  </Button>
                );
              })}

              {isAuthenticated ? (
                <>
                  <Button
                    component={RouterLink}
                    to={dashboardPath}
                    variant="contained"
                    color="primary"
                    sx={{ ml: 1 }}
                  >
                    Dashboard
                  </Button>
                  <Button variant="outlined" color="inherit" onClick={handleLogout}>
                    Log out
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    component={RouterLink}
                    to="/login"
                    variant="outlined"
                    color="primary"
                    sx={{ ml: 1 }}
                  >
                    Log in
                  </Button>
                  <Button component={RouterLink} to="/register" variant="contained" color="primary">
                    Get Started
                  </Button>
                </>
              )}
            </Stack>

            <IconButton
              aria-label="Open menu"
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
            {navLinks.map((item) => (
              <ListItemButton
                key={item.to}
                component={RouterLink}
                to={item.to}
                selected={location.pathname === item.to}
                onClick={() => setMobileOpen(false)}
                sx={{ borderRadius: 2, mb: 0.5 }}
              >
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
          <Stack spacing={1.5} mt={2}>
            {isAuthenticated ? (
              <>
                <Button
                  component={RouterLink}
                  to={dashboardPath}
                  variant="contained"
                  fullWidth
                  onClick={() => setMobileOpen(false)}
                >
                  Dashboard
                </Button>
                <Button variant="outlined" fullWidth onClick={handleLogout}>
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button
                  component={RouterLink}
                  to="/login"
                  variant="outlined"
                  fullWidth
                  onClick={() => setMobileOpen(false)}
                >
                  Log in
                </Button>
                <Button
                  component={RouterLink}
                  to="/register"
                  variant="contained"
                  fullWidth
                  onClick={() => setMobileOpen(false)}
                >
                  Get Started
                </Button>
              </>
            )}
          </Stack>
        </Box>
      </Drawer>

      <Box component="main" sx={{ flex: 1 }}>
        <Outlet />
      </Box>

      <Box
        component="footer"
        sx={{
          bgcolor: '#FFFFFF',
          borderTop: '1px solid',
          borderColor: 'divider',
          py: 4,
          mt: 6,
        }}
      >
        <Container maxWidth="lg">
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            spacing={2}
          >
            <Box>
              <BrandLogo size="sm" />
              <Typography variant="body2" color="text.secondary" mt={0.75}>
                Connecting people who love to teach with people eager to learn.
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              © {new Date().getFullYear()} Skill Bridge. All rights reserved.
            </Typography>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}

export default PublicLayout;
