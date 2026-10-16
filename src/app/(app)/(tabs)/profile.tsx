// Tu perfil (RF-02) — Figma 77:2428, versión MVP: foto, nombre, usuario, bio y métricas.
// Logros, seguidores y gráficas de progreso son v2 (SRS §10.3).
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/home/avatar';
import { TAB_BAR_HEIGHT } from '@/components/home/tab-bar';
import { MetricTile } from '@/components/profile/metric-tile';
import { Button } from '@/components/ui/button';
import { LanguageSelector } from '@/components/ui/language-selector';
import { ThemeSelector } from '@/components/ui/theme-selector';
import { confirm, notify } from '@/lib/notify';
import { useAuth } from '@/providers/auth-provider';
import { authService } from '@/services/auth.service';
import { conditionLabel, goalLabel, injuryLabel, levelLabel, profileService } from '@/services/profile.service';
import { radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

const num = (n: number | null | undefined) => (n == null ? '—' : String(Number(n)));

export default function ProfileScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [deleting, setDeleting] = useState(false);

  if (!profile) return <View style={styles.root} />;
  const name = profile.display_name || profile.username;

  const onSignOut = async () => {
    if (await confirm(t.profile.signOut, t.profile.signOutConfirm, { confirmText: t.profile.signOut })) {
      await authService.signOut();
    }
  };

  // RNF-06: dos confirmaciones porque no se puede deshacer
  const onDelete = async () => {
    const first = await confirm(
      t.profile.deleteAccount,
      t.profile.deleteWarning,
      { confirmText: t.common.continue, destructive: true },
    );
    if (!first) return;
    const second = await confirm(t.profile.sure, t.profile.deleteForever(profile.username), {
      confirmText: t.profile.deleteMine,
      destructive: true,
    });
    if (!second) return;
    setDeleting(true);
    try {
      await profileService.deleteAccount();
      // Al cerrar la sesión el ruteo lleva solo a la bienvenida
    } catch (err) {
      notify(t.common.oops, err instanceof Error ? err.message : t.common.genericError);
      setDeleting(false);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[colors.glow, colors.neutral900]}
        locations={[0.1, 0.5]}
        start={{ x: 0.967, y: -0.017 }}
        end={{ x: 0.033, y: 1.017 }}
        style={styles.glow}
        pointerEvents="none"
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 18, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 40 },
        ]}>
        <View style={styles.topBar}>
          <Text style={styles.screenTitle} accessibilityRole="header">
            {t.profile.title}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.profile.editProfile}
            onPress={() => router.push('/profile/edit')}
            hitSlop={8}
            style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
            <Image source={require('@/assets/figma/icon-edit.svg')} style={styles.editIcon} tintColor={colors.neutral50} />
            <Text style={styles.editText}>{t.profile.edit}</Text>
          </Pressable>
        </View>

        <View style={styles.identity}>
          <Avatar name={name} photoUrl={profile.photo_url} size={96} />
          <View style={styles.names}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.username}>@{profile.username}</Text>
          </View>
          {profile.bio ? (
            <Text style={styles.bio}>{profile.bio}</Text>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => router.push('/profile/edit')}>
              <Text style={styles.addBio}>{t.profile.addBio}</Text>
            </Pressable>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.profile.progressLabel}
          onPress={() => router.push('/progress')}
          style={({ pressed }) => [styles.progressCard, pressed && styles.progressPressed]}>
          <View style={styles.progressTexts}>
            <Text style={styles.progressTitle}>{t.profile.progress}</Text>
            <Text style={styles.progressSubtitle}>{t.profile.progressSubtitle}</Text>
          </View>
          <Image
            source={require('@/assets/figma/icon-chevron.svg')}
            style={styles.progressChevron}
            tintColor={colors.neutral50}
          />
        </Pressable>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t.profile.yourData}</Text>
          <View style={styles.row}>
            <MetricTile label={t.profile.weight} value={num(profile.weight_kg)} unit={profile.weight_kg != null ? 'kg' : undefined} />
            <MetricTile label={t.profile.height} value={num(profile.height_cm)} unit={profile.height_cm != null ? 'cm' : undefined} />
          </View>
          <View style={styles.row}>
            <MetricTile label={t.profile.daysPerWeek} value={num(profile.training_days_per_week)} />
            <MetricTile label={t.profile.perSession} value={num(profile.session_minutes)} unit={profile.session_minutes ? 'min' : undefined} />
          </View>
          <View style={styles.row}>
            <MetricTile label={t.profile.level} value={levelLabel(profile.level)} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t.profile.goals}</Text>
          <View style={styles.goals}>
            {profile.goals.length === 0 ? (
              <Text style={styles.muted}>{t.profile.noGoals}</Text>
            ) : (
              profile.goals.map((g) => (
                <View key={g} style={styles.goal}>
                  <Text style={styles.goalText}>{goalLabel(g)}</Text>
                </View>
              ))
            )}
          </View>
        </View>

        {/* Solo se muestra si declaró algo; estos datos no son públicos */}
        {(profile.injuries.length > 0 || profile.health_conditions.length > 0) && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t.profile.health}</Text>
            <View style={styles.goals}>
              {profile.injuries.map((i) => (
                <View key={i} style={styles.healthTag}>
                  <Text style={styles.healthText}>{injuryLabel(i)}</Text>
                </View>
              ))}
              {profile.health_conditions.map((c) => (
                <View key={c} style={styles.healthTag}>
                  <Text style={styles.healthText}>{conditionLabel(c)}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.muted}>{t.profile.healthNote}</Text>
          </View>
        )}

        <ThemeSelector />
        <LanguageSelector />

        <View style={styles.actions}>
          <Button title={t.profile.signOut} variant="ghost" onPress={onSignOut} disabled={deleting} />
          <Pressable
            accessibilityRole="button"
            onPress={onDelete}
            disabled={deleting}
            hitSlop={8}
            style={({ pressed }) => [styles.delete, pressed && styles.pressed]}>
            <Text style={styles.deleteText}>{deleting ? t.profile.deleting : t.profile.deleteAccount}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 495, opacity: 0.18 },
  content: { paddingHorizontal: spacing.screenX, gap: 28 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  screenTitle: { ...typography.titleXL, color: colors.neutral50 },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  editIcon: { width: 14, height: 14 },
  editText: { ...typography.bodySmMedium, color: colors.neutral50 },
  pressed: { opacity: 0.75 },
  identity: { alignItems: 'center', gap: 14 },
  names: { alignItems: 'center', gap: 2 },
  name: { ...typography.titleXL, fontSize: 24, color: colors.neutral50, textAlign: 'center' },
  username: { ...typography.meta, fontSize: 14, color: colors.neutral400 },
  bio: { ...typography.bodyMdRegular, color: colors.neutral200, textAlign: 'center', maxWidth: 300 },
  addBio: { ...typography.bodyMdMedium, color: colors.primary300 },
  section: { gap: 10 },
  sectionLabel: { ...typography.overline, fontSize: 11, color: colors.neutral500 },
  row: { flexDirection: 'row', gap: 10 },
  goals: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  goal: { height: 32, paddingHorizontal: 14, borderRadius: 16, justifyContent: 'center', backgroundColor: colors.primary100 },
  goalText: { ...typography.bodySmMedium, color: colors.onPrimarySoft },
  progressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.primary300,
  },
  progressPressed: { opacity: 0.85 },
  progressTexts: { flex: 1, gap: 2 },
  progressTitle: { ...typography.cardTitleMd, color: colors.neutral50 },
  progressSubtitle: { ...typography.bodySmRegular, color: colors.neutral400 },
  // icon-chevron apunta a la izquierda
  progressChevron: { width: 18, height: 18, transform: [{ rotate: '180deg' }] },
  healthTag: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
    justifyContent: 'center',
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  healthText: { ...typography.bodySmMedium, color: colors.neutral100 },
  muted: { ...typography.bodyMdRegular, color: colors.neutral500 },
  actions: { gap: 18, alignItems: 'center' },
  delete: { paddingVertical: 6, borderRadius: radii.xs },
  deleteText: { ...typography.bodyMdMedium, color: colors.primary500 },
}));
