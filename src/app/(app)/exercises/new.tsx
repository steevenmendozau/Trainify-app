// Crear ejercicio personalizado (RF-06; CU-05 flujo alternativo 1). Sin frame en Figma: formulario
// con los componentes del sistema (TextField, OptionCard, Button) y los chips del banco.
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseDemo } from '@/components/exercise/exercise-demo';
import { Chip } from '@/components/exercise/filter-chips';
import { MediaPicker } from '@/components/exercise/media-picker';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { OptionCard } from '@/components/ui/option-card';
import { ScreenTitle } from '@/components/ui/screen-title';
import { SettingSelector } from '@/components/ui/setting-selector';
import { TextField } from '@/components/ui/text-field';
import { muscleLabels } from '@/lib/labels';
import { notify } from '@/lib/notify';
import {
  pickImage,
  pickImageSequence,
  pickVideo,
  videoThumbnail,
  type PickedImage,
  type PickedVideo,
} from '@/lib/pick-image';
import { useAuth } from '@/providers/auth-provider';
import {
  difficultyLabels,
  equipmentLabels,
  exerciseService,
  validateCustomExercise,
  type CustomExerciseInput,
  type ExerciseMediaInput,
} from '@/services/exercise.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/exercises'));

type MediaKind = ExerciseMediaInput['kind'];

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
  // Cada tipo guarda su propia elección: cambiar de pestaña no borra lo que ya se eligió en otra.
  // Se guarda solo la del tipo activo.
  const [mediaKind, setMediaKind] = useState<MediaKind>('image');
  const [image, setImage] = useState<PickedImage | null>(null);
  const [sequence, setSequence] = useState<PickedImage[] | null>(null);
  const [video, setVideo] = useState<(PickedVideo & { thumbnail: PickedImage | null }) | null>(null);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  // Validación en vivo: cada campo muestra su error desde que se toca; todos, al intentar guardar
  const [touched, setTouched] = useState<Partial<Record<keyof CustomExerciseInput, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  const media: ExerciseMediaInput | null =
    mediaKind === 'image' && image
      ? { kind: 'image', file: image.file }
      : mediaKind === 'sequence' && sequence
        ? { kind: 'sequence', files: sequence.map((p) => p.file) }
        : mediaKind === 'video' && video
          ? { kind: 'video', file: video.file, durationSec: video.durationSec, thumbnail: video.thumbnail?.file ?? null }
          : null;
  const errors = validateCustomExercise(form, media);
  const show = (field: keyof CustomExerciseInput) => (submitted || touched[field] ? errors[field as keyof typeof errors] : undefined);

  const update = <K extends keyof CustomExerciseInput>(field: K, value: CustomExerciseInput[K]) => {
    setForm((f) => ({ ...f, [field]: value }));
    setTouched((t) => ({ ...t, [field]: true }));
  };

  const onPickImage = async () => {
    setPicking(true);
    try {
      if (mediaKind === 'image') {
        const picked = await pickImage();
        if (picked) setImage(picked);
      } else if (mediaKind === 'sequence') {
        const picked = await pickImageSequence();
        if (picked) setSequence(picked);
      } else {
        const picked = await pickVideo();
        if (picked) setVideo({ ...picked, thumbnail: await videoThumbnail(picked.uri) });
      }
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
      const created = await exerciseService.createCustomExercise(userId, form, media);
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
            <SettingSelector
              label={t.exercises.mediaKindLabel}
              showLabel={false}
              value={mediaKind}
              onChange={setMediaKind}
              options={(['image', 'sequence', 'video'] as const).map((k) => ({ value: k, label: t.exercises.mediaKinds[k] }))}
            />
            <MediaPicker
              uri={mediaKind === 'image' ? (image?.uri ?? null) : mediaKind === 'sequence' ? (sequence?.[0]?.uri ?? null) : (video?.uri ?? null)}
              preview={
                mediaKind === 'sequence' && sequence ? (
                  <ExerciseDemo kind="sequence" mediaUrl={null} frames={sequence.map((p) => p.uri)} poster={null} playing />
                ) : mediaKind === 'video' && video ? (
                  <ExerciseDemo kind="video" mediaUrl={video.uri} frames={[]} poster={video.thumbnail?.uri ?? null} playing />
                ) : undefined
              }
              badge={mediaKind === 'sequence' && sequence ? t.exercises.sequenceCount(sequence.length) : undefined}
              hint={t.exercises.mediaHints[mediaKind]}
              addLabel={
                mediaKind === 'sequence' ? t.exercises.chooseSequence : mediaKind === 'video' ? t.exercises.chooseVideo : undefined
              }
              loading={picking}
              error={errors.media}
              onPick={onPickImage}
              onRemove={() => (mediaKind === 'image' ? setImage(null) : mediaKind === 'sequence' ? setSequence(null) : setVideo(null))}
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
