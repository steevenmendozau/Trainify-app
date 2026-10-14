// Fila horizontal de chips de filtro (RF-05). Selección única por fila: tocar el chip activo lo quita.
// Colores de selección como ui/option-card: fondo Primary/100 con texto oscuro.
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { FilterOption } from '@/services/exercise.service';
import { colors, spacing, typography } from '@/theme/tokens';

type Props = {
  label: string;
  options: FilterOption[];
  selected: string | undefined;
  onChange: (value: string | undefined) => void;
};

export function FilterChips({ label, options, selected, onChange }: Props) {
  if (options.length === 0) return null;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.row}>
        {options.map((o) => (
          <Chip
            key={o.value}
            label={o.label}
            active={o.value === selected}
            onPress={() => onChange(o.value === selected ? undefined : o.value)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && styles.pressed]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  label: { ...typography.overline, fontSize: 11, color: colors.neutral500, paddingHorizontal: spacing.screenX },
  row: { paddingHorizontal: spacing.screenX, gap: 8 },
  chip: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    justifyContent: 'center',
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  chipActive: { backgroundColor: colors.primary100, borderColor: 'transparent' },
  pressed: { opacity: 0.8 },
  chipText: { ...typography.bodySmMedium, color: colors.neutral100 },
  chipTextActive: { color: colors.neutral900 },
});
