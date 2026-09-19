// Figma: "Login" 127:813 — pantalla de bienvenida con collage de atletas.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { FadeImage } from '@/components/ui/fade-image';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme/tokens';

const DESIGN_WIDTH = 375;

// Columnas del collage: alto en el diseño (px a 375 de ancho)
const PHOTOS = [
  { source: require('@/assets/figma/welcome-photo-1.webp'), height: 467 },
  { source: require('@/assets/figma/welcome-photo-2.webp'), height: 406 },
  { source: require('@/assets/figma/welcome-photo-3.webp'), height: 401 },
];
// Líneas divisorias entre columnas (alto en el diseño)
const DIVIDERS = [446, 455];

export default function WelcomeScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scale = width / DESIGN_WIDTH;
  const columnWidth = width / 3;

  return (
    <View style={styles.root}>
      {/* Brillo radial detrás del logo (Ellipse 19, 652 px) */}
      <Image
        source={require('@/assets/figma/welcome-glow.svg')}
        style={[styles.glow, { top: 362 * scale, left: (width - 652) / 2 + 0.5 }]}
      />

      {/* Collage: cada foto se desvanece hacia abajo (Mask group con degradado de opacidad) */}
      {PHOTOS.map((photo, i) => (
        <FadeImage
          key={i}
          source={photo.source}
          style={[styles.photo, { left: columnWidth * i, width: columnWidth, height: photo.height * scale }]}
        />
      ))}
      {DIVIDERS.map((height, i) => (
        <LinearGradient
          key={i}
          colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0)']}
          style={[styles.divider, { left: columnWidth * (i + 1), height: height * scale }]}
        />
      ))}

      <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 33) }]}>
        <View style={styles.logo}>
          <Text style={styles.logoLetter}>T</Text>
        </View>

        <View style={styles.titleBlock}>
          <Text style={styles.title} accessibilityRole="header">
            Trainify
          </Text>
          <Text style={styles.subtitle}>Crea, copia y comparte rutinas de entrenamiento como playlists.</Text>
        </View>

        <View style={styles.actions}>
          <Button title="Crear cuenta" onPress={() => router.push('/register')} />
          <Button title="Ya tengo una cuenta" variant="ghost" onPress={() => router.push('/login')} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.neutral900, overflow: 'hidden' },
  glow: { position: 'absolute', width: 652, height: 652 },
  photo: { position: 'absolute', top: 0 },
  divider: { position: 'absolute', top: 0, width: 1 },
  bottom: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: spacing.screenX,
  },
  logo: {
    width: 71,
    height: 71,
    borderRadius: radii.sm,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    fontFamily: fontFamilies.specialGothic,
    fontSize: 45,
    lineHeight: 52,
    letterSpacing: -0.45,
    color: colors.neutral100,
  },
  titleBlock: { marginTop: 18, width: 259, gap: 8, alignItems: 'center' },
  title: { ...typography.displayXL, color: colors.neutral100 },
  subtitle: { ...typography.bodyLgRegular, color: colors.neutral200, textAlign: 'center' },
  actions: { marginTop: 36, width: '100%', gap: 12 },
});
