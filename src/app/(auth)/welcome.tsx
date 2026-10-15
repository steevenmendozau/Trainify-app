// Pantalla de bienvenida. Antes era el collage de atletas de Figma "Login" 127:813; se cambió por
// una pared de rutinas (fotos del banco de ejercicios con su serie × reps) para que se lea como
// app de gimnasio y de playlists, no como app de citas.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';

const DESIGN_WIDTH = 375;

// Fotos del banco (free-exercise-db, dominio público), copiadas a assets para que la pantalla
// cargue sin red y sin sesión.
const CARDS = [
  { source: require('@/assets/welcome/ex-01.webp'), name: 'Press de banca', dose: '4 × 8' },
  { source: require('@/assets/welcome/ex-02.webp'), name: 'Sentadilla', dose: '5 × 5' },
  { source: require('@/assets/welcome/ex-03.webp'), name: 'Peso muerto', dose: '3 × 5' },
  { source: require('@/assets/welcome/ex-04.webp'), name: 'Jalón al pecho', dose: '4 × 12' },
  { source: require('@/assets/welcome/ex-05.webp'), name: 'Prensa', dose: '4 × 10' },
  { source: require('@/assets/welcome/ex-06.webp'), name: 'Remo en polea', dose: '3 × 12' },
  { source: require('@/assets/welcome/ex-07.webp'), name: 'Swing con pesa rusa', dose: '3 × 15' },
  { source: require('@/assets/welcome/ex-08.webp'), name: 'Dominadas', dose: '4 × 6' },
  { source: require('@/assets/welcome/ex-09.webp'), name: 'Curl de bíceps', dose: '3 × 12' },
  { source: require('@/assets/welcome/ex-10.webp'), name: 'Press inclinado', dose: '4 × 10' },
  { source: require('@/assets/welcome/ex-11.webp'), name: 'Press militar', dose: '4 × 8' },
  { source: require('@/assets/welcome/ex-12.webp'), name: 'Remo con barra', dose: '4 × 10' },
];
const ROWS = 3;
const PER_ROW = CARDS.length / ROWS;

const CARD_WIDTH = 124;
const CARD_GAP = 10;

export default function WelcomeScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scale = width / DESIGN_WIDTH;
  // Alto que ocupa la pared antes de fundirse con el fondo
  const wallHeight = 440 * scale;

  return (
    <View style={styles.root}>
      {/* Pared de tarjetas inclinada; cada fila corrida respecto de la anterior */}
      <View style={[styles.wallClip, { height: wallHeight }]} pointerEvents="none">
        <View style={[styles.wall, { width: width * 1.5, left: -width * 0.25 }]}>
          {Array.from({ length: ROWS }, (_, row) => (
            <View key={row} style={[styles.row, { marginLeft: row % 2 === 0 ? 0 : CARD_WIDTH / 2 }]}>
              {CARDS.slice(row * PER_ROW, (row + 1) * PER_ROW).map((card) => (
                <View key={card.name} style={styles.card}>
                  <Image source={card.source} style={styles.cardImage} contentFit="cover" />
                  <View style={styles.cardLabel}>
                    <Text style={styles.cardName} numberOfLines={1}>
                      {card.name}
                    </Text>
                    <Text style={styles.cardDose}>{card.dose}</Text>
                  </View>
                </View>
              ))}
            </View>
          ))}
        </View>
        {/* Fundido hacia el fondo para que el título se lea limpio */}
        <LinearGradient
          colors={[`${colors.neutral900}00`, colors.neutral900]}
          locations={[0.45, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* Brillo radial detrás del logo; va encima de la pared para teñir su borde (Ellipse 19, 652 px) */}
      <Image
        source={require('@/assets/figma/welcome-glow.svg')}
        style={[styles.glow, { top: 362 * scale, left: (width - 652) / 2 + 0.5 }]}
      />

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

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900, overflow: 'hidden' },
  glow: { position: 'absolute', width: 652, height: 652 },
  wallClip: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  wall: { position: 'absolute', top: -30, gap: CARD_GAP, transform: [{ rotate: '-10deg' }] },
  row: { flexDirection: 'row', gap: CARD_GAP },
  card: {
    width: CARD_WIDTH,
    borderRadius: radii.sm,
    overflow: 'hidden',
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  cardImage: { width: CARD_WIDTH, height: 80 },
  cardLabel: { paddingHorizontal: 10, paddingVertical: 8, gap: 2 },
  cardName: { ...typography.cardTitleSm, color: colors.neutral100 },
  cardDose: { ...typography.meta, color: colors.primary300 },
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
    color: colors.onPrimary,
  },
  titleBlock: { marginTop: 18, width: 259, gap: 8, alignItems: 'center' },
  title: { ...typography.displayXL, color: colors.neutral100 },
  subtitle: { ...typography.bodyLgRegular, color: colors.neutral200, textAlign: 'center' },
  actions: { marginTop: 36, width: '100%', gap: 12 },
}));
