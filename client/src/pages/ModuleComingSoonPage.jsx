import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Card, CardContent, Chip, Container, Typography } from '@mui/material';

function ModuleComingSoonPage({ title, phase, description }) {
  return (
    <Container maxWidth="sm" sx={{ py: 10 }}>
      <Card>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <Chip label={phase} color="primary" variant="outlined" sx={{ mb: 2, fontWeight: 700 }} />
          <Typography variant="h4" gutterBottom>
            {title}
          </Typography>
          <Typography color="text.secondary" mb={3.5} lineHeight={1.65}>
            {description}
          </Typography>
          <Box>
            <Button component={RouterLink} to="/" variant="contained">
              Return Home
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
}

export default ModuleComingSoonPage;
