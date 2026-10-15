// Pestañas de la Biblioteca: Guardadas / Creadas / Recientes, con el número de rutinas de cada una.
// Mismos colores que los chips del banco de ejercicios: activo en Primary/100 con texto oscuro.
import { Pressable, Text, View } from 'react-native';

import type { LibraryTab } from '@/services/library.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';

type Props = {
  tabs: { value: LibraryTab; label: string }[];
  active: LibraryTab;
  counts?: Partial<Record<LibraryTab, number>>;
  onChange: (tab: LibraryTab) => void;
};

export function LibraryTabs({ tabs, active, counts, onChange }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {tabs.map((t) => {
        const selected = t.value === active;
        const count = counts?.[t.value];
        return (
          <Pressable
            key={t.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(t.value)}
            style={({ pressed }) => [styles.tab, selected && styles.tabActive, pressed && styles.pressed]}>
            <Text style={[styles.label, selected && styles.labelActive]}>{t.label}</Text>
            {count != null && <Text style={[styles.count, selected && styles.labelActive]}>{count}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', gap: 8, paddingHorizontal: spacing.screenX },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  tabActive: { backgroundColor: colors.primary100, borderColor: 'transparent' },
  pressed: { opacity: 0.8 },
  label: { ...typography.bodyMdMedium, color: colors.neutral100 },
  count: { ...typography.meta, fontSize: 12, color: colors.neutral500 },
  labelActive: { color: colors.onPrimarySoft },
}));
