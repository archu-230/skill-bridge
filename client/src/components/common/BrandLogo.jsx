import { Box, Typography } from '@mui/material';
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded';

function BrandLogo({ size = 'md' }) {
  const isSmall = size === 'sm';
  const boxSize = isSmall ? 34 : 40;

  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25 }}>
      <Box
        sx={{
          width: boxSize,
          height: boxSize,
          borderRadius: 2.5,
          display: 'grid',
          placeItems: 'center',
          background: 'linear-gradient(135deg, #5B4BFF 0%, #FF5C8A 100%)',
          color: '#fff',
          boxShadow: '0 6px 16px rgba(91, 75, 255, 0.3)',
        }}
      >
        <SwapHorizRoundedIcon sx={{ fontSize: isSmall ? 20 : 24 }} />
      </Box>
      <Typography
        variant={isSmall ? 'h6' : 'h5'}
        sx={{
          fontFamily: 'Georgia, "Times New Roman", Times, serif',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          color: 'text.primary',
        }}
      >
        Skill{' '}
        <Box component="span" className="sb-gradient-text">
          Bridge
        </Box>
      </Typography>
    </Box>
  );
}

export default BrandLogo;
