// Sugerencia de carga del reproductor (RF-26): "Sugerencia para hoy · 42.5 kg (+2.5)".
// "Aplicar" la copia a las series que faltan; la decisión final sigue siendo del usuario,
// que puede cambiar cada serie con los botones − / + como siempre.
import { Pressable, Text, View } from 'react-native';

import type { LoadSuggestion } from '@/services/session.service';
import { fontFamilies, makeStyles, typography } from '@/theme';
import { radii } from '@/theme/tokens';
import { useI18n } from '@/i18n';

type Props = {
  suggestion: LoadSuggestion;
  applied: boolean;
  onApply: () => void;
};

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ''));

export function LoadSuggestionCard({ suggestion, applied, onApply }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const delta = suggestion.suggested - suggestion.current;
  const unit = suggestion.kind === 'weight' ? 'kg' : 'reps';
  const sign = delta > 0 ? '+' : '−';
  const value = `${fmt(suggestion.suggested)} ${unit}`;
  const change = `${sign}${fmt(Math.abs(delta))}`;

  return (
    <View style={styles.card} accessible accessibilityLabel={t.session.suggestionLabel(value, suggestion.reason)}>
      <View style={styles.texts}>
        <Text style={styles.overline}>{t.session.suggestionTitle}</Text>
        <Text style={styles.value}>
          {value} <Text style={styles.change}>({change})</Text>
        </Text>
        <Text style={styles.reason}>{suggestion.reason}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: applied }}
        disabled={applied}
        onPress={onApply}
        style={({ pressed }) => [styles.button, applied && styles.buttonApplied, pressed && styles.pressed]}>
        <Text style={[styles.buttonText, applied && styles.buttonTextApplied]}>{applied ? t.session.applied : t.session.apply}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radii.sm,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  texts: { flex: 1, gap: 2 },
  overline: { ...typography.overline, fontSize: 10, color: colors.primary300 },
  value: { ...typography.cardTitleSm, color: colors.neutral50 },
  change: { ...typography.bodySmMedium, color: colors.neutral400 },
  reason: { ...typography.bodySmRegular, color: colors.neutral400 },
  button: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary500,
  },
  buttonApplied: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.borderGhost },
  pressed: { opacity: 0.85 },
  buttonText: { ...typography.bodySmMedium, fontFamily: fontFamilies.interBold, color: colors.onPrimary },
  buttonTextApplied: { color: colors.neutral400 },
}));
