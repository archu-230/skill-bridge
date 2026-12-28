import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Container, Typography } from '@mui/material';

function NotFoundPage() {
  return (
    <Container maxWidth="sm" sx={{ py: 12, textAlign: 'center' }}>
      <Typography variant="h1" className="sb-gradient-text" sx={{ fontSize: '5rem', mb: 1 }}>
        404
      </Typography>
      <Typography variant="h4" gutterBottom>
        Page not found
      </Typography>
      <Typography color="text.secondary" mb={4}>
        The page you are looking for doesn&apos;t exist or will be added in an upcoming module.
      </Typography>
      <Box>
        <Button component={RouterLink} to="/" variant="contained" size="large">
          Back to Home
        </Button>
      </Box>
    </Container>
  );
}

export default NotFoundPage;
