// "Cómo te fue": resultado de las sesiones completadas el día seleccionado en la Agenda.
// Cada sesión muestra duración, series, volumen y la sensación con la que se valoró; al tocarla
// se abre su resumen.
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import type { SessionResult } from '@/services/calendar.service';
import { radii, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

export function DayResult({ results, onOpen }: { results: SessionResult[]; onOpen: (sessionId: string) => void }) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <View style={styles.card}>
      <Text style={styles.overline}>{t.agenda.dayResult}</Text>
      {results.map((r, i) => (
        <Pressable
          key={r.sessionId}
          accessibilityRole="button"
          accessibilityLabel={t.agenda.openSummary(r.playlistName)}
          onPress={() => onOpen(r.sessionId)}
          style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && styles.pressed]}>
          <View style={styles.texts}>
            <Text style={styles.name} numberOfLines={1}>
              {r.playlistName}
            </Text>
            <Text style={styles.meta}>{t.agenda.dayTotals(r.minutes, r.sets, r.volume)}</Text>
            <Text style={[styles.feeling, !r.feeling && styles.feelingMissing]}>
              {r.feeling ? t.agenda.feltLike(t.session.feelings[r.feeling].label) : t.agenda.notRated}
            </Text>
          </View>
          <Image
            source={require('@/assets/figma/icon-chevron.svg')}
            style={styles.chevron}
            tintColor={colors.neutral400}
          />
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    padding: 16,
    gap: 4,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  overline: { ...typography.overline, fontSize: 11, color: colors.neutral500, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  divider: { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
  pressed: { opacity: 0.8 },
  texts: { flex: 1, gap: 3 },
  name: { ...typography.bodyMdBold, color: colors.neutral50 },
  meta: { ...typography.bodySmRegular, color: colors.neutral400 },
  feeling: { ...typography.bodySmMedium, color: colors.primary300 },
  feelingMissing: { color: colors.neutral500 },
  // icon-chevron apunta a la izquierda (botón atrás): se gira para "abrir"
  chevron: { width: 16, height: 16, transform: [{ rotate: '180deg' }] },
}));
