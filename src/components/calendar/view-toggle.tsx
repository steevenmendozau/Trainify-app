// Selector Mes / Semana de la Agenda. Misma pista que el selector de apariencia del perfil.
import { Pressable, Text, View } from 'react-native';

import { radii, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

export type CalendarView = 'month' | 'week';

const OPTIONS: CalendarView[] = ['month', 'week'];

export function ViewToggle({ value, onChange }: { value: CalendarView; onChange: (v: CalendarView) => void }) {
  const { t } = useI18n();
  const styles = useStyles();
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {OPTIONS.map((o) => {
        const active = o === value;
        return (
          <Pressable
            key={o}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o)}
            style={[styles.option, active && styles.optionActive]}>
            <Text style={[styles.text, active && styles.textActive]}>{t.agenda[o]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  track: {
    flexDirection: 'row',
    padding: 3,
    gap: 3,
    borderRadius: radii.sm,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  option: { height: 30, paddingHorizontal: 14, borderRadius: radii.xs, alignItems: 'center', justifyContent: 'center' },
  optionActive: { backgroundColor: colors.primary500 },
  text: { ...typography.bodySmMedium, color: colors.neutral400 },
  textActive: { color: colors.onPrimary },
}));
