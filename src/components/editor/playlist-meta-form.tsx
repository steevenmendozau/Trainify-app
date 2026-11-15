// Cabecera del editor de rutinas (RF-07): portada, nombre, descripción y visibilidad privada/pública.
// Usa TextField y OptionCard del sistema; los errores llegan ya traducidos desde validateDraft.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { CoverPicker } from '@/components/editor/cover-picker';
import { OptionCard } from '@/components/ui/option-card';
import { TextField } from '@/components/ui/text-field';
import type { PlaylistDraft, Visibility } from '@/services/playlist-editor.service';
import { typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

type Meta = Pick<PlaylistDraft, 'name' | 'description' | 'visibility'>;

type Props = Meta & {
  errors?: { name?: string; description?: string };
  onChange: (patch: Partial<Meta>) => void;
  cover: { uri: string | null; fallbackUri?: string | null; error?: string; onPick: () => void; onRemove: () => void };
};


export function PlaylistMetaForm({ name, description, visibility, errors, onChange, cover }: Props) {
  const { t } = useI18n();
  const visibilityOptions: { value: Visibility; label: string; description: string }[] = [
    { value: 'PRIVATE', label: t.editor.private, description: t.editor.privateHint },
    { value: 'PUBLIC', label: t.editor.public, description: t.editor.publicHint },
  ];
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <Field label={t.editor.cover}>
        <CoverPicker {...cover} />
      </Field>

      <Field label={t.editor.name}>
        <TextField
          value={name}
          onChangeText={(v) => onChange({ name: v })}
          placeholder={t.editor.namePlaceholder}
          maxLength={80}
          error={errors?.name}
          accessibilityLabel={t.editor.nameLabel}
        />
      </Field>

      <Field label={t.editor.description}>
        <TextField
          value={description}
          onChangeText={(v) => onChange({ description: v })}
          placeholder={t.editor.descriptionPlaceholder}
          multiline
          numberOfLines={3}
          maxLength={500}
          textAlignVertical="top"
          error={errors?.description}
          accessibilityLabel={t.editor.descriptionLabel}
        />
      </Field>

      <Field label={t.editor.visibility}>
        <View style={styles.visibility} accessibilityRole="radiogroup">
          {visibilityOptions.map((v) => (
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
