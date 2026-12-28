import { Link as RouterLink } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Typography,
} from '@mui/material';
import LocationOnRoundedIcon from '@mui/icons-material/LocationOnRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded';
import WifiRoundedIcon from '@mui/icons-material/WifiRounded';
import { resolveAssetUrl } from '../../utils/media';
import { getPalette, pastelCardSx } from '../../utils/cardTemplates';

function UserDiscoveryCard({
  user,
  matchType,
  theyCanTeachYou = [],
  youCanTeachThem = [],
  actionButton,
}) {
  const paletteIndex =
    matchType === 'mutual'
      ? 0
      : Math.abs((user?._id || '').split('').reduce((a, ch) => a + ch.charCodeAt(0), 0)) % 6;
  const palette = getPalette(paletteIndex);

  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        ...pastelCardSx(paletteIndex),
      }}
    >
      <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', flex: 1 }}>
        {/* Header */}
        <Stack direction="row" spacing={1.75} alignItems="center" mb={1.5}>
          <Avatar
            src={resolveAssetUrl(user.profilePicture?.url)}
            alt={user.fullName}
            sx={{
              width: 56,
              height: 56,
              background: palette.solidGradient,
              fontWeight: 700,
              boxShadow: `0 6px 16px ${palette.shadow}`,
            }}
          >
            {user.fullName?.charAt(0)?.toUpperCase()}
          </Avatar>
          <Box minWidth={0} flex={1}>
            <Typography variant="h6" noWrap>
              {user.fullName}
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
              <LocationOnRoundedIcon sx={{ fontSize: 15 }} />
              <Typography variant="caption" noWrap>
                {user.location || 'Location not listed'}
              </Typography>
            </Stack>
          </Box>
        </Stack>

        {/* Badges (no match percentages!) */}
        <Stack direction="row" flexWrap="wrap" gap={0.75} mb={1.5}>
          {matchType === 'mutual' ? (
            <Chip
              icon={<SwapHorizRoundedIcon />}
              label="Mutual Match"
              color="primary"
              size="small"
            />
          ) : null}
          {user.isOnlineAvailable ? (
            <Chip
              icon={<WifiRoundedIcon />}
              label="Online"
              color="success"
              variant="outlined"
              size="small"
            />
          ) : null}
          {user.totalReviews > 0 ? (
            <Chip
              icon={<StarRoundedIcon />}
              label={`${user.averageRating.toFixed(1)} (${user.totalReviews})`}
              color="warning"
              variant="outlined"
              size="small"
            />
          ) : null}
        </Stack>

        <Typography
          variant="body2"
          color="text.secondary"
          mb={2}
          sx={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            minHeight: 40,
          }}
        >
          {user.bio || 'Ready to teach, learn, and collaborate on Skill Bridge.'}
        </Typography>

        {/* Highlighted match exchange */}
        {theyCanTeachYou.length > 0 || youCanTeachThem.length > 0 ? (
          <Box sx={{ p: 1.5, borderRadius: 2.5, bgcolor: '#F4F3FF', mb: 2 }}>
            {theyCanTeachYou.length > 0 ? (
              <Typography variant="caption" display="block" color="text.primary">
                <strong>Teaches you:</strong> {theyCanTeachYou.map((s) => s.name).join(', ')}
              </Typography>
            ) : null}
            {youCanTeachThem.length > 0 ? (
              <Typography variant="caption" display="block" color="text.primary" mt={0.25}>
                <strong>Wants from you:</strong> {youCanTeachThem.map((s) => s.name).join(', ')}
              </Typography>
            ) : null}
          </Box>
        ) : null}

        {/* Skills preview */}
        <Box mb={2}>
          <Typography variant="caption" fontWeight={700} color="primary" display="block" mb={0.5}>
            Can Teach
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={0.5}>
            {(user.skillsToTeach || []).slice(0, 4).map((skill) => (
              <Chip
                key={skill._id}
                label={skill.name}
                size="small"
                sx={{
                  bgcolor: `${skill.category?.color || '#5B4BFF'}18`,
                  color: skill.category?.color || '#5B4BFF',
                  fontSize: '0.72rem',
                }}
              />
            ))}
            {(!user.skillsToTeach || user.skillsToTeach.length === 0) ? (
              <Typography variant="caption" color="text.secondary">
                None listed
              </Typography>
            ) : null}
          </Stack>
        </Box>

        <Box mb={2.5} flex={1}>
          <Typography variant="caption" fontWeight={700} color="secondary" display="block" mb={0.5}>
            Wants to Learn
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={0.5}>
            {(user.skillsToLearn || []).slice(0, 4).map((skill) => (
              <Chip
                key={skill._id}
                label={skill.name}
                size="small"
                variant="outlined"
                sx={{
                  borderColor: skill.category?.color || '#FF5C8A',
                  color: skill.category?.color || '#FF5C8A',
                  fontSize: '0.72rem',
                }}
              />
            ))}
            {(!user.skillsToLearn || user.skillsToLearn.length === 0) ? (
              <Typography variant="caption" color="text.secondary">
                None listed
              </Typography>
            ) : null}
          </Stack>
        </Box>

        {/* Actions */}
        <Stack direction="row" spacing={1} mt="auto">
          <Button
            component={RouterLink}
            to={`/users/${user._id}`}
            variant="outlined"
            size="small"
            fullWidth
          >
            View Profile
          </Button>
          {actionButton || null}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default UserDiscoveryCard;
