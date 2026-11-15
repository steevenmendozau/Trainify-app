// "Tus logros": racha, récords personales y logros desbloqueados. Se abre desde el perfil y tocando
// la racha del Home. El resumen de la semana y las últimas 8 semanas están en la Agenda.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StreakCards } from '@/components/progress/progress-summary';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import {
  achievements,
  progressService,
  shortDay,
  unlockedCount,
  type Achievement,
  type ProgressData,
} from '@/services/progress.service';
import { fontFamilies, makeStyles, spacing, typography, useTheme } from '@/theme';
import { radii } from '@/theme/tokens';
import { currentLocale, strings, useI18n } from '@/i18n';

const formatNumber = (n: number) => new Intl.NumberFormat(currentLocale()).format(Math.round(n));

export default function ProgressScreen() {
  const { t, lang } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<ProgressData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Al volver de entrenar, los números ya están al día
  useFocusEffect(
    useCallback(() => {
      let current = true;
      progressService
        .load()
        .then((d) => {
          if (!current) return;
          setData(d);
          setError(null);
        })
        .catch((err) => current && setError(err instanceof Error ? err.message : strings().loadErrors.progress));
      return () => {
        current = false;
      };
    }, []),
  );

  if (!data) {
    return (
      <View style={[styles.root, styles.center, { paddingTop: insets.top }]}>
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title={t.common.back} variant="ghost" onPress={() => router.back()} />
          </View>
        ) : (
          <ActivityIndicator color={colors.primary500} />
        )}
      </View>
    );
  }

  const { records, streak } = data;
  const list = achievements(data);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 }]}>
        <BackButton />
        <Text style={styles.title} accessibilityRole="header">
          {t.progress.achievementsTitle}
        </Text>
        <Text style={styles.subtitle}>{t.progress.unlockedSummary(unlockedCount(list), list.length)}</Text>

        <StreakCards streak={streak} />

        {records.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.overline}>{t.progress.records}</Text>
            {records.map((r) => (
              <Pressable
                key={`${r.exercise_id}-${r.day}`}
                accessibilityRole="button"
                onPress={() => router.push(`/exercises/${r.exercise_id}`)}
                style={({ pressed }) => [styles.record, pressed && styles.pressed]}>
                <View style={styles.flex}>
                  <Text style={styles.recordName} numberOfLines={1}>
                    {lang === 'es' ? (r.name_es ?? r.name) : r.name}
                  </Text>
                  <Text style={styles.muted}>
                    {t.progress.before(shortDay(r.day), formatNumber(r.previous_kg))}
                  </Text>
                </View>
                <Text style={styles.recordValue}>{r.weight_kg} kg</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.grid}>
          {list.map((a) => (
            <AchievementTile key={a.id} achievement={a} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function AchievementTile({ achievement: a }: { achievement: Achievement }) {
  const { t } = useI18n();
  const styles = useStyles();
  const ratio = a.current / a.target;
  return (
    <View
      style={[styles.tile, a.unlocked && styles.tileUnlocked]}
      accessible
      accessibilityLabel={t.progress.achievementLabel(a.title, a.description, a.unlocked ? t.progress.unlocked : t.progress.unlockedOf(a.current, a.target))}>
      <View style={[styles.medal, a.unlocked && styles.medalUnlocked]}>
        <Text style={[styles.medalText, a.unlocked && styles.medalTextUnlocked]}>{a.unlocked ? '★' : '☆'}</Text>
      </View>
      <Text style={styles.tileTitle} numberOfLines={1}>
        {a.title}
      </Text>
      <Text style={styles.tileDescription} numberOfLines={2}>
        {a.description}
      </Text>
      {!a.unlocked && (
        <>
          <View style={styles.tileBar}>
            <View style={[styles.barFill, { width: `${ratio * 100}%` }]} />
          </View>
          <Text style={styles.tileProgress}>
            {t.progress.unlockedOf(a.current, a.target)}
          </Text>
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: spacing.screenX, gap: 14 },
  title: { ...typography.titleXL, color: colors.neutral50, marginTop: 8 },
  errorBox: { gap: 16, padding: spacing.screenX, alignItems: 'center' },
  errorText: { ...typography.bodyMdRegular, color: colors.primary300, textAlign: 'center' },
  card: {
    padding: 16,
    gap: 10,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  overline: { ...typography.overline, fontSize: 11, color: colors.neutral500 },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: colors.primary500 },
  muted: { ...typography.bodySmRegular, color: colors.neutral500 },
  record: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  pressed: { opacity: 0.8 },
  flex: { flex: 1 },
  recordName: { ...typography.bodyMdBold, color: colors.neutral50 },
  recordValue: { fontFamily: fontFamilies.geistSemiBold, fontSize: 18, color: colors.primary500 },
  subtitle: { ...typography.bodyMdRegular, color: colors.neutral400, marginTop: -6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  tile: {
    width: '47.5%',
    flexGrow: 1,
    padding: 14,
    gap: 4,
    borderRadius: radii.md,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  tileUnlocked: { borderColor: colors.primary300 },
  medal: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral700,
    marginBottom: 6,
  },
  medalUnlocked: { backgroundColor: colors.primary500 },
  medalText: { fontSize: 18, color: colors.neutral500 },
  medalTextUnlocked: { color: colors.onPrimary },
  tileTitle: { ...typography.bodyMdBold, color: colors.neutral50 },
  tileDescription: { ...typography.bodySmRegular, color: colors.neutral400, minHeight: 32 },
  tileBar: { height: 4, borderRadius: 2, backgroundColor: colors.neutral700, overflow: 'hidden', marginTop: 6 },
  tileProgress: { ...typography.meta, fontSize: 11, color: colors.neutral500 },
}));
