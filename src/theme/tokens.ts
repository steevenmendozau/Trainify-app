// Tokens de diseño tomados de las variables del archivo de Figma "Tranify".
// Mantener los nombres alineados con Figma (Primary/500, Neutral/800, Title/XL…).

// Dos paletas con los mismos nombres. Los nombres siguen la escala de Figma (Neutral/900 = fondo),
// así que en la clara la escala va al revés: neutral900 sigue siendo "el fondo" y neutral100
// "el texto principal", solo cambia el valor. Las pantallas no leen estas constantes directo:
// usan useTheme() o makeStyles() de '@/theme', que eligen la paleta según la preferencia.
export const darkColors = {
  primary500: '#FF144E', // Primary/500 — botones, logo, acentos
  primary300: '#FF97A8', // Primary/300 — enlaces
  primary100: '#FFEFF0', // Primary/100 — opción seleccionada
  neutral50: '#FAFAFA', // texto principal fuerte e íconos
  neutral100: '#F4F4F5', // títulos y texto principal
  neutral200: '#E6E6E6', // Neutral/200
  neutral400: '#A5A5A5', // Neutral/400 — subtítulos
  // Figma usa #575757, pero sobre el fondo #050505 da 2,9:1 y no se lee: se aclara a 5,6:1 (WCAG AA)
  neutral500: '#8A8A8A', // Neutral/500 — placeholders y textos secundarios
  neutral700: '#292929', // Neutral/700 — botones dentro de tarjetas
  neutral800: '#1A1A1A', // Neutral/800 — campos y tarjetas
  neutral900: '#050505', // Neutral/900 — fondo
  white: '#E9E9E9', // Principales/White
  glow: '#FF5649', // degradado superior de las pantallas de auth
  borderSubtle: 'rgba(255,255,255,0.07)',
  borderSocial: 'rgba(255,255,255,0.12)',
  borderGhost: 'rgba(250,250,250,0.32)',
  /** Texto e íconos sobre primary500 (botón rojo): blanco en los dos temas */
  onPrimary: '#FAFAFA',
  /** Texto sobre fotos con degradado oscuro (portadas): blanco en los dos temas */
  onMedia: '#FAFAFA',
  /** Texto sobre primary100 (chip u opción seleccionada): oscuro en los dos temas */
  onPrimarySoft: '#050505',
  /** Fondo translúcido para tapar contenido detrás (modales, barras flotantes) */
  scrim: 'rgba(5,5,5,0.85)',
  /** Barra de pestañas flotante: un gris más claro que las tarjetas para que se despegue del fondo */
  tabBar: '#242424',
  tabBarBorder: 'rgba(255,255,255,0.16)',
};

export type Palette = typeof darkColors;

// Grises neutros de la escala Gray de Figma (Style Guide → Colores), sin tinte azul.
export const lightColors: Palette = {
  primary500: '#FF144E',
  primary300: '#D90F42', // el rosa claro no se lee sobre blanco: se oscurece
  primary100: '#FFEFF0', // Red/100, igual que en el tema oscuro
  neutral50: '#050505', // Gray/900
  neutral100: '#1A1A1A', // Gray/800
  neutral200: '#434343', // Gray/600
  neutral400: '#575757', // Gray/500
  neutral500: '#8A8A8A', // entre Gray/500 y Gray/400: Gray/400 no se lee sobre blanco
  neutral700: '#E6E6E6', // Gray/200
  neutral800: '#FFFFFF',
  neutral900: '#F5F5F5', // Gray/100 — fondo
  white: '#1A1A1A',
  glow: '#FF8A80',
  borderSubtle: 'rgba(0,0,0,0.08)',
  borderSocial: 'rgba(0,0,0,0.12)',
  borderGhost: 'rgba(0,0,0,0.22)',
  onPrimary: '#FAFAFA',
  onMedia: '#FAFAFA',
  onPrimarySoft: '#050505',
  scrim: 'rgba(245,245,245,0.9)',
  tabBar: '#FFFFFF',
  tabBarBorder: 'rgba(0,0,0,0.08)',
};

// Nombres de familia tal como se registran en useFonts (src/app/_layout.tsx)
export const fontFamilies = {
  clashSemibold: 'ClashGrotesk-Semibold',
  clashMedium: 'ClashGrotesk-Medium',
  interRegular: 'Inter_400Regular',
  interMedium: 'Inter_500Medium',
  interBold: 'Inter_700Bold',
  hankenRegular: 'HankenGrotesk_400Regular',
  hankenMedium: 'HankenGrotesk_500Medium',
  hankenExtraBold: 'HankenGrotesk_800ExtraBold',
  geistRegular: 'Geist_400Regular',
  geistSemiBold: 'Geist_600SemiBold',
  geistMonoSemiBold: 'GeistMono_600SemiBold',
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
  // Home (Figma 210:255)
  sectionTitle: { fontFamily: fontFamilies.clashSemibold, fontSize: 22, letterSpacing: -0.5 },
  sectionAction: { fontFamily: fontFamilies.clashMedium, fontSize: 13 },
  cardTitleLg: { fontFamily: fontFamilies.clashSemibold, fontSize: 20, lineHeight: 22 },
  cardTitleMd: { fontFamily: fontFamilies.clashSemibold, fontSize: 18, lineHeight: 20 },
  cardTitleSm: { fontFamily: fontFamilies.clashSemibold, fontSize: 15, letterSpacing: -0.2 },
  cardSubtitle: { fontFamily: fontFamilies.hankenRegular, fontSize: 14 },
  meta: { fontFamily: fontFamilies.geistRegular, fontSize: 13 },
  overline: { fontFamily: fontFamilies.geistMonoSemiBold, fontSize: 12, letterSpacing: 2 },
} as const;

export const radii = {
  xs: 8,
  sm: 12,
  md: 14,
  lg: 16,
} as const;

export const spacing = {
  screenX: 20, // margen lateral de todas las pantallas (335 px de contenido en 375)
} as const;
