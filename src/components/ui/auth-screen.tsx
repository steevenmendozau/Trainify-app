// Contenedor común de Login / Registro / Objetivo:
// fondo Neutral/900 + degradado superior (Figma: 362 px, 18 % opacidad, 206.6°, #FF5649 → #050505),
// botón atrás, scroll y ajuste con el teclado.
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme/tokens';

import { BackButton } from './back-button';

type Props = {
  children: ReactNode;
  /** Contenido anclado abajo (botones sociales, enlace a la otra pantalla…) */
  footer?: ReactNode;
  showBack?: boolean;
  /** Acción del botón atrás; por defecto vuelve a la pantalla anterior */
  onBack?: () => void;
};

export function AuthScreen({ children, footer, showBack = true, onBack }: Props) {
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
          <View style={styles.header}>{showBack && <BackButton onPress={onBack} />}</View>
          <View style={styles.body}>{children}</View>
          <View style={styles.spacer} />
          {footer && <View style={styles.footer}>{footer}</View>}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  flex: { flex: 1 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 362, opacity: 0.18 },
  content: { flexGrow: 1, paddingHorizontal: spacing.screenX },
  header: { height: 32 },
  // Figma: el contenido arranca ~68 px debajo del botón atrás
  body: { marginTop: 68 },
  spacer: { flexGrow: 1, minHeight: 32 },
  footer: { gap: 33, alignItems: 'center' },
});
