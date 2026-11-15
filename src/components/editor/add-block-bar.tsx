// Barra para agregar bloques al final de la rutina (RF-08, RF-09): "+ Ejercicio" abre el banco en
// modo selección; "+ Bloque especial" despliega las 4 opciones debajo. Cada opción es un Pressable
// hermano (no hay botones dentro de botones). Después se arrastra o se mueve con ↑/↓ a su lugar.
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { SPECIAL_DEFAULTS, SPECIAL_KINDS, type SpecialKind } from '@/services/playlist-editor.service';
import { specialBlockLabel } from '@/services/playlist-detail.service';
import { radii, typography } from '@/theme/tokens';

import { SPECIAL_KIND_UI, formatDuration } from './special-kinds';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Props = {
  onAddExercise: () => void;
  onAddSpecial: (kind: SpecialKind) => void;
  /** Arranca con las opciones desplegadas */
  initialOpen?: boolean;
};

export function AddBlockBar({ onAddExercise, onAddSpecial, initialOpen = false }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const [open, setOpen] = useState(initialOpen);

  const pick = (kind: SpecialKind) => {
    onAddSpecial(kind);
    setOpen(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Button title={t.editor.addExercise} variant="ghost" onPress={onAddExercise} style={styles.half} />
        <Button
          title={open ? t.common.close : t.editor.addSpecial}
          variant="ghost"
          onPress={() => setOpen((o) => !o)}
          accessibilityLabel={open ? t.editor.closeSpecial : t.editor.openSpecial}
          accessibilityState={{ expanded: open }}
          style={[styles.half, open && styles.halfOpen]}
        />
      </View>

      {open && (
        <View style={styles.options}>
          <Text style={styles.hint}>{t.editor.addHint}</Text>
          <View style={styles.grid}>
            {SPECIAL_KINDS.map((kind) => (
              <Pressable
                key={kind}
                accessibilityRole="button"
                accessibilityLabel={t.editor.addSpecialLabel(specialBlockLabel(kind).toLowerCase(), formatDuration(SPECIAL_DEFAULTS[kind]))}
                onPress={() => pick(kind)}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
                <View style={styles.iconBox}>
                  <Image source={SPECIAL_KIND_UI[kind].icon} style={styles.icon} tintColor={colors.neutral100} />
                </View>
                <View style={styles.optionTexts}>
                  <Text style={styles.optionLabel} numberOfLines={1}>
                    {specialBlockLabel(kind)}
                  </Text>
                  <Text style={styles.optionMeta}>{formatDuration(SPECIAL_DEFAULTS[kind])}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { gap: 12 },
  row: { flexDirection: 'row', gap: 10 },
  // ui/button ocupa el 100 % por defecto: aquí cada uno toma la mitad
  half: { flex: 1, width: 'auto' },
  halfOpen: { borderColor: colors.primary500 },
  options: { gap: 10 },
  hint: { ...typography.bodySmRegular, color: colors.neutral500 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  // Vertical (ícono arriba): en la fila, "Calentamiento" no entraba en media pantalla de teléfono
  option: {
    flexBasis: '45%',
    flexGrow: 1,
    gap: 10,
    padding: 12,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  pressed: { opacity: 0.8 },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.neutral700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 16, height: 16 },
  optionTexts: { gap: 1 },
  optionLabel: { ...typography.bodyMdBold, color: colors.neutral50 },
  optionMeta: { ...typography.bodySmRegular, color: colors.neutral500 },
}));
