// Plantilla de cada paso del onboarding (basada en Figma 127:696 "¿Cuál es tu objetivo?"):
// botón atrás + barra de progreso, título/subtítulo, contenido y botón principal abajo.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AuthScreen } from '@/components/ui/auth-screen';
import { Button } from '@/components/ui/button';
import { ScreenTitle } from '@/components/ui/screen-title';
import { ONBOARDING_STEPS, type OnboardingStep as Step } from '@/providers/onboarding-provider';
import { authService } from '@/services/auth.service';
import { typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

type Props = {
  step: Step;
  title: string;
  subtitle: string;
  children: ReactNode;
  canContinue: boolean;
  /** Por defecto avanza al siguiente paso */
  onContinue?: () => void;
  continueLabel?: string;
  loading?: boolean;
  error?: string | null;
  /** Muestra "Omitir por ahora" (pasos opcionales) */
  onSkip?: () => void;
};

export function OnboardingStep({
  step,
  title,
  subtitle,
  children,
  canContinue,
  onContinue,
  continueLabel,
  loading,
  error,
  onSkip,
}: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const index = ONBOARDING_STEPS.indexOf(step);
  const next = ONBOARDING_STEPS[index + 1];

  return (
    <AuthScreen
      progress={{ step: index + 1, total: ONBOARDING_STEPS.length }}
      bodyOffset={62}
      // En el primer paso "atrás" cierra sesión (el alta no terminó) y vuelve a la bienvenida
      onBack={index === 0 ? () => authService.signOut() : () => router.back()}
      footer={
        <View style={styles.footer}>
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button
            title={continueLabel ?? t.common.continue}
            disabled={!canContinue}
            loading={loading}
            onPress={onContinue ?? (() => next && router.push(`/onboarding/${next}`))}
          />
          {onSkip && (
            <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={8}>
              <Text style={styles.skip}>{t.common.skip}</Text>
            </Pressable>
          )}
        </View>
      }>
      <View style={styles.content}>
        <ScreenTitle title={title} subtitle={subtitle} />
        {children}
      </View>
    </AuthScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  content: { gap: 23 },
  footer: { width: '100%', gap: 16, alignItems: 'center' },
  error: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
  skip: { ...typography.bodyMdMedium, color: colors.neutral400 },
}));
