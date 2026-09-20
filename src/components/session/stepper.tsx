// Control −/+ de peso o repeticiones (Figma 102:2043): botones de 30 px, valor Clash 16 y unidad.
// Debajo, el valor de la sesión anterior ("ant. 77.5kg").
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontFamilies, typography } from '@/theme/tokens';

type Props = {
  value: number | null;
  unit: string;
  step: number;
  min?: number;
  label: string;
  previous?: string | null;
  disabled?: boolean;
  onChange: (value: number) => void;
};

export function Stepper({ value, unit, step, min = 0, label, previous, disabled, onChange }: Props) {
  const current = value ?? 0;
  const change = (delta: number) => onChange(Math.max(min, Math.round((current + delta) * 100) / 100));

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Bajar ${label}`}
          disabled={disabled}
          onPress={() => change(-step)}
          style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}>
          <Image source={require('@/assets/figma/icon-minus.svg')} style={styles.icon} />
        </Pressable>
        <View style={styles.valueBox} accessible accessibilityLabel={`${label}: ${current} ${unit}`}>
          <Text style={styles.value}>{value ?? '—'}</Text>
          <Text style={styles.unit}>{unit}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Subir ${label}`}
          disabled={disabled}
          onPress={() => change(step)}
          style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}>
          <Image source={require('@/assets/figma/icon-plus-sm.svg')} style={styles.icon} />
        </Pressable>
      </View>
      <Text style={styles.previous}>{previous ?? ' '}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  button: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.neutral700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  icon: { width: 12, height: 12 },
  valueBox: { flexDirection: 'row', alignItems: 'center', gap: 2, minWidth: 54, justifyContent: 'center' },
  value: { fontFamily: fontFamilies.clashSemibold, fontSize: 16, lineHeight: 20, letterSpacing: -0.16, color: colors.neutral50 },
  unit: { ...typography.bodySmRegular, fontSize: 11, color: 'rgba(244,244,245,0.56)' },
  previous: { ...typography.bodySmMedium, fontSize: 12, letterSpacing: 0.24, color: colors.neutral500 },
});
