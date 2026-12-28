import { Box, CircularProgress, Typography } from '@mui/material';

function LoadingScreen({ message = 'Loading Skill Bridge...' }) {
  return (
    <Box
      sx={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
      }}
    >
      <CircularProgress color="primary" size={44} thickness={4} />
      <Typography variant="body2" color="text.secondary" fontWeight={500}>
        {message}
      </Typography>
    </Box>
  );
}

export default LoadingScreen;
