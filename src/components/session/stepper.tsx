// Control −/+ de peso o repeticiones (Figma 102:2043): botones de 30 px, valor Clash 16 y unidad.
// Debajo, el valor de la sesión anterior ("ant. 77.5kg").
// Ocupa su columna (flex: 1) y se centra en ella; SetRowHeader usa las mismas columnas.
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { fontFamilies, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

// Mínimo del control: 30 + 4 + 46 + 4 + 30 = 114 px, entra dos veces en un iPhone de 375 px
const BUTTON = 30;
const VALUE_WIDTH = 46;
const GAP = 4;

type Props = {
  value: number | null;
  unit: string;
  step: number;
  min?: number;
  label: string;
  /** undefined: sin línea "ant."; null: línea vacía para alinear con la otra columna */
  previous?: string | null;
  disabled?: boolean;
  onChange: (value: number) => void;
};

export function Stepper({ value, unit, step, min = 0, label, previous, disabled, onChange }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const current = value ?? 0;
  const change = (delta: number) => onChange(Math.max(min, Math.round((current + delta) * 100) / 100));

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.session.decrease(label)}
          disabled={disabled}
          onPress={() => change(-step)}
          style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}>
          <Image source={require('@/assets/figma/icon-minus.svg')} style={styles.icon} tintColor={colors.neutral50} />
        </Pressable>
        <View style={styles.valueBox} accessible accessibilityLabel={t.session.stepperValue(label, String(current), unit)}>
          <Text style={styles.value}>{value ?? '—'}</Text>
          <Text style={styles.unit}>{unit}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.session.increase(label)}
          disabled={disabled}
          onPress={() => change(step)}
          style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}>
          <Image source={require('@/assets/figma/icon-plus-sm.svg')} style={styles.icon} tintColor={colors.neutral50} />
        </Pressable>
      </View>
      {previous !== undefined && <Text style={styles.previous}>{previous ?? ' '}</Text>}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, alignItems: 'center', gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: GAP },
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    backgroundColor: colors.neutral700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  icon: { width: 12, height: 12 },
  valueBox: { flexDirection: 'row', alignItems: 'center', gap: 2, width: VALUE_WIDTH, justifyContent: 'center' },
  value: { fontFamily: fontFamilies.clashSemibold, fontSize: 16, lineHeight: 20, letterSpacing: -0.16, color: colors.neutral50 },
  unit: { ...typography.bodySmRegular, fontSize: 11, color: colors.neutral400 },
  previous: { ...typography.bodySmMedium, fontSize: 12, letterSpacing: 0.24, color: colors.neutral500 },
}));
