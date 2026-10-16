// Editar perfil (RF-02). Foto, nombre, bio y los datos que eligió en el onboarding.
// Validación en vivo: altura 80–260 cm, peso 20–400 kg, bio hasta 160 caracteres.
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '@/components/exercise/filter-chips';
import { AvatarPicker } from '@/components/profile/avatar-picker';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { ScreenTitle } from '@/components/ui/screen-title';
import { TextField } from '@/components/ui/text-field';
import { notify } from '@/lib/notify';
import { pickImage, type PickedImage } from '@/lib/pick-image';
import { useAuth } from '@/providers/auth-provider';
import {
  BIO_MAX,
  DAYS_OPTIONS,
  conditionOptions,
  durationOptions,
  goalOptions,
  injuryOptions,
  levelOptions,
  profileService,
  toEditInput,
  validateProfileEdit,
  type ProfileEditInput,
} from '@/services/profile.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

export default function EditProfileScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { profile, refreshProfile } = useAuth();

  const [form, setForm] = useState<ProfileEditInput>(() => toEditInput(profile!));
  const [photo, setPhoto] = useState<PickedImage | null>(null);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<keyof ProfileEditInput, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  if (!profile) return <View style={styles.root} />;

  const errors = validateProfileEdit(form, photo?.file);
  const show = (field: keyof ProfileEditInput) =>
    submitted || touched[field] ? errors[field as keyof typeof errors] : undefined;

  const update = <K extends keyof ProfileEditInput>(field: K, value: ProfileEditInput[K]) => {
    setForm((f) => ({ ...f, [field]: value }));
    setTouched((t) => ({ ...t, [field]: true }));
  };

  const toggleGoal = (goal: ProfileEditInput['goals'][number]) =>
    update('goals', form.goals.includes(goal) ? form.goals.filter((g) => g !== goal) : [...form.goals, goal]);

  const onPickPhoto = async () => {
    setPicking(true);
    try {
      const picked = await pickImage();
      if (picked) setPhoto(picked);
    } catch (err) {
      notify(t.common.oops, err instanceof Error ? err.message : t.profile.galleryError);
    } finally {
      setPicking(false);
    }
  };

  const onSave = async () => {
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      await profileService.updateProfile(profile.user_id, form, photo?.file);
      await refreshProfile();
      goBack();
    } catch (err) {
      notify(t.common.oops, err instanceof Error ? err.message : t.profileErrors.saveChanges);
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 120 }]}>
        <BackButton onPress={goBack} />
        <ScreenTitle title={t.profile.editProfile} subtitle={`@${profile.username}`} />

        <AvatarPicker
          name={form.displayName || profile.username}
          photoUrl={photo?.uri ?? profile.photo_url}
          loading={picking}
          error={errors.photo}
          onPick={onPickPhoto}
        />

        <Section title={t.profile.name}>
          <TextField
            value={form.displayName}
            onChangeText={(v) => update('displayName', v)}
            placeholder={t.profile.namePlaceholder}
            autoCapitalize="words"
            error={show('displayName')}
          />
        </Section>

        <Section title={t.profile.bio} hint={`${form.bio.trim().length}/${BIO_MAX}`} hintError={form.bio.trim().length > BIO_MAX}>
          <TextField
            value={form.bio}
            onChangeText={(v) => update('bio', v)}
            placeholder={t.profile.bioPlaceholder}
            multiline
            error={show('bio')}
          />
        </Section>

        <Section title={t.profile.body}>
          <View style={styles.row}>
            <View style={styles.half}>
              <TextField
                value={form.weightKg}
                onChangeText={(v) => update('weightKg', v)}
                placeholder={t.profile.weight}
                keyboardType="decimal-pad"
                suffix="kg"
                error={show('weightKg')}
              />
            </View>
            <View style={styles.half}>
              <TextField
                value={form.heightCm}
                onChangeText={(v) => update('heightCm', v)}
                placeholder={t.profile.height}
                keyboardType="number-pad"
                suffix="cm"
                error={show('heightCm')}
              />
            </View>
          </View>
        </Section>

        <Section title={t.profile.goals} error={show('goals')}>
          <View style={styles.chips}>
            {goalOptions().map((g) => (
              <Chip key={g.value} label={g.label} active={form.goals.includes(g.value)} onPress={() => toggleGoal(g.value)} />
            ))}
          </View>
        </Section>

        <Section title={t.profile.level_}>
          <View style={styles.chips}>
            {levelOptions().map((l) => (
              <Chip key={l.value} label={l.label} active={form.level === l.value} onPress={() => update('level', l.value)} />
            ))}
          </View>
        </Section>

        <Section title={t.profile.daysPerWeek_}>
          <View style={styles.days}>
            {DAYS_OPTIONS.map((d) => (
              <Chip key={d} label={String(d)} active={form.daysPerWeek === d} onPress={() => update('daysPerWeek', d)} />
            ))}
          </View>
        </Section>

        <Section title={t.profile.minutesPerSession}>
          <View style={styles.chips}>
            {durationOptions().map((o) => (
              <Chip
                key={o.value}
                label={o.label}
                active={form.sessionMinutes === o.value}
                onPress={() => update('sessionMinutes', o.value)}
              />
            ))}
          </View>
        </Section>

        {/* Datos de salud: solo los ve el usuario; ajustan las recomendaciones */}
        <Section title={t.profile.injuries}>
          <View style={styles.chips}>
            {injuryOptions().map((o) => (
              <Chip
                key={o.value}
                label={o.label}
                active={form.injuries.includes(o.value)}
                onPress={() =>
                  update(
                    'injuries',
                    form.injuries.includes(o.value) ? form.injuries.filter((v) => v !== o.value) : [...form.injuries, o.value],
                  )
                }
              />
            ))}
          </View>
        </Section>

        <Section title={t.profile.conditions}>
          <View style={styles.chips}>
            {conditionOptions().map((o) => (
              <Chip
                key={o.value}
                label={o.label}
                active={form.conditions.includes(o.value)}
                onPress={() =>
                  update(
                    'conditions',
                    form.conditions.includes(o.value)
                      ? form.conditions.filter((v) => v !== o.value)
                      : [...form.conditions, o.value],
                  )
                }
              />
            ))}
          </View>
        </Section>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Button title={t.profile.saveChanges} onPress={onSave} loading={saving} />
      </View>
    </KeyboardAvoidingView>
  );
}

type SectionProps = { title: string; hint?: string; hintError?: boolean; error?: string; children: ReactNode };

function Section({ title, hint, hintError, error, children }: SectionProps) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {!!hint && <Text style={[styles.hint, hintError && styles.hintError]}>{hint}</Text>}
      </View>
      {children}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  content: { paddingHorizontal: spacing.screenX, gap: 24 },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { ...typography.overline, fontSize: 11, color: colors.neutral500 },
  hint: { ...typography.meta, fontSize: 12, color: colors.neutral500 },
  hintError: { color: colors.primary300 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1, minWidth: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  error: { ...typography.bodySmMedium, color: colors.primary300, paddingHorizontal: 4 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 12,
    paddingHorizontal: spacing.screenX,
    backgroundColor: colors.scrim,
  },
}));
