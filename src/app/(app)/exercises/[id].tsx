// Detalle de ejercicio (RF-04) — Figma 96:1339: atrás + "Añadir a una rutina", nombre con
// "Pecho • 4×8 • 80kg", demostración con play, "Tu progreso" y "Últimas sesiones" (RF-21).
// Debajo, fuera del frame, la ficha (equipo y nivel) y las instrucciones que exige el RF-04.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProgressCard } from '@/components/exercise/progress-card';
import { SessionHistory } from '@/components/exercise/session-history';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { notify } from '@/lib/notify';
import { useAuth } from '@/providers/auth-provider';
import { exerciseService, type ExerciseDetail, type ExerciseProgress } from '@/services/exercise.service';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

const MAX_CONTENT = 480;

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/exercises'));

// El editor de rutinas es la Fase 4; mientras tanto el botón avisa
const onAddToRoutine = () => notify(strings().common.comingSoon, strings().exercises.addFromEditor);

type Loaded<T> = { key: string; data: T | null; error: string | null };

export default function ExerciseDetailScreen() {
  const { t, lang } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const userId = session!.user.id;

  // Cada resultado guarda la clave (id + reintento) con la que se pidió: si no coincide, está cargando
  const [attempt, setAttempt] = useState(0);
  const key = `${id}#${attempt}`;
  const [detail, setDetail] = useState<Loaded<ExerciseDetail> | null>(null);
  const [progress, setProgress] = useState<Loaded<ExerciseProgress> | null>(null);
  const [playing, setPlaying] = useState(false);

  const current = detail?.key === key ? detail : null;
  const exercise = current?.data ?? null;
  // Si el historial falla, el detalle se muestra igual, sin esas dos secciones
  const history = progress?.key === key ? progress : null;

  useEffect(() => {
    let cancelled = false;
    const fail = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

    exerciseService
      .getExerciseById(id)
      .then((data) => !cancelled && setDetail({ key, data, error: null }))
      .catch((err) => !cancelled && setDetail({ key, data: null, error: fail(err, strings().loadErrors.exercise) }));
    exerciseService
      .getExerciseProgress(userId, id)
      .then((data) => !cancelled && setProgress({ key, data, error: null }))
      .catch((err) => !cancelled && setProgress({ key, data: null, error: fail(err, strings().loadErrors.progress) }));

    return () => {
      cancelled = true;
    };
  }, [id, key, userId]);

  if (!exercise) {
    return (
      <View style={[styles.root, styles.center]}>
        <View style={[styles.back, { top: insets.top + 16 }]}>
          <BackButton onPress={goBack} />
        </View>
        {current?.error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{current.error}</Text>
            <Button title={t.common.retry} variant="ghost" onPress={() => setAttempt((a) => a + 1)} />
          </View>
        ) : (
          <ActivityIndicator color={colors.primary500} />
        )}
      </View>
    );
  }

  // Portada estática (primera foto) y, al pulsar play, la demostración animada
  const poster = exercise.media_urls[0] ?? exercise.thumbnail_url ?? exercise.media_url;
  const canPlay = !!exercise.media_url && exercise.media_url !== poster;
  const media = playing && canPlay ? exercise.media_url : poster;

  // "Pecho • 4×8 • 80kg" con la última sesión; sin historial, "Pecho • Intermedio"
  const last = history?.data?.sessions[0];
  const subtitle = [
    exercise.muscleLabel,
    ...(last ? [last.volume, last.topWeight !== null ? `${Number(last.topWeight)}kg` : null] : [exercise.difficultyLabel]),
  ].filter((s): s is string => !!s);

  return (
    <View style={styles.root}>
      <LinearGradient
        pointerEvents="none"
        colors={[colors.primary500, colors.neutral900]}
        locations={[0.256, 0.999]}
        style={styles.glow}
      />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 }}>
        <View style={styles.content}>
          {/* Atrás + Añadir a una rutina */}
          <View style={styles.headerRow}>
            <BackButton onPress={goBack} />
            <Pressable
              accessibilityRole="button"
              onPress={onAddToRoutine}
              style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
              <View style={styles.addIcon}>
                <Image source={require('@/assets/figma/icon-plus-sm.svg')} style={styles.addIconPlus} />
              </View>
              <Text style={styles.addText}>{t.exercises.addToRoutine}</Text>
            </Pressable>
          </View>

          {/* Nombre y resumen */}
          <View style={styles.titleBlock}>
            {exercise.isCustom && <Text style={styles.overline}>{t.exercises.custom}</Text>}
            <Text style={styles.title} accessibilityRole="header">
              {exercise.name}
            </Text>
            <View style={styles.subtitleRow}>
              {subtitle.map((part, i) => (
                <View key={i} style={styles.subtitlePart}>
                  {i > 0 && <View style={styles.dot} />}
                  <Text style={styles.subtitle}>{part}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Demostración */}
          <Pressable
            accessibilityRole={canPlay ? 'button' : 'image'}
            accessibilityLabel={canPlay ? (playing ? t.exercises.pauseDemo : t.exercises.playDemo) : t.exercises.imageOf(exercise.name)}
            disabled={!canPlay}
            onPress={() => setPlaying((p) => !p)}
            style={styles.media}>
            {media ? (
              <Image
                source={{ uri: media }}
                placeholder={exercise.thumbnail_url ? { uri: exercise.thumbnail_url } : undefined}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                transition={150}
              />
            ) : (
              <Image source={require('@/assets/figma/icon-dumbbell.svg')} style={styles.placeholder} tintColor={colors.neutral500} />
            )}
            {canPlay && !playing && (
              <View style={styles.play}>
                <View style={styles.playBackdrop} />
                <Image source={require('@/assets/figma/icon-play.svg')} style={styles.playIcon} />
              </View>
            )}
          </Pressable>

          {/* Tu progreso */}
          {history && !history.error && <ProgressCard progress={history.data} />}

          {/* Últimas sesiones */}
          {!!history?.data?.sessions.length && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t.exercises.lastSessions}</Text>
              <SessionHistory sessions={history.data.sessions} />
            </View>
          )}

          {/* Cómo se hace (RF-04) */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t.exercises.howTo}</Text>
            {/* Las instrucciones del banco vienen de free-exercise-db y no están traducidas */}
            {lang === 'es' && !exercise.isCustom && exercise.steps.length > 0 && (
              <Text style={styles.translationNote}>{t.exercises.instructionsInEnglish}</Text>
            )}
            <View style={styles.facts}>
              <Fact label={t.exercises.equipmentLabel} value={exercise.equipmentLabel ?? t.exercises.noEquipment} />
              <Fact label={t.exercises.level} value={exercise.difficultyLabel} />
              {!!exercise.secondaryLabel && <Fact label={t.exercises.alsoWorks} value={exercise.secondaryLabel} />}
            </View>
            {exercise.steps.length === 0 ? (
              <Text style={styles.stepText}>{t.exercises.noInstructions}</Text>
            ) : (
              <View style={styles.steps}>
                {exercise.steps.map((step, i) => (
                  <View key={i} style={styles.step}>
                    <Text style={styles.stepNumber}>{i + 1}</Text>
                    <Text style={styles.stepText}>{step}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.fact} accessible accessibilityLabel={strings().exercises.fact(label, value)}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  center: { alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', left: spacing.screenX },
  // Mismo resplandor rojo superior que el detalle de rutina (Figma 210:530)
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 605, opacity: 0.18 },
  content: {
    paddingHorizontal: spacing.screenX,
    gap: 24,
    width: '100%',
    maxWidth: MAX_CONTENT + spacing.screenX * 2,
    alignSelf: 'center',
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.primary500,
  },
  addIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.4,
    borderColor: colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addIconPlus: { width: 10, height: 10 },
  addText: { ...typography.bodySmMedium, fontFamily: fontFamilies.interBold, color: colors.onPrimary },
  pressed: { opacity: 0.85 },
  titleBlock: { gap: 8, marginTop: 8 },
  overline: { ...typography.overline, fontSize: 11, color: colors.primary300 },
  title: { ...typography.titleXL, color: colors.neutral50 },
  subtitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  subtitlePart: { flexDirection: 'row', alignItems: 'center' },
  subtitle: { ...typography.bodyMdMedium, color: colors.neutral100 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.primary500, marginHorizontal: 8 },
  media: {
    width: '100%',
    aspectRatio: 1.9,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: { width: 40, height: 40, opacity: 0.6 },
  play: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  playBackdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 24, backgroundColor: colors.neutral900, opacity: 0.6 },
  playIcon: { width: 22, height: 22, marginLeft: 2 },
  section: { gap: 8 },
  sectionTitle: { fontFamily: fontFamilies.clashSemibold, fontSize: 20, lineHeight: 24, letterSpacing: -0.2, color: colors.neutral50 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, marginBottom: 8 },
  fact: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  factLabel: { ...typography.bodySmRegular, color: colors.neutral500 },
  factValue: { ...typography.bodySmMedium, color: colors.neutral100 },
  steps: { gap: 14, marginTop: 4 },
  step: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  stepNumber: { ...typography.bodyMdBold, color: colors.primary500, width: 18 },
  translationNote: { ...typography.bodySmRegular, color: colors.neutral500 },
  stepText: { ...typography.bodyMdRegular, lineHeight: 21, color: colors.neutral200, flex: 1 },
  errorBox: { gap: 16, padding: spacing.screenX, alignItems: 'center' },
  errorText: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
}));
