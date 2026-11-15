// Contenedor común de Login / Registro / Objetivo:
// fondo Neutral/900 + degradado superior (Figma: 362 px, 18 % opacidad, 206.6°, #FF5649 → #050505),
// botón atrás, scroll y ajuste con el teclado.
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme/tokens';

import { BackButton } from './back-button';
import { ProgressBar } from './progress-bar';
import { makeStyles, useTheme } from '@/theme';

type Props = {
  children: ReactNode;
  /** Contenido anclado abajo (botones sociales, enlace a la otra pantalla…) */
  footer?: ReactNode;
  showBack?: boolean;
  /** Acción del botón atrás; por defecto vuelve a la pantalla anterior */
  onBack?: () => void;
  /** Barra de progreso del onboarding junto al botón atrás */
  progress?: { step: number; total: number };
  /** Separación entre el encabezado y el contenido (Figma: 68 en auth, 62 en onboarding) */
  bodyOffset?: number;
};

export function AuthScreen({ children, footer, showBack = true, onBack, progress, bodyOffset = 68 }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <LinearGradient
        pointerEvents="none"
        colors={[colors.glow, colors.neutral900]}
        locations={[0.16, 0.83]}
        // linear-gradient(206.59deg) de CSS sobre la caja 375×362: la línea del degradado mide
        // W·|sen θ| + H·|cos θ| ≈ 491.6 px y pasa por el centro → extremos fuera de la caja
        start={{ x: 0.793, y: -0.107 }}
        end={{ x: 0.207, y: 1.107 }}
        style={styles.glow}
      />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 16, paddingBottom: Math.max(insets.bottom, 16) + 8 },
          ]}>
          <View style={styles.header}>
            {showBack && <BackButton onPress={onBack} size={progress ? 'lg' : 'md'} />}
            {progress && <ProgressBar {...progress} />}
          </View>
          <View style={{ marginTop: bodyOffset }}>{children}</View>
          <View style={styles.spacer} />
          {footer && <View style={styles.footer}>{footer}</View>}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  flex: { flex: 1 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 362, opacity: 0.18 },
  content: { flexGrow: 1, paddingHorizontal: spacing.screenX },
  header: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 16 },
  spacer: { flexGrow: 1, minHeight: 32 },
  footer: { gap: 33, alignItems: 'center' },
}));
