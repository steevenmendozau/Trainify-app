// Fila de serie en la sesión (Figma 102:2040): número, peso, repeticiones y botón de completar.
import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import type { PlannedSet } from '@/services/session.service';
import { radii, typography } from '@/theme/tokens';

import { Stepper } from './stepper';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Props = {
  set: PlannedSet;
  busy?: boolean;
  onChange: (patch: Partial<PlannedSet>) => void;
  onToggleDone: () => void;
};

// Incrementos habituales en gimnasio
const WEIGHT_STEP = 2.5;

export function SetRow({ set, busy, onChange, onToggleDone }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const isTimed = set.reps === null && set.durationSec !== null;

  return (
    <View style={[styles.row, set.done && styles.rowDone]}>
      <Text style={styles.index}>{set.setNumber}</Text>

      <Stepper
        label={t.session.weightLabel}
        unit="kg"
        step={WEIGHT_STEP}
        value={set.weightKg}
        disabled={set.done}
        previous={set.previous?.weightKg != null ? t.session.previous(`${set.previous.weightKg}kg`) : null}
        onChange={(weightKg) => onChange({ weightKg })}
      />

      <Stepper
        label={isTimed ? t.session.secondsLabel : t.session.repsLabel}
        unit={isTimed ? 's' : 'reps'}
        step={isTimed ? 5 : 1}
        min={1}
        value={isTimed ? set.durationSec : set.reps}
        disabled={set.done}
        previous={set.previous?.reps != null ? t.session.previous(String(set.previous.reps)) : null}
        onChange={(v) => onChange(isTimed ? { durationSec: v } : { reps: v })}
      />

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: set.done, busy }}
        accessibilityLabel={t.session.setLabel(set.setNumber, set.done)}
        disabled={busy}
        onPress={onToggleDone}
        style={({ pressed }) => [styles.check, set.done && styles.checkDone, pressed && styles.pressed]}>
        {busy ? (
          <ActivityIndicator size="small" color={colors.neutral50} />
        ) : (
          <Image
            source={require('@/assets/figma/icon-check-sm.svg')}
            style={styles.checkIcon}
            tintColor={set.done ? colors.onPrimary : colors.neutral50}
          />
        )}
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    backgroundColor: colors.neutral800,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowDone: { opacity: 0.72 },
  index: { ...typography.bodySmRegular, fontFamily: 'Inter_700Bold', width: 20, textAlign: 'center', color: colors.neutral400 },
  check: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    backgroundColor: colors.borderGhost,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: colors.primary500 },
  checkIcon: { width: 12, height: 12 },
  pressed: { opacity: 0.7 },
}));
