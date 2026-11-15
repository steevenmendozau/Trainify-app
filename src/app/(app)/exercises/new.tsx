// Crear ejercicio personalizado (RF-06; CU-05 flujo alternativo 1). Sin frame en Figma: formulario
// con los componentes del sistema (TextField, OptionCard, Button) y los chips del banco.
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/exercise/filter-chips';
import { MediaPicker } from '@/components/exercise/media-picker';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { OptionCard } from '@/components/ui/option-card';
import { ScreenTitle } from '@/components/ui/screen-title';
import { TextField } from '@/components/ui/text-field';
import { muscleLabels } from '@/lib/labels';
import { notify } from '@/lib/notify';
import { pickImage, type PickedImage } from '@/lib/pick-image';
import { useAuth } from '@/providers/auth-provider';
import {
  difficultyLabels,
  equipmentLabels,
  exerciseService,
  validateCustomExercise,
  type CustomExerciseInput,
} from '@/services/exercise.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/exercises'));

export default function NewExerciseScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { session } = useAuth();
  const userId = session!.user.id;

  const [form, setForm] = useState<CustomExerciseInput>({
    name: '',
    description: '',
    muscle_group: '',
    equipment: undefined,
    difficulty: 'beginner',
  });
  const [image, setImage] = useState<PickedImage | null>(null);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  // Validación en vivo: cada campo muestra su error desde que se toca; todos, al intentar guardar
  const [touched, setTouched] = useState<Partial<Record<keyof CustomExerciseInput, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  const errors = validateCustomExercise(form, image?.file);
  const show = (field: keyof CustomExerciseInput) => (submitted || touched[field] ? errors[field as keyof typeof errors] : undefined);

  const update = <K extends keyof CustomExerciseInput>(field: K, value: CustomExerciseInput[K]) => {
    setForm((f) => ({ ...f, [field]: value }));
    setTouched((t) => ({ ...t, [field]: true }));
  };

  const onPickImage = async () => {
    setPicking(true);
    try {
      const picked = await pickImage();
      if (picked) setImage(picked);
    } catch (err) {
      notify(t.common.oops, err instanceof Error ? err.message : t.exercises.galleryError);
    } finally {
      setPicking(false);
    }
  };

  const onSave = async () => {
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;
    setSaving(true);
    try {
      const created = await exerciseService.createCustomExercise(userId, form, image?.file);
      // Vuelve al banco con "Solo los míos" activo; refresh obliga a recargar aunque el filtro ya estuviera puesto
      notify(t.exercises.created, t.exercises.createdBody(created.name), () =>
        router.dismissTo({
          pathname: '/exercises',
          // Si se llegó desde el banco en modo selección, se vuelve a él sin salir de ese modo
          params: { mine: '1', refresh: String(Date.now()), ...(mode === 'pick' ? { mode } : {}) },
        }),
      );
    } catch (err) {
      notify(t.exercises.couldNotSave, err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 }]}>
          <BackButton onPress={goBack} />
          <ScreenTitle title={t.exercises.newTitle} subtitle={t.exercises.newSubtitle} />

          <Section label={t.exercises.image}>
            <MediaPicker
              uri={image?.uri ?? null}
              loading={picking}
              error={errors.media}
              onPick={onPickImage}
              onRemove={() => setImage(null)}
            />
          </Section>

          <Section label={t.exercises.name}>
            <TextField
              value={form.name}
              onChangeText={(v) => update('name', v)}
              placeholder={t.exercises.namePlaceholder}
              maxLength={80}
              error={show('name')}
              accessibilityLabel={t.exercises.nameLabel}
            />
          </Section>

          <Section label={t.exercises.description}>
            <TextField
              value={form.description}
              onChangeText={(v) => update('description', v)}
              placeholder={t.exercises.descriptionPlaceholder}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              accessibilityLabel={t.exercises.descriptionLabel}
            />
          </Section>

          <Section label={t.exercises.muscleGroupRequired} error={show('muscle_group')}>
            <View style={styles.grid}>
              {Object.entries(muscleLabels()).map(([value, label]) => (
                <OptionCard
                  key={value}
                  role="radio"
                  label={label}
                  selected={form.muscle_group === value}
                  onPress={() => update('muscle_group', value)}
                  style={styles.gridItem}
                />
              ))}
            </View>
          </Section>

          <Section label={t.exercises.equipmentTitle}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.bleed}
              contentContainerStyle={styles.chipsRow}>
              {Object.entries(equipmentLabels()).map(([value, label]) => (
                <Chip
                  key={value}
                  label={label}
                  active={form.equipment === value}
                  onPress={() => update('equipment', form.equipment === value ? undefined : value)}
                />
              ))}
            </ScrollView>
          </Section>

          <Section label={t.exercises.difficultyTitle} error={show('difficulty')}>
            <View style={styles.chipsWrap}>
              {Object.entries(difficultyLabels()).map(([value, label]) => (
                <Chip key={value} label={label} active={form.difficulty === value} onPress={() => update('difficulty', value)} />
              ))}
            </View>
          </Section>

          <Button title={t.exercises.saveExercise} loading={saving} disabled={picking} onPress={onSave} style={styles.save} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Section({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.screenX, gap: 24, width: '100%', maxWidth: 560, alignSelf: 'center' },
  section: { gap: 10 },
  label: { ...typography.overline, fontSize: 11, color: colors.neutral500 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridItem: { flexBasis: '45%', flexGrow: 1 },
  bleed: { marginHorizontal: -spacing.screenX },
  chipsRow: { paddingHorizontal: spacing.screenX, gap: 8 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { ...typography.bodySmMedium, color: colors.primary300, paddingHorizontal: 4 },
  save: { marginTop: 8 },
}));
