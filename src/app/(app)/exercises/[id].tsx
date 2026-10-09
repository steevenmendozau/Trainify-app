// Detalle de ejercicio (RF-04). Estilo del detalle de rutina (Figma 210:529); falta ajustarlo al
// frame 96:1339. Demostración animada (media_url, WebP animado),
// ficha con músculo, equipamiento y dificultad, e instrucciones paso a paso.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { exerciseService, type ExerciseDetail } from '@/services/exercise.service';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme/tokens';

const MAX_MEDIA = 420;

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/exercises'));

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const mediaSize = Math.min(width - spacing.screenX * 2, MAX_MEDIA);

  // El resultado guarda la clave (id + reintento) con la que se pidió: si no coincide, está cargando
  const [attempt, setAttempt] = useState(0);
  const key = `${id}#${attempt}`;
  const [result, setResult] = useState<{ key: string; exercise: ExerciseDetail | null; error: string | null } | null>(
    null,
  );
  const current = result?.key === key ? result : null;
  const exercise = current?.exercise ?? null;
  const error = current?.error ?? null;

  useEffect(() => {
    let cancelled = false;
    exerciseService
      .getExerciseById(id)
      .then((e) => !cancelled && setResult({ key, exercise: e, error: null }))
      .catch(
        (err) =>
          !cancelled &&
          setResult({ key, exercise: null, error: err instanceof Error ? err.message : 'No se pudo cargar el ejercicio.' }),
      );
    return () => {
      cancelled = true;
    };
  }, [id, key]);

  if (!exercise) {
    return (
      <View style={[styles.root, styles.center]}>
        <View style={[styles.back, { top: insets.top + 16 }]}>
          <BackButton onPress={goBack} />
        </View>
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title="Reintentar" variant="ghost" onPress={() => setAttempt((a) => a + 1)} />
          </View>
        ) : (
          <ActivityIndicator color={colors.primary500} />
        )}
      </View>
    );
  }

  const media = exercise.media_url ?? exercise.thumbnail_url;

  return (
    <View style={styles.root}>
      <LinearGradient
        pointerEvents="none"
        colors={[colors.primary500, colors.neutral900]}
        locations={[0.256, 0.999]}
        style={styles.glow}
      />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 }}>
        <View style={styles.backRow}>
          <BackButton onPress={goBack} />
        </View>

        {/* Demostración animada: expo-image reproduce el WebP animado solo */}
        <View style={styles.hero}>
          <View style={[styles.media, { width: mediaSize, height: mediaSize }]}>
            {media ? (
              <Image
                source={{ uri: media }}
                placeholder={exercise.thumbnail_url ? { uri: exercise.thumbnail_url } : undefined}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                transition={150}
                accessibilityLabel={`Demostración de ${exercise.name}`}
              />
            ) : (
              <Image source={require('@/assets/figma/icon-dumbbell.svg')} style={styles.placeholder} />
            )}
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.titleBlock}>
            {exercise.isCustom && <Text style={styles.overline}>EJERCICIO PERSONALIZADO</Text>}
            <Text style={styles.title} accessibilityRole="header">
              {exercise.name}
            </Text>
            {!!exercise.secondaryLabel && <Text style={styles.secondary}>También trabaja: {exercise.secondaryLabel}</Text>}
          </View>

          {/* Ficha */}
          <View style={styles.facts}>
            <Fact label="MÚSCULO" value={exercise.muscleLabel} />
            <View style={styles.factDivider} />
            <Fact label="EQUIPO" value={exercise.equipmentLabel ?? '—'} />
            <View style={styles.factDivider} />
            <Fact label="NIVEL" value={exercise.difficultyLabel} />
          </View>

          {/* Instrucciones */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Instrucciones</Text>
            {exercise.steps.length === 0 ? (
              <Text style={styles.stepText}>Este ejercicio no tiene instrucciones.</Text>
            ) : (
              exercise.steps.map((step, i) => (
                <View key={i} style={styles.step}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>{i + 1}</Text>
                  </View>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  center: { alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', left: spacing.screenX },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 605, opacity: 0.18 },
  backRow: { paddingHorizontal: spacing.screenX, height: 32 },
  hero: { alignItems: 'center', marginTop: 16 },
  media: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.neutral800,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: { width: 40, height: 40, opacity: 0.6 },
  body: { paddingHorizontal: spacing.screenX, marginTop: 24, gap: 24, width: '100%', maxWidth: MAX_MEDIA + spacing.screenX * 2, alignSelf: 'center' },
  titleBlock: { gap: 8 },
  overline: { ...typography.overline, fontSize: 11, color: colors.primary300 },
  title: { ...typography.titleXL, color: colors.neutral50 },
  secondary: { ...typography.bodyMdRegular, color: colors.neutral400 },
  facts: {
    flexDirection: 'row',
    backgroundColor: colors.neutral800,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingVertical: 14,
  },
  fact: { flex: 1, gap: 4, alignItems: 'center', paddingHorizontal: 8 },
  factDivider: { width: 1, backgroundColor: colors.borderSubtle },
  factLabel: { ...typography.overline, fontSize: 10, color: colors.neutral500 },
  factValue: { ...typography.bodyMdBold, color: colors.neutral50, textAlign: 'center' },
  section: { gap: 16 },
  sectionTitle: { fontFamily: fontFamilies.clashSemibold, fontSize: 20, lineHeight: 24, letterSpacing: -0.2, color: colors.neutral50 },
  step: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: { ...typography.bodySmMedium, fontFamily: fontFamilies.interBold, color: colors.neutral50 },
  stepText: { ...typography.bodyMdRegular, lineHeight: 21, color: colors.neutral200, flex: 1 },
  errorBox: { gap: 16, padding: spacing.screenX, alignItems: 'center' },
  errorText: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
});
