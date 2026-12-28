// Reusable vibrant + glossy glassmorphic card template palettes for Skill Bridge.
// Designed for crisp readability with Georgia typography and high contrast.

export const CARD_PALETTES = [
  {
    name: 'violet',
    accent: '#5B4BFF',
    gradient: 'linear-gradient(145deg, rgba(243,241,255,0.92) 0%, rgba(255,255,255,0.78) 100%)',
    solidGradient: 'linear-gradient(135deg, #5B4BFF 0%, #8A7BFF 55%, #A99BFF 100%)',
    barGradient: 'linear-gradient(90deg, #5B4BFF 0%, #9B8CFF 50%, #5B4BFF 100%)',
    border: 'rgba(220, 214, 255, 0.95)',
    shadow: 'rgba(91, 75, 255, 0.22)',
  },
  {
    name: 'coral',
    accent: '#E83E6D',
    gradient: 'linear-gradient(145deg, rgba(255,240,244,0.92) 0%, rgba(255,255,255,0.78) 100%)',
    solidGradient: 'linear-gradient(135deg, #FF4D7E 0%, #FF789B 55%, #FFA083 100%)',
    barGradient: 'linear-gradient(90deg, #FF5C8A 0%, #FFA387 50%, #FF5C8A 100%)',
    border: 'rgba(255, 211, 223, 0.95)',
    shadow: 'rgba(255, 92, 138, 0.22)',
  },
  {
    name: 'teal',
    accent: '#008E72',
    gradient: 'linear-gradient(145deg, rgba(232,251,246,0.92) 0%, rgba(255,255,255,0.78) 100%)',
    solidGradient: 'linear-gradient(135deg, #00A98A 0%, #00C9B8 55%, #55E6D6 100%)',
    barGradient: 'linear-gradient(90deg, #00B894 0%, #59ECD2 50%, #00B894 100%)',
    border: 'rgba(191, 239, 227, 0.95)',
    shadow: 'rgba(0, 184, 148, 0.22)',
  },
  {
    name: 'amber',
    accent: '#C97200',
    gradient: 'linear-gradient(145deg, rgba(255,246,230,0.92) 0%, rgba(255,255,255,0.78) 100%)',
    solidGradient: 'linear-gradient(135deg, #F5920E 0%, #FFB236 55%, #FFD470 100%)',
    barGradient: 'linear-gradient(90deg, #FF9F1C 0%, #FFD670 50%, #FF9F1C 100%)',
    border: 'rgba(255, 225, 168, 0.95)',
    shadow: 'rgba(255, 159, 28, 0.24)',
  },
  {
    name: 'sky',
    accent: '#007EA7',
    gradient: 'linear-gradient(145deg, rgba(232,247,254,0.92) 0%, rgba(255,255,255,0.78) 100%)',
    solidGradient: 'linear-gradient(135deg, #0099D8 0%, #2EC4EC 55%, #7CE4F5 100%)',
    barGradient: 'linear-gradient(90deg, #00A8E8 0%, #7CEEE0 50%, #00A8E8 100%)',
    border: 'rgba(194, 236, 252, 0.95)',
    shadow: 'rgba(0, 168, 232, 0.22)',
  },
  {
    name: 'berry',
    accent: '#6C3CE9',
    gradient: 'linear-gradient(145deg, rgba(245,238,255,0.92) 0%, rgba(255,255,255,0.78) 100%)',
    solidGradient: 'linear-gradient(135deg, #6E4EFF 0%, #A174FF 55%, #D39BFF 100%)',
    barGradient: 'linear-gradient(90deg, #7B61FF 0%, #E0AAFF 50%, #7B61FF 100%)',
    border: 'rgba(225, 209, 255, 0.95)',
    shadow: 'rgba(123, 97, 255, 0.22)',
  },
];

export const getPalette = (index = 0) => {
  return CARD_PALETTES[Math.abs(index) % CARD_PALETTES.length];
};

// Glossy pastel glass card with colored top bar & diagonal sheen
export const pastelCardSx = (index = 0) => {
  const p = getPalette(index);
  return {
    position: 'relative',
    overflow: 'hidden',
    background: p.gradient,
    backdropFilter: 'blur(14px) saturate(140%)',
    WebkitBackdropFilter: 'blur(14px) saturate(140%)',
    border: `1px solid ${p.border}`,
    boxShadow: `0 12px 30px ${p.shadow}, inset 0 1px 0 rgba(255, 255, 255, 0.92), inset 0 -1px 0 rgba(255, 255, 255, 0.45)`,
    transition: 'transform 0.25s ease, box-shadow 0.25s ease',
    '&::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 5,
      background: p.barGradient,
      zIndex: 2,
    },
    '&::after': {
      content: '""',
      position: 'absolute',
      inset: 0,
      background:
        'linear-gradient(125deg, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.16) 36%, rgba(255,255,255,0) 60%)',
      pointerEvents: 'none',
      zIndex: 0,
    },
    '& > *': {
      position: 'relative',
      zIndex: 1,
    },
    '&:hover': {
      transform: 'translateY(-5px)',
      boxShadow: `0 22px 46px ${p.shadow}, inset 0 1px 0 rgba(255, 255, 255, 1)`,
    },
  };
};

// Vibrant full-gradient glossy KPI / highlight card (white text + glass specular sheen)
export const gradientStatCardSx = (index = 0) => {
  const p = getPalette(index);
  return {
    position: 'relative',
    overflow: 'hidden',
    background: p.solidGradient,
    color: '#FFFFFF',
    border: '1px solid rgba(255, 255, 255, 0.35)',
    boxShadow: `0 16px 34px ${p.shadow}, inset 0 2px 1px rgba(255, 255, 255, 0.48), inset 0 -2px 6px rgba(0, 0, 0, 0.08)`,
    transition: 'transform 0.25s ease, box-shadow 0.25s ease',
    '&::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: '52%',
      background:
        'linear-gradient(180deg, rgba(255, 255, 255, 0.38) 0%, rgba(255, 255, 255, 0.08) 70%, rgba(255, 255, 255, 0) 100%)',
      pointerEvents: 'none',
      zIndex: 0,
    },
    '&::after': {
      content: '""',
      position: 'absolute',
      width: 120,
      height: 120,
      borderRadius: '50%',
      right: -30,
      bottom: -38,
      background: 'radial-gradient(circle, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 70%)',
      pointerEvents: 'none',
      zIndex: 0,
    },
    '& > *': {
      position: 'relative',
      zIndex: 1,
    },
    '&:hover': {
      transform: 'translateY(-4px)',
      boxShadow: `0 22px 44px ${p.shadow}, inset 0 2px 2px rgba(255, 255, 255, 0.65)`,
    },
  };
};

// Glossy accent card from any custom hex color (category, badge, exchange status)
export const hexAccentCardSx = (hexColor = '#5B4BFF') => ({
  position: 'relative',
  overflow: 'hidden',
  background: `linear-gradient(150deg, ${hexColor}1C 0%, rgba(255,255,255,0.88) 55%, rgba(255,255,255,0.94) 100%)`,
  backdropFilter: 'blur(14px) saturate(135%)',
  WebkitBackdropFilter: 'blur(14px) saturate(135%)',
  border: `1px solid ${hexColor}44`,
  boxShadow: `0 12px 28px ${hexColor}22, inset 0 1px 0 rgba(255, 255, 255, 0.92)`,
  transition: 'transform 0.25s ease, box-shadow 0.25s ease',
  '&::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    background: `linear-gradient(90deg, ${hexColor} 0%, ${hexColor}AA 55%, ${hexColor} 100%)`,
    zIndex: 2,
  },
  '&::after': {
    content: '""',
    position: 'absolute',
    inset: 0,
    background:
      'linear-gradient(128deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.12) 38%, rgba(255,255,255,0) 62%)',
    pointerEvents: 'none',
    zIndex: 0,
  },
  '& > *': {
    position: 'relative',
    zIndex: 1,
  },
  '&:hover': {
    transform: 'translateY(-5px)',
    boxShadow: `0 20px 42px ${hexColor}30, inset 0 1px 0 rgba(255, 255, 255, 1)`,
  },
});
