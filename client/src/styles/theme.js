import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#5B4BFF',
      light: '#8175FF',
      dark: '#3D2EDB',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#FF5C8A',
      light: '#FF85A7',
      dark: '#DB3666',
      contrastText: '#FFFFFF',
    },
    success: {
      main: '#00B894',
      light: '#55E6C1',
      dark: '#009173',
      contrastText: '#FFFFFF',
    },
    warning: {
      main: '#FF9F1C',
      light: '#FFBF69',
      dark: '#D97E00',
      contrastText: '#1A1A2E',
    },
    info: {
      main: '#00A8E8',
      light: '#5CD0FA',
      dark: '#007EA7',
      contrastText: '#FFFFFF',
    },
    background: {
      default: '#F6F7FC',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#1A1A2E',
      secondary: '#5B627A',
    },
    divider: '#E6E9F4',
  },
  typography: {
    fontFamily: 'Georgia, "Times New Roman", Times, serif',
    h1: {
      fontFamily: 'Georgia, "Times New Roman", Times, serif',
      fontWeight: 700,
      letterSpacing: '-0.02em',
    },
    h2: {
      fontFamily: 'Georgia, "Times New Roman", Times, serif',
      fontWeight: 700,
      letterSpacing: '-0.015em',
    },
    h3: {
      fontFamily: 'Georgia, "Times New Roman", Times, serif',
      fontWeight: 700,
      letterSpacing: '-0.01em',
    },
    h4: {
      fontFamily: 'Georgia, "Times New Roman", Times, serif',
      fontWeight: 700,
    },
    h5: {
      fontFamily: 'Georgia, "Times New Roman", Times, serif',
      fontWeight: 700,
    },
    h6: {
      fontFamily: 'Georgia, "Times New Roman", Times, serif',
      fontWeight: 700,
    },
    button: {
      fontFamily: 'Georgia, "Times New Roman", Times, serif',
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 14,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          paddingInline: 20,
          paddingBlock: 10,
          position: 'relative',
          overflow: 'hidden',
          boxShadow: 'none',
          transition: 'transform 0.18s ease, box-shadow 0.22s ease',
          '&:hover': {
            transform: 'translateY(-1px)',
            boxShadow: '0 10px 22px rgba(91, 75, 255, 0.28)',
          },
        },
        containedPrimary: {
          background: 'linear-gradient(180deg, #7C6DFF 0%, #5B4BFF 52%, #4736E6 100%)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 8px 20px rgba(91, 75, 255, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
        },
        containedSecondary: {
          background: 'linear-gradient(180deg, #FF85A7 0%, #FF5C8A 52%, #E83E6D 100%)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 8px 20px rgba(255, 92, 138, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
        },
        containedSuccess: {
          background: 'linear-gradient(180deg, #2ED6B5 0%, #00B894 52%, #00997A 100%)',
          border: '1px solid rgba(255, 255, 255, 0.28)',
          boxShadow: '0 8px 18px rgba(0, 184, 148, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.42)',
        },
        outlined: {
          background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(248,249,255,0.85) 100%)',
          backdropFilter: 'blur(8px)',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 4px 12px rgba(26, 26, 46, 0.04)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 20,
          background: 'linear-gradient(145deg, rgba(255,255,255,0.92) 0%, rgba(250,251,255,0.82) 100%)',
          backdropFilter: 'blur(14px) saturate(135%)',
          WebkitBackdropFilter: 'blur(14px) saturate(135%)',
          border: '1px solid rgba(255, 255, 255, 0.85)',
          boxShadow:
            '0 12px 32px rgba(26, 26, 46, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 10,
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.5)',
        },
      },
    },
  },
});

export default theme;
