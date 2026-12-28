import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid2 as Grid,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import PaymentRoundedIcon from '@mui/icons-material/PaymentRounded';
import LoadingScreen from '../../components/common/LoadingScreen';
import { useAuth } from '../../context/AuthContext';
import {
  createPaymentOrder,
  fetchBookings,
  fetchMyPaymentHistory,
  recordPaymentFailure,
  respondToBooking,
  verifyRazorpayPayment,
} from '../../services/paidService.service';

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const PAYMENT_COLOR = {
  unpaid: 'default',
  pending: 'warning',
  paid: 'success',
  failed: 'error',
};

function BookingsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [tab, setTab] = useState(0); // 0 bookings, 1 payment history, 2 payouts
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [feedback, setFeedback] = useState({
    type: location.state?.notice ? 'success' : '',
    message: location.state?.notice || '',
  });
  const [busyId, setBusyId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, pRes] = await Promise.all([fetchBookings(), fetchMyPaymentHistory()]);
      setBookings(bRes.data.bookings || []);
      setPayments(pRes.data.payments || []);
      setPayouts(pRes.data.payouts || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not load bookings.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRespond = async (bookingId, bookingStatus) => {
    setBusyId(bookingId);
    setFeedback({ type: '', message: '' });
    try {
      await respondToBooking(bookingId, { bookingStatus });
      setFeedback({ type: 'success', message: `Booking ${bookingStatus}.` });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || 'Could not update booking.' });
    } finally {
      setBusyId('');
    }
  };

  const handlePayNow = async (booking) => {
    setBusyId(booking._id);
    setFeedback({ type: '', message: '' });
    try {
      const orderRes = await createPaymentOrder(booking._id);
      const { orderId, amountPaise, currency, keyId, serviceTitle } = orderRes.data;

      const scriptOk = await loadRazorpayScript();
      if (!scriptOk) {
        throw new Error('Could not load Razorpay Checkout script. Check your internet connection.');
      }

      const rzp = new window.Razorpay({
        key: keyId,
        amount: amountPaise,
        currency,
        name: 'Skill Bridge',
        description: serviceTitle || 'Paid Learning Service',
        order_id: orderId,
        prefill: {
          name: user?.fullName || '',
          email: user?.email || '',
          contact: user?.phoneNumber || '',
        },
        handler: async (response) => {
          try {
            await verifyRazorpayPayment({
              bookingId: booking._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setFeedback({ type: 'success', message: 'Payment verified successfully!' });
            loadData();
          } catch (err) {
            setFeedback({
              type: 'error',
              message: err.friendlyMessage || 'Payment verification failed.',
            });
          }
        },
        modal: {
          ondismiss: async () => {
            await recordPaymentFailure({
              bookingId: booking._id,
              razorpay_order_id: orderId,
              reason: 'Checkout closed before completing payment',
            }).catch(() => {});
            loadData();
          },
        },
      });

      rzp.on('payment.failed', async (ev) => {
        await recordPaymentFailure({
          bookingId: booking._id,
          razorpay_order_id: orderId,
          reason: ev.error?.description || 'Payment failed',
        }).catch(() => {});
        setFeedback({ type: 'error', message: ev.error?.description || 'Payment failed.' });
        loadData();
      });

      rzp.open();
    } catch (err) {
      setFeedback({ type: 'error', message: err.friendlyMessage || err.message });
    } finally {
      setBusyId('');
    }
  };

  if (loading) return <LoadingScreen message="Loading bookings and payments..." />;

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
          <Typography variant="h4">Bookings &amp; Payments (INR)</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage paid learning bookings, Razorpay transactions, and teacher payout tracking.
          </Typography>
        </Box>
        <Button component={RouterLink} to="/services" variant="outlined">
          Browse Paid Services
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
        sx={{ mb: 3, bgcolor: '#FFFFFF', borderRadius: 3, p: 0.5, border: '1px solid', borderColor: 'divider' }}
      >
        <Tab label={`Bookings (${bookings.length})`} />
        <Tab label={`Payments (${payments.length})`} />
        <Tab label={`Teacher Payouts (${payouts.length})`} />
      </Tabs>

      {tab === 0 ? (
        bookings.length === 0 ? (
          <Card sx={{ p: 5, textAlign: 'center' }}>
            <Typography color="text.secondary">No paid service bookings yet.</Typography>
          </Card>
        ) : (
          <Grid container spacing={2.5}>
            {bookings.map((b) => {
              const isTeacher = b.teacher?._id === user?._id;
              return (
                <Grid key={b._id} size={{ xs: 12, md: 6 }}>
                  <Card>
                    <CardContent sx={{ p: 3 }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1.5}>
                        <Box>
                          <Typography variant="h6">{b.service?.title}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {isTeacher ? `Learner: ${b.learner?.fullName}` : `Teacher: ${b.teacher?.fullName}`}
                          </Typography>
                        </Box>
                        <Chip label={`₹${b.amountInr}`} color="success" size="small" />
                      </Stack>

                      <Typography variant="body2" color="text.secondary" mb={1.5}>
                        Preferred time:{' '}
                        {new Date(b.preferredDateTime).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </Typography>

                      <Stack direction="row" spacing={1} mb={2} flexWrap="wrap">
                        <Chip
                          label={`Booking: ${b.bookingStatus}`}
                          size="small"
                          color={
                            b.bookingStatus === 'accepted'
                              ? 'success'
                              : b.bookingStatus === 'declined'
                              ? 'error'
                              : 'warning'
                          }
                          sx={{ textTransform: 'capitalize' }}
                        />
                        <Chip
                          label={`Payment: ${b.paymentStatus}`}
                          size="small"
                          color={PAYMENT_COLOR[b.paymentStatus] || 'default'}
                          variant="outlined"
                          sx={{ textTransform: 'capitalize' }}
                        />
                      </Stack>

                      {isTeacher && b.bookingStatus === 'pending' ? (
                        <Stack direction="row" spacing={1.5}>
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            startIcon={<CheckCircleRoundedIcon />}
                            disabled={busyId === b._id}
                            onClick={() => handleRespond(b._id, 'accepted')}
                          >
                            Accept
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<CancelRoundedIcon />}
                            disabled={busyId === b._id}
                            onClick={() => handleRespond(b._id, 'declined')}
                          >
                            Decline
                          </Button>
                        </Stack>
                      ) : null}

                      {!isTeacher && b.bookingStatus === 'accepted' && b.paymentStatus !== 'paid' ? (
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<PaymentRoundedIcon />}
                          disabled={busyId === b._id}
                          onClick={() => handlePayNow(b)}
                        >
                          {busyId === b._id ? 'Opening Checkout...' : `Pay ₹${b.amountInr} with Razorpay`}
                        </Button>
                      ) : null}
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )
      ) : tab === 1 ? (
        <Stack spacing={1.5}>
          {payments.length === 0 ? (
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary">No payment transactions yet.</Typography>
            </Card>
          ) : (
            payments.map((p) => (
              <Card key={p._id}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography fontWeight={700}>{p.service?.title || 'Paid Service'}</Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Order: {p.razorpayOrderId} · {p.payer?.fullName} → {p.teacher?.fullName}
                      </Typography>
                      {p.failureReason ? (
                        <Typography variant="caption" color="error.main">
                          {p.failureReason}
                        </Typography>
                      ) : null}
                    </Box>
                    <Stack alignItems="flex-end" spacing={0.5}>
                      <Typography fontWeight={700}>₹{p.amountInr} INR</Typography>
                      <Chip
                        label={p.status}
                        size="small"
                        color={PAYMENT_COLOR[p.status] || 'default'}
                        sx={{ textTransform: 'capitalize' }}
                      />
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            ))
          )}
        </Stack>
      ) : (
        <Stack spacing={1.5}>
          {payouts.length === 0 ? (
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary">No teacher payout records yet.</Typography>
            </Card>
          ) : (
            payouts.map((po) => (
              <Card key={po._id}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography fontWeight={700}>
                        Net Payout: ₹{po.netAmountInr} INR
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Gross: ₹{po.grossAmountInr} · Platform Fee: ₹{po.platformFeeInr}
                        {po.transferReference ? ` · Ref: ${po.transferReference}` : ''}
                      </Typography>
                    </Box>
                    <Chip
                      label={po.status}
                      size="small"
                      color={po.status === 'transferred' ? 'success' : po.status === 'failed' ? 'error' : 'warning'}
                      sx={{ textTransform: 'capitalize' }}
                    />
                  </Stack>
                </CardContent>
              </Card>
            ))
          )}
        </Stack>
      )}
    </Container>
  );
}

export default BookingsPage;
