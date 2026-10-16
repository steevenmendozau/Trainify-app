// Bloque de ejercicio editable (RF-08; CU-08). Encabezado al estilo de playlist/block-row
// (número, miniatura 44 px con fondo rojo al 24 %, nombre y músculo) con ⠿ a la izquierda y ↑ ↓ ✕ a
// la derecha; debajo, toggle Reps/Tiempo y grilla 2×2: series + reps|duración, descanso + peso.
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { muscleLabel } from '@/lib/labels';
import { LIMITS, type DraftErrors, type DraftExercise, type EditorExercise } from '@/services/playlist-editor.service';
import { fontFamilies, radii, typography } from '@/theme/tokens';

import { BlockActions, DragHandle } from './block-controls';
import { NumberStepper } from './number-stepper';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Patch = Partial<Pick<DraftExercise, 'sets' | 'reps' | 'duration_sec' | 'rest_sec' | 'weight_kg'>>;

type Props = {
  block: DraftExercise;
  /** Número del ejercicio en la rutina (los bloques especiales no cuentan) */
  number: number;
  errors?: DraftErrors['blocks'][string];
  onChange: (patch: Patch) => void;
  onToggleMode: () => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  /** Viene de useReorderableDrag() en la celda de la lista */
  onDrag?: () => void;
};

export function ExerciseBlockEditor({ block, number, errors, onChange, onToggleMode, onRemove, onMoveUp, onMoveDown, onDrag }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  // El tipo dice que siempre hay ejercicio; si una fila llegara sin él, se muestra un aviso en vez de romper
  const exercise = block.exercise as EditorExercise | undefined;
  const name = exercise?.name ?? t.editor.unavailable;
  const muscle = exercise ? muscleLabel(exercise.muscle_group) : t.editor.unavailableHint;

  return (
    <View style={[styles.card, !!errors && styles.cardError]}>
      <View style={styles.header}>
        <DragHandle onDrag={onDrag} label={name} />
        <Text style={styles.number}>{number}</Text>
        <View style={[styles.thumb, !exercise && styles.thumbMissing]}>
          {!!exercise && <View style={styles.thumbTint} />}
          {exercise?.thumbnail_url ? (
            <Image source={{ uri: exercise.thumbnail_url }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <Image source={require('@/assets/figma/icon-exercise.svg')} style={styles.thumbIcon} tintColor={colors.neutral50} />
          )}
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={2}>
            {name}
          </Text>
          <Text style={[styles.meta, !exercise && styles.metaMissing]} numberOfLines={1}>
            {muscle}
          </Text>
        </View>
        <BlockActions label={name} onMoveUp={onMoveUp} onMoveDown={onMoveDown} onRemove={onRemove} />
      </View>

      {/* CU-08, flujo alternativo 1: repeticiones O duración */}
      <View style={styles.toggle} accessibilityRole="radiogroup" accessibilityLabel={t.editor.measureBy}>
        <ToggleOption label={t.editor.reps} active={block.mode === 'reps'} onPress={block.mode === 'reps' ? undefined : onToggleMode} />
        <ToggleOption label={t.editor.time} active={block.mode === 'time'} onPress={block.mode === 'time' ? undefined : onToggleMode} />
      </View>

      <View style={styles.grid}>
        <View style={styles.cell}>
          <NumberStepper
            label={t.editor.sets}
            value={block.sets}
            onChange={(sets) => onChange({ sets })}
            min={1}
            max={LIMITS.sets}
            error={errors?.sets}
          />
        </View>
        <View style={styles.cell}>
          {block.mode === 'reps' ? (
            <NumberStepper
              label={t.editor.repsShort}
              value={block.reps}
              onChange={(reps) => onChange({ reps })}
              min={1}
              max={LIMITS.reps}
              error={errors?.reps}
            />
          ) : (
            <NumberStepper
              label={t.editor.duration}
              value={block.duration_sec}
              onChange={(duration_sec) => onChange({ duration_sec })}
              step={5}
              min={5}
              max={LIMITS.duration_sec}
              unit="s"
              error={errors?.duration_sec}
            />
          )}
        </View>
        <View style={styles.cell}>
          <NumberStepper
            label={t.editor.rest}
            value={block.rest_sec}
            onChange={(rest_sec) => onChange({ rest_sec })}
            step={15}
            min={0}
            max={LIMITS.rest_sec}
            unit="s"
            error={errors?.rest_sec}
          />
        </View>
        <View style={styles.cell}>
          <NumberStepper
            label={t.editor.weight}
            value={block.weight_kg}
            onChange={(weight_kg) => onChange({ weight_kg })}
            step={2.5}
            min={0}
            max={LIMITS.weight_kg}
            unit="kg"
            decimal
            placeholder="—"
            error={errors?.weight_kg}
          />
        </View>
      </View>
    </View>
  );
}

function ToggleOption({ label, active, onPress }: { label: string; active: boolean; onPress?: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      onPress={onPress}
      style={({ pressed }) => [styles.toggleOption, active && styles.toggleOptionActive, pressed && styles.pressed]}>
      <Text style={[styles.toggleText, active && styles.toggleTextActive]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    backgroundColor: colors.neutral800,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 12,
    gap: 14,
  },
  cardError: { borderColor: colors.primary500 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  number: { ...typography.bodySmMedium, fontFamily: fontFamilies.interBold, minWidth: 16, textAlign: 'center', color: colors.neutral50 },
  // Igual que playlist/block-row: 44 px, radio 11, fondo Primary/500 al 24 % (capa con opacidad
  // en vez de escribir el rgba a mano)
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 11,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbTint: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.primary500, opacity: 0.24 },
  thumbMissing: { backgroundColor: colors.neutral700 },
  thumbIcon: { width: 15, height: 10 },
  titleBlock: { flex: 1, gap: 2 },
  title: { ...typography.bodyMdBold, color: colors.neutral50 },
  meta: { ...typography.bodySmMedium, color: colors.neutral500 },
  metaMissing: { color: colors.primary300 },
  toggle: {
    flexDirection: 'row',
    backgroundColor: colors.neutral900,
    borderRadius: radii.sm,
    padding: 3,
    gap: 3,
  },
  toggleOption: { flex: 1, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  toggleOptionActive: { backgroundColor: colors.neutral700 },
  pressed: { opacity: 0.8 },
  toggleText: { ...typography.bodySmMedium, color: colors.neutral500 },
  toggleTextActive: { color: colors.neutral50 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, columnGap: 12 },
  cell: { flexBasis: '45%', flexGrow: 1, alignItems: 'flex-start' },
}));
