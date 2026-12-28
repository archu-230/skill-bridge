import { useEffect, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Grid2 as Grid,
  Rating,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import WorkspacePremiumRoundedIcon from '@mui/icons-material/WorkspacePremiumRounded';
import WifiRoundedIcon from '@mui/icons-material/WifiRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import LoadingScreen from '../../components/common/LoadingScreen';
import SendExchangeDialog from '../../components/exchanges/SendExchangeDialog';
import { useAuth } from '../../context/AuthContext';
import { fetchMyProfile, fetchUserProfile } from '../../services/user.service';
import { fetchExchangeWithUser } from '../../services/exchange.service';
import { fetchUserReviews, submitReview } from '../../services/review.service';
import { resolveAssetUrl } from '../../utils/media';

function ProfilePage() {
  const { userId } = useParams();
  const { user: currentUser } = useAuth();
  const isOwnProfile = !userId || userId === currentUser?._id;

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exchangeInfo, setExchangeInfo] = useState(null);
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ rating: 5, feedback: '' });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setNotice('');
    const request = isOwnProfile ? fetchMyProfile() : fetchUserProfile(userId);
    request
      .then((res) => {
        if (active) {
          setProfile(res.data.user);
          fetchUserReviews(res.data.user._id)
            .then((revRes) => {
              if (active) setReviews(revRes.data.reviews || []);
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (active) setError(err.friendlyMessage || 'Could not load profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (!isOwnProfile && userId) {
      fetchExchangeWithUser(userId)
        .then((res) => {
          if (active) setExchangeInfo(res.data.exchange);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [isOwnProfile, userId]);

  if (loading) return <LoadingScreen message="Loading profile..." />;

  if (error || !profile) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Alert severity="error">{error || 'Profile not found.'}</Alert>
      </Container>
    );
  }

  const joinedDate = new Date(profile.createdAt).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      {/* Header Card */}
      <Card sx={{ mb: 3, overflow: 'hidden' }}>
        <Box
          sx={{
            height: 110,
            background: 'linear-gradient(135deg, #5B4BFF 0%, #FF5C8A 60%, #FF9F1C 100%)',
          }}
        />
        <CardContent sx={{ px: { xs: 2.5, sm: 4 }, pb: 4, pt: 0 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', sm: 'flex-end' }}
            spacing={2}
            sx={{ mt: -6, mb: 2 }}
          >
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems={{ xs: 'flex-start', sm: 'flex-end' }}>
              <Avatar
                src={resolveAssetUrl(profile.profilePicture?.url)}
                alt={profile.fullName}
                sx={{
                  width: 108,
                  height: 108,
                  border: '4px solid #FFFFFF',
                  bgcolor: 'primary.main',
                  fontSize: '2.2rem',
                  fontWeight: 700,
                  boxShadow: '0 10px 24px rgba(26,26,46,0.14)',
                }}
              >
                {profile.fullName?.charAt(0)?.toUpperCase()}
              </Avatar>
              <Box pb={0.5}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <Typography variant="h4">{profile.fullName}</Typography>
                  {profile.isEmailVerified ? (
                    <VerifiedRoundedIcon color="success" fontSize="small" titleAccess="Verified email" />
                  ) : null}
                </Stack>
                <Stack direction="row" spacing={1} mt={0.75} flexWrap="wrap" useFlexGap>
                  <Chip
                    label={
                      profile.participationRole === 'both'
                        ? 'Teacher & Learner'
                        : profile.participationRole === 'teach'
                        ? 'Teacher'
                        : 'Learner'
                    }
                    color="primary"
                    size="small"
                  />
                  {profile.isOnlineAvailable ? (
                    <Chip
                      icon={<WifiRoundedIcon />}
                      label="Available Online"
                      color="success"
                      variant="outlined"
                      size="small"
                    />
                  ) : null}
                  <Chip
                    icon={<EmojiEventsRoundedIcon />}
                    label={`${profile.pointsBalance || 0} Points`}
                    color="secondary"
                    variant="outlined"
                    size="small"
                  />
                  <Chip
                    icon={<StarRoundedIcon />}
                    label={
                      profile.totalReviews > 0
                        ? `${profile.averageRating.toFixed(1)} (${profile.totalReviews})`
                        : 'No reviews yet'
                    }
                    color="warning"
                    variant="outlined"
                    size="small"
                  />
                </Stack>
              </Box>
            </Stack>

            {isOwnProfile ? (
              <Stack direction="row" spacing={1}>
                <Button
                  component={RouterLink}
                  to="/skills"
                  variant="outlined"
                  color="primary"
                >
                  Manage Skills
                </Button>
                <Button
                  component={RouterLink}
                  to="/profile/edit"
                  variant="contained"
                  startIcon={<EditRoundedIcon />}
                >
                  Edit Profile
                </Button>
              </Stack>
            ) : exchangeInfo?.status === 'accepted' ? (
              <Chip label="Exchange Accepted" color="success" />
            ) : exchangeInfo?.status === 'pending' ? (
              <Chip label="Request Pending" color="warning" />
            ) : (
              <Button
                variant="contained"
                startIcon={<SendRoundedIcon />}
                onClick={() => setExchangeOpen(true)}
              >
                {exchangeInfo?.status === 'rejected'
                  ? 'Send New Request'
                  : 'Send Exchange Request'}
              </Button>
            )}
          </Stack>

          <Typography color="text.secondary" lineHeight={1.7} mb={2.5}>
            {profile.bio || (isOwnProfile ? 'Add a short biography to introduce yourself to the community.' : 'No biography added yet.')}
          </Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} color="text.secondary">
            <Stack direction="row" spacing={0.75} alignItems="center">
              <LocationOnRoundedIcon fontSize="small" color="primary" />
              <Typography variant="body2">{profile.location || 'Location not added'}</Typography>
            </Stack>
            <Stack direction="row" spacing={0.75} alignItems="center">
              <CalendarMonthRoundedIcon fontSize="small" color="secondary" />
              <Typography variant="body2">Member since {joinedDate}</Typography>
            </Stack>
            {isOwnProfile && profile.email ? (
              <Typography variant="body2">
                <strong>Email:</strong> {profile.email}
              </Typography>
            ) : null}
            {isOwnProfile && profile.phoneNumber ? (
              <Typography variant="body2">
                <strong>Phone:</strong> {profile.phoneNumber}
              </Typography>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      {/* Skills Grid */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Skills I Can Teach
              </Typography>
              {profile.skillsToTeach?.length > 0 ? (
                <Stack direction="row" flexWrap="wrap" gap={1} mt={2}>
                  {profile.skillsToTeach.map((skill) => (
                    <Chip
                      key={skill._id}
                      label={skill.name}
                      sx={{
                        bgcolor: `${skill.category?.color || '#5B4BFF'}18`,
                        color: skill.category?.color || '#5B4BFF',
                        fontWeight: 700,
                      }}
                    />
                  ))}
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary" mt={1}>
                  No teaching skills added yet.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Skills I Want to Learn
              </Typography>
              {profile.skillsToLearn?.length > 0 ? (
                <Stack direction="row" flexWrap="wrap" gap={1} mt={2}>
                  {profile.skillsToLearn.map((skill) => (
                    <Chip
                      key={skill._id}
                      label={skill.name}
                      variant="outlined"
                      sx={{
                        borderColor: skill.category?.color || '#FF5C8A',
                        color: skill.category?.color || '#FF5C8A',
                        fontWeight: 700,
                      }}
                    />
                  ))}
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary" mt={1}>
                  No learning skills added yet.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Certificates / Proof of Skills */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" spacing={1} alignItems="center" mb={2}>
                <WorkspacePremiumRoundedIcon color="warning" />
                <Typography variant="h6">Certificates &amp; Proof of Skills</Typography>
              </Stack>

              {profile.certificates?.length > 0 ? (
                <Grid container spacing={2}>
                  {profile.certificates.map((cert) => (
                    <Grid key={cert._id} size={{ xs: 12, sm: 6, md: 4 }}>
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 3,
                          border: '1px solid',
                          borderColor: 'divider',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 1,
                        }}
                      >
                        <Box minWidth={0}>
                          <Typography fontWeight={700} noWrap>
                            {cert.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap>
                            {cert.issuer || 'Uploaded proof'}
                          </Typography>
                        </Box>
                        <Button
                          size="small"
                          href={resolveAssetUrl(cert.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          endIcon={<OpenInNewRoundedIcon fontSize="small" />}
                        >
                          View
                        </Button>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No certificates uploaded yet. Certificates are optional proof of your skills.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {notice ? (
        <Alert severity="success" sx={{ mt: 3 }} onClose={() => setNotice('')}>
          {notice}
        </Alert>
      ) : null}

      {/* Ratings & Reviews Section */}
      <Card sx={{ mt: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Stack direction="row" spacing={1} alignItems="center" mb={2}>
            <StarRoundedIcon color="warning" />
            <Typography variant="h6">
              Ratings &amp; Reviews ({profile.totalReviews || reviews.length})
            </Typography>
          </Stack>

          {!isOwnProfile ? (
            <Box
              component="form"
              onSubmit={async (e) => {
                e.preventDefault();
                setReviewError('');
                setReviewSubmitting(true);
                try {
                  const res = await submitReview({
                    revieweeId: profile._id,
                    rating: reviewForm.rating,
                    feedback: reviewForm.feedback.trim(),
                  });
                  setReviews((prev) => [res.data.review, ...prev]);
                  setProfile((prev) => ({
                    ...prev,
                    averageRating: res.data.summary.averageRating,
                    totalReviews: res.data.summary.totalReviews,
                  }));
                  setReviewForm({ rating: 5, feedback: '' });
                  setNotice('Thank you! Your review has been posted.');
                } catch (err) {
                  setReviewError(err.friendlyMessage || 'Could not submit review.');
                } finally {
                  setReviewSubmitting(false);
                }
              }}
              sx={{ mb: 3, p: 2.5, borderRadius: 3, bgcolor: '#F6F7FC' }}
            >
              <Typography variant="subtitle2" fontWeight={700} mb={1}>
                Leave a Rating &amp; Feedback
              </Typography>
              {reviewError ? (
                <Alert severity="error" sx={{ mb: 1.5 }}>
                  {reviewError}
                </Alert>
              ) : null}
              <Stack spacing={1.5}>
                <Rating
                  value={reviewForm.rating}
                  onChange={(_, val) => setReviewForm({ ...reviewForm, rating: val || 1 })}
                  size="large"
                />
                <TextField
                  placeholder="Share your feedback about learning or exchanging with this user..."
                  multiline
                  rows={2}
                  fullWidth
                  size="small"
                  value={reviewForm.feedback}
                  onChange={(e) => setReviewForm({ ...reviewForm, feedback: e.target.value })}
                />
                <Box>
                  <Button type="submit" variant="contained" size="small" disabled={reviewSubmitting}>
                    {reviewSubmitting ? 'Posting...' : 'Submit Review'}
                  </Button>
                </Box>
              </Stack>
            </Box>
          ) : null}

          <Divider sx={{ mb: 2 }} />

          {reviews.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No reviews yet.
            </Typography>
          ) : (
            <Stack spacing={2}>
              {reviews.map((rev) => (
                <Box key={rev._id} sx={{ p: 2, borderRadius: 2.5, bgcolor: '#F9FAFE' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Avatar
                        src={resolveAssetUrl(rev.reviewer?.profilePicture?.url)}
                        alt={rev.reviewer?.fullName}
                        sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: '0.85rem' }}
                      >
                        {rev.reviewer?.fullName?.charAt(0)?.toUpperCase()}
                      </Avatar>
                      <Typography variant="subtitle2" fontWeight={700}>
                        {rev.reviewer?.fullName || 'Skill Bridge User'}
                      </Typography>
                    </Stack>
                    <Rating value={rev.rating} readOnly size="small" />
                  </Stack>
                  {rev.feedback ? (
                    <Typography variant="body2" color="text.secondary" mt={0.5}>
                      {rev.feedback}
                    </Typography>
                  ) : null}
                  <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
                    {new Date(rev.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                  </Typography>
                </Box>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>

      <SendExchangeDialog
        open={exchangeOpen}
        onClose={() => setExchangeOpen(false)}
        targetUser={profile}
        defaultType="mutual"
        onSent={(ex) => {
          setExchangeInfo(ex);
          setNotice('Exchange request sent successfully!');
        }}
      />
    </Container>
  );
}

export default ProfilePage;
