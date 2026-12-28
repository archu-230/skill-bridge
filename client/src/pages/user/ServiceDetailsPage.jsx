import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid2 as Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import LoadingScreen from '../../components/common/LoadingScreen';
import { useAuth } from '../../context/AuthContext';
import { createBooking, fetchPaidServiceById } from '../../services/paidService.service';
import { resolveAssetUrl } from '../../utils/media';

function ServiceDetailsPage() {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [service, setService] = useState(null);
  const [error, setError] = useState('');

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchPaidServiceById(serviceId)
      .then((res) => setService(res.data.service))
      .catch((err) => setError(err.friendlyMessage || 'Could not load service details.'))
      .finally(() => setLoading(false));
  }, [serviceId]);

  const handleBook = async (e) => {
    e.preventDefault();
    setError('');
    if (!date || !time) {
      setError('Please select a preferred date and time.');
      return;
    }

    setSubmitting(true);
    try {
      await createBooking({
        serviceId: service._id,
        preferredDateTime: new Date(`${date}T${time}:00`).toISOString(),
        notes: notes.trim(),
      });
      navigate('/bookings', {
        state: { notice: 'Booking request submitted! Pay securely once the teacher accepts.' },
      });
    } catch (err) {
      setError(err.friendlyMessage || 'Could not submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingScreen message="Loading service details..." />;
  if (!service) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Alert severity="error">{error || 'Service not found.'}</Alert>
      </Container>
    );
  }

  const isOwner = service.teacher?._id === user?._id;

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Button
        component={RouterLink}
        to="/services"
        startIcon={<ArrowBackRoundedIcon />}
        sx={{ mb: 2 }}
      >
        Back to Paid Services
      </Button>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card>
            <CardContent sx={{ p: 4 }}>
              <Stack direction="row" spacing={1} mb={2} flexWrap="wrap">
                <Chip
                  label={service.category?.name || 'Service'}
                  sx={{
                    bgcolor: `${service.category?.color || '#5B4BFF'}18`,
                    color: service.category?.color || '#5B4BFF',
                  }}
                />
                {service.skill?.name ? (
                  <Chip label={service.skill.name} variant="outlined" />
                ) : null}
                <Chip
                  icon={<AccessTimeRoundedIcon />}
                  label={`${service.durationMinutes} min`}
                  variant="outlined"
                />
              </Stack>

              <Typography variant="h4" gutterBottom>
                {service.title}
              </Typography>
              <Typography variant="h5" color="success.main" fontWeight={700} mb={2.5}>
                ₹{service.priceInr} INR
              </Typography>
              <Typography color="text.secondary" lineHeight={1.8} sx={{ whiteSpace: 'pre-wrap' }}>
                {service.description}
              </Typography>

              <Stack
                component={RouterLink}
                to={`/users/${service.teacher?._id}`}
                direction="row"
                spacing={2}
                alignItems="center"
                sx={{ mt: 4, p: 2, borderRadius: 3, bgcolor: '#F6F7FC' }}
              >
                <Avatar
                  src={resolveAssetUrl(service.teacher?.profilePicture?.url)}
                  alt={service.teacher?.fullName}
                  sx={{ width: 52, height: 52, bgcolor: 'primary.main' }}
                >
                  {service.teacher?.fullName?.charAt(0)?.toUpperCase()}
                </Avatar>
                <Box>
                  <Typography fontWeight={700}>{service.teacher?.fullName}</Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <StarRoundedIcon color="warning" fontSize="small" />
                    <Typography variant="caption" color="text.secondary">
                      {service.teacher?.totalReviews > 0
                        ? `${service.teacher.averageRating.toFixed(1)} (${service.teacher.totalReviews} reviews)`
                        : 'New teacher'}
                    </Typography>
                  </Stack>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Card>
            <CardContent sx={{ p: 3.5 }}>
              <Typography variant="h6" gutterBottom>
                Request a Booking
              </Typography>
              {isOwner ? (
                <Alert severity="info">
                  This is your own service listing. Manage incoming bookings in My Bookings.
                </Alert>
              ) : (
                <Box component="form" onSubmit={handleBook}>
                  <Stack spacing={2} mt={1}>
                    {error ? <Alert severity="error">{error}</Alert> : null}
                    <TextField
                      label="Preferred Date"
                      type="date"
                      required
                      fullWidth
                      InputLabelProps={{ shrink: true }}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                    <TextField
                      label="Preferred Time"
                      type="time"
                      required
                      fullWidth
                      InputLabelProps={{ shrink: true }}
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                    />
                    <TextField
                      label="Notes for teacher (optional)"
                      multiline
                      rows={3}
                      fullWidth
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                    <Typography variant="caption" color="text.secondary">
                      No payment is charged until the teacher accepts your booking request. Checkout
                      is processed securely in INR via Razorpay.
                    </Typography>
                    <Button type="submit" variant="contained" size="large" disabled={submitting}>
                      {submitting ? 'Submitting...' : `Request Booking (₹${service.priceInr})`}
                    </Button>
                  </Stack>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
}

export default ServiceDetailsPage;
