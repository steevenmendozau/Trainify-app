// Bloque especial editable (RF-09): calentamiento, descanso, hidratación o estiramiento.
// Como en playlist/block-row, sin número ni miniatura: ícono del tipo sobre Neutral/700. Un campo de
// duración y una nota opcional de una línea. Mismos controles ⠿ ↑ ↓ ✕ que el bloque de ejercicio.
import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { TextField } from '@/components/ui/text-field';
import { LIMITS, type DraftErrors, type DraftSpecial } from '@/services/playlist-editor.service';
import { specialBlockLabel } from '@/services/playlist-detail.service';
import { radii, typography } from '@/theme/tokens';

import { BlockActions, DragHandle } from './block-controls';
import { NumberStepper } from './number-stepper';
import { SPECIAL_KIND_UI, formatDuration } from './special-kinds';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Patch = Partial<Pick<DraftSpecial, 'duration_sec' | 'notes'>>;

type Props = {
  block: DraftSpecial;
  errors?: DraftErrors['blocks'][string];
  onChange: (patch: Patch) => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  /** Viene de useReorderableDrag() en la celda de la lista */
  onDrag?: () => void;
};

export function SpecialBlockEditor({ block, errors, onChange, onRemove, onMoveUp, onMoveDown, onDrag }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const ui = SPECIAL_KIND_UI[block.kind];
  const label = specialBlockLabel(block.kind);

  return (
    <View style={[styles.card, !!errors && styles.cardError]}>
      <View style={styles.header}>
        <DragHandle onDrag={onDrag} label={label} />
        {/* Hueco del número: alinea el ícono con la miniatura de los bloques de ejercicio */}
        <View style={styles.numberSpacer} />
        <View style={styles.iconBox}>
          <Image source={ui.icon} style={styles.icon} tintColor={colors.neutral100} />
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>
            {label}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {formatDuration(block.duration_sec)}
          </Text>
        </View>
        <BlockActions label={label} onMoveUp={onMoveUp} onMoveDown={onMoveDown} onRemove={onRemove} />
      </View>

      <NumberStepper
        label={t.editor.duration}
        value={block.duration_sec}
        onChange={(duration_sec) => onChange({ duration_sec })}
        step={ui.step}
        min={ui.step}
        max={LIMITS.duration_sec}
        unit="s"
        error={errors?.duration_sec}
      />

      {/* TextField es Neutral/800 como la tarjeta: el borde exterior lo hace visible sin tocar ui/** */}
      <View style={styles.notesBox}>
        <TextField
          value={block.notes ?? ''}
          onChangeText={(v) => onChange({ notes: v === '' ? null : v })}
          placeholder={t.editor.notePlaceholders[block.kind]}
          maxLength={LIMITS.notes}
          error={errors?.notes}
          accessibilityLabel={t.editor.noteOf(label.toLowerCase())}
        />
      </View>
    </View>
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
  numberSpacer: { minWidth: 16 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 11,
    backgroundColor: colors.neutral700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 18, height: 18 },
  titleBlock: { flex: 1, gap: 2 },
  title: { ...typography.bodyMdBold, color: colors.neutral50 },
  meta: { ...typography.bodySmMedium, color: colors.neutral500 },
  notesBox: { borderRadius: radii.md + 1, borderWidth: 1, borderColor: colors.borderSocial },
}));
