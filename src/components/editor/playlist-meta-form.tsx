// Cabecera del editor de rutinas (RF-07): nombre, descripción y visibilidad privada/pública.
// Usa TextField y OptionCard del sistema; los errores llegan ya traducidos desde validateDraft.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { OptionCard } from '@/components/ui/option-card';
import { TextField } from '@/components/ui/text-field';
import type { PlaylistDraft, Visibility } from '@/services/playlist-editor.service';
import { typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';

type Meta = Pick<PlaylistDraft, 'name' | 'description' | 'visibility'>;

type Props = Meta & {
  errors?: { name?: string; description?: string };
  onChange: (patch: Partial<Meta>) => void;
};

const VISIBILITY: { value: Visibility; label: string; description: string }[] = [
  { value: 'PRIVATE', label: 'Privada', description: 'Solo tú la ves' },
  { value: 'PUBLIC', label: 'Pública', description: 'Cualquiera puede encontrarla y copiarla' },
];

export function PlaylistMetaForm({ name, description, visibility, errors, onChange }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <Field label="NOMBRE *">
        <TextField
          value={name}
          onChangeText={(v) => onChange({ name: v })}
          placeholder="Ej. Pecho y tríceps"
          maxLength={80}
          error={errors?.name}
          accessibilityLabel="Nombre de la rutina"
        />
      </Field>

      <Field label="DESCRIPCIÓN">
        <TextField
          value={description}
          onChangeText={(v) => onChange({ description: v })}
          placeholder="Para qué es, cuándo hacerla… (opcional)"
          multiline
          numberOfLines={3}
          maxLength={500}
          textAlignVertical="top"
          error={errors?.description}
          accessibilityLabel="Descripción de la rutina"
        />
      </Field>

      <Field label="VISIBILIDAD">
        <View style={styles.visibility} accessibilityRole="radiogroup">
          {VISIBILITY.map((v) => (
            <OptionCard
              key={v.value}
              role="radio"
              label={v.label}
              description={v.description}
              selected={visibility === v.value}
              onPress={() => onChange({ visibility: v.value })}
              style={styles.visibilityOption}
            />
          ))}
        </View>
      </Field>
    </View>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { gap: 20 },
  field: { gap: 10 },
  label: { ...typography.overline, fontSize: 11, color: colors.neutral500 },
  visibility: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  visibilityOption: { flexBasis: '45%', flexGrow: 1 },
}));
