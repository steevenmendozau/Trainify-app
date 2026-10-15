// Selector de apariencia: Sistema / Claro / Oscuro. Se guarda en el dispositivo.
import { Pressable, Text, View } from 'react-native';

import { makeStyles, typography, useTheme, type ThemePreference } from '@/theme';
import { radii } from '@/theme/tokens';

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
];

export function ThemeSelector() {
  const styles = useStyles();
  const { preference, setPreference } = useTheme();
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>APARIENCIA</Text>
      <View style={styles.track} accessibilityRole="radiogroup" accessibilityLabel="Apariencia">
        {OPTIONS.map((o) => {
          const active = preference === o.value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => setPreference(o.value)}
              style={[styles.option, active && styles.optionActive]}>
              <Text style={[styles.optionText, active && styles.optionTextActive]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { gap: 8 },
  label: { ...typography.overline, fontSize: 11, color: colors.neutral500 },
  track: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
    borderRadius: radii.md,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  option: { flex: 1, height: 36, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  optionActive: { backgroundColor: colors.primary500 },
  optionText: { ...typography.bodyMdMedium, color: colors.neutral400 },
  optionTextActive: { color: colors.onPrimary },
}));
