import { Box, Card, CardContent, Chip, Container, Grid2 as Grid, Typography } from '@mui/material';
import { getPalette, pastelCardSx } from '../utils/cardTemplates';

const steps = [
  {
    number: '01',
    title: 'Create your profile',
    description:
      'Choose whether you want to teach, learn, or both. List the skills you can share and the ones you want to pick up.',
  },
  {
    number: '02',
    title: 'Discover & connect',
    description:
      'Find mutual skill matches automatically or search manually by skill name, category, location, or online availability.',
  },
  {
    number: '03',
    title: 'Exchange & chat',
    description:
      'Send mutual or one-way exchange requests. Once accepted, unlock real-time chat with images and voice messages.',
  },
  {
    number: '04',
    title: 'Schedule & grow',
    description:
      'Plan online learning sessions with meeting links, leave ratings and reviews, and earn points and badges by teaching.',
  },
];

function AboutPage() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 6, md: 9 } }}>
      <Box maxWidth={720} mb={6}>
        <Typography variant="overline" color="primary" fontWeight={800} letterSpacing={1.4}>
          ABOUT SKILL BRIDGE
        </Typography>
        <Typography variant="h2" sx={{ fontSize: { xs: '2rem', md: '2.8rem' }, mt: 1, mb: 2 }}>
          Making peer-to-peer learning accessible, social, and rewarding
        </Typography>
        <Typography color="text.secondary" lineHeight={1.7}>
          Skill Bridge brings together learners and teachers from every background. Whether you want
          to swap skills for free or book a dedicated paid learning session in INR, everything is
          organized cleanly in one place.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {steps.map((step, index) => {
          const palette = getPalette(index);
          return (
            <Grid key={step.number} size={{ xs: 12, sm: 6 }}>
              <Card sx={{ height: '100%', ...pastelCardSx(index) }}>
                <CardContent sx={{ p: 3.5 }}>
                  <Chip
                    label={`STEP ${step.number}`}
                    size="small"
                    sx={{
                      background: palette.solidGradient,
                      color: '#FFFFFF',
                      fontWeight: 700,
                      mb: 2,
                    }}
                  />
                  <Typography variant="h5" gutterBottom>
                    {step.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" lineHeight={1.7}>
                    {step.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Container>
  );
}

export default AboutPage;
