import { Box, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import BrandLogo from '../common/BrandLogo';

function AuthCardLayout({ title, subtitle, badge, children, footer }) {
  return (
    <Box
      className="sb-hero-bg"
      sx={{
        minHeight: 'calc(100vh - 140px)',
        display: 'flex',
        alignItems: 'center',
        py: { xs: 5, md: 8 },
      }}
    >
      <Container maxWidth="sm">
        <Card
          sx={{
            borderRadius: 4,
            boxShadow: '0 24px 60px rgba(26, 26, 46, 0.08)',
            border: '1px solid rgba(230, 233, 244, 0.9)',
          }}
        >
          <CardContent sx={{ p: { xs: 3, sm: 4.5 } }}>
            <Stack spacing={1} alignItems="center" textAlign="center" mb={3}>
              <BrandLogo size="sm" />
              {badge ? (
                <Typography
                  variant="caption"
                  sx={{
                    px: 1.5,
                    py: 0.4,
                    borderRadius: 99,
                    bgcolor: 'primary.main',
                    color: '#fff',
                    fontWeight: 700,
                    letterSpacing: 0.6,
                    mt: 1,
                  }}
                >
                  {badge}
                </Typography>
              ) : null}
              <Typography variant="h4" sx={{ mt: 1 }}>
                {title}
              </Typography>
              {subtitle ? (
                <Typography variant="body2" color="text.secondary">
                  {subtitle}
                </Typography>
              ) : null}
            </Stack>

            {children}

            {footer ? (
              <Box mt={3} textAlign="center">
                {footer}
              </Box>
            ) : null}
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}

export default AuthCardLayout;
