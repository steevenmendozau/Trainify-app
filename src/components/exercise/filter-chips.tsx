// Fila horizontal de chips de filtro (RF-05). Selección única por fila: tocar el chip activo lo quita.
// Colores de selección como ui/option-card: fondo Primary/100 con texto oscuro.
import { Image } from 'expo-image';
import { Pressable, ScrollView, Text, View } from 'react-native';

import type { FilterOption } from '@/services/exercise.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';

type Props = {
  label: string;
  options: FilterOption[];
  selected: string | undefined;
  onChange: (value: string | undefined) => void;
};

export function FilterChips({ label, options, selected, onChange }: Props) {
  const styles = useStyles();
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
  const styles = useStyles();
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

/**
 * Chip de acción ("Limpiar filtros"): mismo alto que los filtros para alinear la fila, pero sin
 * relleno, con borde y texto Primary/300 (color de enlace) y una ✕ — se lee como acción, no como filtro.
 */
export function ActionChip({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.chip, styles.actionChip, pressed && styles.pressed]}>
      <Image source={require('@/assets/figma/icon-close.svg')} style={styles.actionIcon} tintColor={colors.primary300} />
      <Text style={[styles.chipText, styles.actionText]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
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
  chipTextActive: { color: colors.onPrimarySoft },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 10,
    backgroundColor: 'transparent',
    borderColor: colors.primary300,
  },
  actionIcon: { width: 12, height: 12 },
  actionText: { color: colors.primary300 },
}));
