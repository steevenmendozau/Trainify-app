// Bloque de recomendaciones arriba de "Exclusivo para ti". Reemplaza la frase roja que llevaba cada
// tarjeta ("No entrenaste pecho esta semana"): los motivos se muestran una sola vez, los músculos
// pendientes como etiquetas y el resto (subir de nivel, objetivo, salud, rutinas parecidas) como lista.
// Abajo, en etiquetas neutras, los datos del perfil que se tuvieron en cuenta (edad, lesiones,
// condiciones, días por semana) y, si declaró una condición de salud, el aviso médico.
import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import type { Insights } from '@/services/home.service';
import { radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

export function RecommendationsBlock({ insights }: { insights: Insights }) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  if (insights.muscles.length === 0 && insights.notes.length === 0) return null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Image source={require('@/assets/figma/icon-flame.svg')} style={styles.icon} tintColor={colors.primary500} />
          <Text style={styles.title}>{t.home.insights.title}</Text>
        </View>

        {insights.muscles.length > 0 && (
          <View style={styles.group}>
            <Text style={styles.label}>{t.home.insights.muscles}</Text>
            <View style={styles.chips}>
              {insights.muscles.map((m) => (
                <View key={m} style={styles.chip}>
                  <Text style={styles.chipText}>{m}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {insights.notes.map((note) => (
          <View key={note} style={styles.note}>
            <View style={styles.dot} />
            <Text style={styles.noteText}>{note}</Text>
          </View>
        ))}

        {insights.considered.length > 0 && (
          <View style={[styles.group, styles.divider]}>
            <Text style={styles.label}>{t.home.insights.considered}</Text>
            <View style={styles.chips}>
              {insights.considered.map((c) => (
                <View key={c} style={styles.chipNeutral}>
                  <Text style={styles.chipNeutralText}>{c}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {insights.medical && <Text style={styles.medical}>{t.home.insights.medical}</Text>}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrapper: { paddingHorizontal: spacing.screenX },
  card: {
    gap: 12,
    padding: 16,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 18, height: 18 },
  title: { ...typography.bodyMdBold, color: colors.neutral50 },
  group: { gap: 8 },
  label: { ...typography.bodySmMedium, color: colors.neutral400 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 99,
    backgroundColor: colors.primary100,
    borderWidth: 1,
    borderColor: colors.primary500,
  },
  chipText: { ...typography.bodySmMedium, color: colors.onPrimarySoft },
  divider: { paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.borderSubtle },
  chipNeutral: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 99,
    backgroundColor: colors.neutral700,
  },
  chipNeutralText: { ...typography.bodySmRegular, color: colors.neutral200 },
  medical: { ...typography.bodySmRegular, fontSize: 11, lineHeight: 15, color: colors.neutral500 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary500 },
  noteText: { ...typography.bodySmRegular, color: colors.neutral400, flex: 1 },
}));
