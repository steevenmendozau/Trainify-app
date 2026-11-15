// Control segmentado para ajustes con pocas opciones (apariencia, idioma, tipo de demostración).
// showLabel={false} cuando la sección ya tiene su título: label sigue sirviendo para lectores de pantalla.
import { Pressable, Text, View } from 'react-native';

import { makeStyles, typography } from '@/theme';
import { radii } from '@/theme/tokens';

type Props<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  showLabel?: boolean;
};

export function SettingSelector<T extends string>({ label, options, value, onChange, showLabel = true }: Props<T>) {
  const styles = useStyles();
  return (
    <View style={styles.wrap}>
      {showLabel && <Text style={styles.label}>{label.toUpperCase()}</Text>}
      <View style={styles.track} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const active = value === o.value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(o.value)}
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
