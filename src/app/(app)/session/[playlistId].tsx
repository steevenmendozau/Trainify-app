// Modo reproducción — Figma 102:1797 (CU-10: RF-11 reproducir, RF-12 navegar, RF-21 ajustar, RF-22 descanso).
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseDemo } from '@/components/exercise/exercise-demo';
import { SegmentedProgress } from '@/components/session/segmented-progress';
import { LoadSuggestionCard } from '@/components/session/load-suggestion-card';
import { useAuth } from '@/providers/auth-provider';
import { RpeSheet } from '@/components/session/rpe-sheet';
import { SetRow, SetRowHeader } from '@/components/session/set-row';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { muscleLabel } from '@/lib/labels';
import { notify } from '@/lib/notify';
import { injuriesAffecting, injuryLabel } from '@/services/profile.service';
import { sessionService, type ActiveSession, type PlannedSet, type SessionFeedback } from '@/services/session.service';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

// Fuera del componente porque el React Compiler marca Date.now() como llamada impura en el render,
// aunque aquí solo se usa dentro del manejador del check
const nowMs = () => Date.now();

export default function SessionScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const { playlistId } = useLocalSearchParams<{ playlistId: string }>();
  const insets = useSafeAreaInsets();

  const [session, setSession] = useState<ActiveSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [busySet, setBusySet] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);
  // Valoración de esfuerzo (RF-25): se pide al tocar "Terminar", antes de cerrar la sesión
  const [askingRpe, setAskingRpe] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  // Ejercicios (por itemId) en los que ya se aplicó la sugerencia de carga
  const [applied, setApplied] = useState<string[]>([]);
  const { profile } = useAuth();
  // Momento en que se completó la última serie: sirve para medir el descanso real (RF-22)
  const lastDoneAt = useRef<number | null>(null);

  useEffect(() => {
    sessionService
      .startOrResume(playlistId)
      .then((s) => {
        setSession(s);
        // Retomar en el primer ejercicio con series pendientes
        const pending = s.exercises.findIndex((e) => e.sets.some((set) => !set.done));
        setIndex(pending === -1 ? s.exercises.length - 1 : pending);
      })
      .catch((err) => setError(err instanceof Error ? err.message : strings().session.startError));
  }, [playlistId]);

  const exercise = session?.exercises[index];

  const updateSet = useCallback(
    (setNumber: number, patch: Partial<PlannedSet>) => {
      setSession((s) => {
        if (!s) return s;
        const exercises = s.exercises.map((e, i) =>
          i !== index ? e : { ...e, sets: e.sets.map((set) => (set.setNumber === setNumber ? { ...set, ...patch } : set)) },
        );
        return { ...s, exercises };
      });
    },
    [index],
  );

  // Copia la carga sugerida a las series que faltan del ejercicio actual
  const applySuggestion = () => {
    const suggestion = exercise?.suggestion;
    if (!exercise || !suggestion) return;
    const patch: Partial<PlannedSet> =
      suggestion.kind === 'weight' ? { weightKg: suggestion.suggested } : { reps: suggestion.suggested };
    for (const set of exercise.sets) if (!set.done) updateSet(set.setNumber, patch);
    setApplied((list) => [...list, exercise.itemId]);
  };

  const onToggleDone = async (set: PlannedSet) => {
    if (!session || !exercise) return;
    setBusySet(set.setNumber);
    try {
      if (set.done) {
        await sessionService.undoSet(session.sessionId, exercise, set);
        updateSet(set.setNumber, { done: false });
      } else {
        await sessionService.completeSet(session.sessionId, exercise, set);
        updateSet(set.setNumber, { done: true });
        // Descanso real = tiempo desde la serie anterior menos el trabajo estimado
        const now = nowMs();
        if (lastDoneAt.current) {
          const work = set.durationSec ?? (set.reps ?? 10) * 3;
          await sessionService.logRest(session.sessionId, exercise, (now - lastDoneAt.current) / 1000 - work);
        }
        lastDoneAt.current = now;
      }
    } catch (err) {
      notify(t.common.oops, err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setBusySet(null);
    }
  };

  const addSet = () => {
    if (!exercise) return;
    const last = exercise.sets.at(-1);
    setSession((s) =>
      !s
        ? s
        : {
            ...s,
            exercises: s.exercises.map((e, i) =>
              i !== index
                ? e
                : {
                    ...e,
                    sets: [
                      ...e.sets,
                      {
                        setNumber: (last?.setNumber ?? 0) + 1,
                        weightKg: last?.weightKg ?? null,
                        reps: last?.reps ?? null,
                        durationSec: last?.durationSec ?? null,
                        done: false,
                        previous: null,
                      },
                    ],
                  },
            ),
          },
    );
  };

  // Quita una serie pendiente del ejercicio actual. No se renumeran las demás: el número de serie
  // es la clave con la que se guarda cada serie completada en session_set_logs.
  const deleteSet = (setNumber: number) => {
    setSession((s) =>
      !s
        ? s
        : {
            ...s,
            exercises: s.exercises.map((e, i) =>
              i !== index ? e : { ...e, sets: e.sets.filter((set) => set.setNumber !== setNumber) },
            ),
          },
    );
  };

  const onFinish = async (feedback?: SessionFeedback) => {
    if (!session) return;
    setFinishing(true);
    setFinishError(null);
    try {
      await sessionService.finish(session.sessionId, 'COMPLETED', feedback);
      setAskingRpe(false);
      router.replace(`/summary/${session.sessionId}`);
    } catch (err) {
      setFinishError(err instanceof Error ? err.message : t.common.genericError);
      setFinishing(false);
    }
  };

  if (!session || !exercise) {
    return (
      <View style={[styles.root, styles.center]}>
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

  const isLast = index === session.exercises.length - 1;
  const allDone = exercise.sets.every((s) => s.done);
  // Lesiones declaradas en el perfil que este ejercicio carga
  const cautions = injuriesAffecting(profile?.injuries ?? [], exercise.muscleGroup);

  return (
    <View style={styles.root}>
      <LinearGradient
        pointerEvents="none"
        colors={[colors.primary500, colors.neutral900]}
        locations={[0.256, 0.999]}
        style={styles.glow}
      />

      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.headerRow}>
          <BackButton onPress={() => router.back()} />
          <View style={styles.headerCenter}>
            <Text style={styles.overline}>{t.session.inSession}</Text>
            <Text style={styles.playlistName} numberOfLines={1}>
              {session.playlistName}
            </Text>
          </View>
          <Text style={styles.counter}>
            {index + 1}/{String(session.exercises.length).padStart(2, '0')}
          </Text>
        </View>
        <SegmentedProgress total={session.exercises.length} current={index} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 110 }]}>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{exercise.name}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.meta}>{muscleLabel(exercise.muscleGroup)}</Text>
            <View style={styles.dot} />
            <Text style={styles.meta}>
              {exercise.sets.length}×{exercise.sets[0]?.reps ?? `${exercise.sets[0]?.durationSec}s`}
              {exercise.sets[0]?.weightKg ? ` · ${exercise.sets[0].weightKg}kg` : ''}
            </Text>
          </View>
        </View>

        {cautions.length > 0 && (
          <View style={styles.caution} accessibilityRole="alert">
            <Text style={styles.cautionText}>
              {t.session.caution(cautions.map((c) => injuryLabel(c).toLowerCase()).join(` ${t.session.and} `))}
            </Text>
          </View>
        )}

        {exercise.suggestion && !allDone && (
          <LoadSuggestionCard
            suggestion={exercise.suggestion}
            applied={applied.includes(exercise.itemId)}
            onApply={applySuggestion}
          />
        )}

        {/* Demostración: WebP animado del banco, o la foto, secuencia o video de un ejercicio propio */}
        <View style={styles.media}>
          <ExerciseDemo
            key={exercise.itemId}
            mediaUrl={exercise.mediaUrl}
            frames={exercise.frames}
            poster={exercise.poster}
            playing
          />
        </View>

        <View style={styles.table}>
          <SetRowHeader set={t.session.set} weight={t.session.weight} reps={t.session.reps} />

          {exercise.sets.map((set, i) => (
            <SetRow
              key={set.setNumber}
              set={set}
              position={i + 1}
              busy={busySet === set.setNumber}
              onChange={(patch) => updateSet(set.setNumber, patch)}
              onToggleDone={() => onToggleDone(set)}
              showPrevious={exercise.sets.some((s) => s.previous != null)}
              onDelete={exercise.sets.length > 1 ? () => deleteSet(set.setNumber) : undefined}
            />
          ))}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.session.addSet}
            onPress={addSet}
            style={({ pressed }) => [styles.addSet, pressed && styles.pressed]}>
            <Image source={require('@/assets/figma/icon-plus-md.svg')} style={styles.addIcon} tintColor={colors.neutral50} />
            <Text style={styles.addText}>{t.session.addSet}</Text>
          </Pressable>

          {exercise.suggestedRestSec != null && (
            <Text style={styles.restHint}>
              {t.session.usualRest(exercise.suggestedRestSec, exercise.restSec)}
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Navegación entre ejercicios */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.session.previousExercise}
          disabled={index === 0}
          onPress={() => setIndex((i) => Math.max(0, i - 1))}
          style={({ pressed }) => [styles.prev, index === 0 && styles.disabled, pressed && styles.pressed]}>
          <Image source={require('@/assets/figma/icon-session-left.svg')} style={styles.prevIcon} tintColor={colors.neutral50} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={finishing}
          onPress={() => (isLast ? setAskingRpe(true) : setIndex((i) => i + 1))}
          style={({ pressed }) => [styles.next, pressed && styles.pressed]}>
          {finishing ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <>
              <Text style={styles.nextText}>
                {isLast ? (allDone ? t.session.finish : t.session.finishAnyway) : t.session.next}
              </Text>
              <Image source={require('@/assets/figma/icon-arrow-right.svg')} style={styles.nextIcon} />
            </>
          )}
        </Pressable>
      </View>

      <RpeSheet
        visible={askingRpe}
        saving={finishing}
        error={finishError}
        onSave={(rpe, note) => onFinish({ rpe, note })}
        onSkip={() => onFinish()}
        onClose={() => setAskingRpe(false)}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  center: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 605, opacity: 0.18 },
  header: { paddingHorizontal: spacing.screenX, gap: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerCenter: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 8 },
  overline: { ...typography.bodySmMedium, fontSize: 11, letterSpacing: 0.22, color: colors.neutral400 },
  playlistName: { ...typography.bodyMdBold, fontSize: 12, letterSpacing: -0.24, color: colors.neutral100 },
  counter: { ...typography.bodySmMedium, fontFamily: 'Inter_700Bold', letterSpacing: -0.26, color: colors.neutral50 },
  content: { paddingHorizontal: spacing.screenX, paddingTop: 27, gap: 24 },
  titleBlock: { gap: 4 },
  title: { ...typography.titleXL, color: colors.neutral100 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  caution: {
    padding: 12,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.primary300,
    backgroundColor: colors.neutral800,
  },
  cautionText: { ...typography.bodySmMedium, color: colors.neutral100 },
  meta: { ...typography.bodyMdMedium, color: colors.neutral200 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.primary500 },
  media: {
    height: 177,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.neutral700,
    overflow: 'hidden',
    backgroundColor: '#FAFAFA',
  },
  table: { gap: 12 },
  addSet: {
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.neutral700,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addIcon: { width: 16, height: 16 },
  addText: { fontFamily: fontFamilies.clashSemibold, fontSize: 14, lineHeight: 20, letterSpacing: -0.14, color: colors.neutral50 },
  restHint: { ...typography.bodySmRegular, color: colors.neutral500, textAlign: 'center' },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: spacing.screenX,
    paddingTop: 12,
    backgroundColor: colors.neutral900,
  },
  prev: {
    width: 44,
    height: 44,
    borderRadius: 11.5,
    backgroundColor: colors.neutral800,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prevIcon: { width: 17.2, height: 17.2 },
  next: {
    flex: 1,
    height: 44,
    borderRadius: radii.sm,
    backgroundColor: colors.primary500,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  nextText: { fontFamily: fontFamilies.clashSemibold, fontSize: 14, lineHeight: 20, letterSpacing: -0.14, color: colors.onPrimary },
  // La flecha del diseño apunta a la izquierda y se voltea
  nextIcon: { width: 18, height: 18, transform: [{ scaleX: -1 }] },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.85 },
  errorBox: { gap: 16, padding: spacing.screenX, alignItems: 'center' },
  errorText: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
}));
