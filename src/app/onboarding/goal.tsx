// Figma: "Registro" 127:696 — onboarding "¿Cuál es tu objetivo?" (selección múltiple).
// Guarda user_profiles.goals y onboarding_completed_at; alimenta las recomendaciones.
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthScreen } from '@/components/ui/auth-screen';
import { Button } from '@/components/ui/button';
import { ScreenTitle } from '@/components/ui/screen-title';
import { useAuth } from '@/providers/auth-provider';
import { authService } from '@/services/auth.service';
import { GOAL_OPTIONS, profileService, type Goal } from '@/services/profile.service';
import { colors, radii, typography } from '@/theme/tokens';

export default function GoalScreen() {
  const { session, refreshProfile } = useAuth();
  const [selected, setSelected] = useState<Goal[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggle = (goal: Goal) =>
    setSelected((cur) => (cur.includes(goal) ? cur.filter((g) => g !== goal) : [...cur, goal]));

  const onContinue = async () => {
    if (!session) return;
    setError(null);
    setSaving(true);
    try {
      await profileService.completeOnboarding(session.user.id, selected);
      await refreshProfile(); // el layout raíz pasa a la app principal
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthScreen
      // Atrás = cerrar sesión: el usuario todavía no terminó el alta y vuelve a la bienvenida
      onBack={() => authService.signOut()}
      footer={
        <View style={styles.footer}>
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button
            title="Empezar a entrenar"
            onPress={onContinue}
            loading={saving}
            disabled={selected.length === 0}
          />
        </View>
      }>
      <View style={styles.content}>
        <ScreenTitle
          title="¿Cuál es tu objetivo?"
          subtitle="Elige uno o varios, así te recomendamos mejores rutinas."
        />
        <View style={styles.grid} accessibilityRole="list">
          {GOAL_OPTIONS.map((option) => {
            const active = selected.includes(option.value);
            return (
              <Pressable
                key={option.value}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: active }}
                onPress={() => toggle(option.value)}
                style={({ pressed }) => [styles.option, active && styles.optionActive, pressed && styles.pressed]}>
                <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{option.label}</Text>
                {active && (
                  <View style={styles.check}>
                    <Image source={require('@/assets/figma/icon-check.svg')} style={styles.checkIcon} />
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  // En Figma el título arranca a 62 px del botón atrás (AuthScreen deja 68)
  content: { gap: 23, marginTop: -6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  option: {
    width: '48.5%',
    minHeight: 59,
    justifyContent: 'center',
    paddingHorizontal: 15,
    paddingTop: 19,
    paddingBottom: 20,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  optionActive: { backgroundColor: colors.primary100, borderColor: 'transparent' },
  pressed: { opacity: 0.85 },
  optionLabel: { ...typography.bodyMdBold, color: colors.neutral100, paddingRight: 28 },
  optionLabelActive: { color: colors.neutral900 },
  check: {
    position: 'absolute',
    right: 12,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIcon: { width: 13, height: 13 },
  footer: { width: '100%', gap: 16, alignItems: 'center' },
  error: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
});
