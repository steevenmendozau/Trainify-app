// Tokens de diseño tomados de las variables del archivo de Figma "Tranify".
// Mantener los nombres alineados con Figma (Primary/500, Neutral/800, Title/XL…).

export const colors = {
  primary500: '#FF144E', // Primary/500 — botones, logo, acentos
  primary300: '#FF97A8', // Primary/300 — enlaces
  primary100: '#FFEFF0', // Primary/100 — opción seleccionada
  neutral50: '#FAFAFA', // Neutral/50 — texto de botones e íconos
  neutral100: '#F4F4F5', // títulos y texto principal
  neutral200: '#E6E6E6', // Neutral/200
  neutral400: '#A5A5A5', // Neutral/400 — subtítulos
  neutral500: '#575757', // Neutral/500 — placeholders
  neutral800: '#1A1A1A', // Neutral/800 — campos y tarjetas
  neutral900: '#050505', // Neutral/900 — fondo
  white: '#E9E9E9', // Principales/White
  glow: '#FF5649', // degradado superior de las pantallas de auth
  borderSubtle: 'rgba(255,255,255,0.07)',
  borderSocial: 'rgba(255,255,255,0.12)',
  borderGhost: 'rgba(250,250,250,0.32)',
} as const;

// Nombres de familia tal como se registran en useFonts (src/app/_layout.tsx)
export const fontFamilies = {
  clashSemibold: 'ClashGrotesk-Semibold',
  interRegular: 'Inter_400Regular',
  interMedium: 'Inter_500Medium',
  interBold: 'Inter_700Bold',
  hankenExtraBold: 'HankenGrotesk_800ExtraBold',
  specialGothic: 'SpecialGothicExpandedOne_400Regular',
} as const;

// Estilos de texto de Figma. letterSpacing = -1 % del tamaño.
export const typography = {
  displayXL: { fontFamily: fontFamilies.clashSemibold, fontSize: 32, lineHeight: 36, letterSpacing: -0.32 },
  titleXL: { fontFamily: fontFamilies.clashSemibold, fontSize: 28, lineHeight: 32, letterSpacing: -0.28 },
  bodyLgRegular: { fontFamily: fontFamilies.interRegular, fontSize: 16, lineHeight: 20, letterSpacing: -0.16 },
  bodyMdRegular: { fontFamily: fontFamilies.interRegular, fontSize: 14, lineHeight: 18, letterSpacing: -0.14 },
  bodyMdMedium: { fontFamily: fontFamilies.interMedium, fontSize: 14, lineHeight: 18, letterSpacing: -0.14 },
  bodyMdBold: { fontFamily: fontFamilies.interBold, fontSize: 14, lineHeight: 18, letterSpacing: -0.14 },
  bodySmRegular: { fontFamily: fontFamilies.interRegular, fontSize: 13, lineHeight: 16, letterSpacing: -0.13 },
  bodySmMedium: { fontFamily: fontFamilies.interMedium, fontSize: 13, lineHeight: 16, letterSpacing: -0.13 },
  button: { fontFamily: fontFamilies.hankenExtraBold, fontSize: 16.5 },
} as const;

export const radii = {
  sm: 12,
  md: 14,
  lg: 16,
} as const;

export const spacing = {
  screenX: 20, // margen lateral de todas las pantallas (335 px de contenido en 375)
} as const;
