// Comparte tu logro — Figma 210:725. Se abre desde "Compartir logro" del resumen de sesión.
// La tarjeta se convierte en imagen (react-native-view-shot) y se comparte con el menú del
// sistema: desde Expo Go no se puede abrir Instagram/Facebook/WhatsApp con la imagen directo,
// así que los cuatro botones abren el mismo menú y ahí se elige la app.
// En web no hay archivo de imagen: se comparte el texto del resumen y "Guardar imagen" avisa.
import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AchievementCard, type CardVariant } from '@/components/share/achievement-card';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { notify } from '@/lib/notify';
import { canSaveImages, saveImageToLibrary } from '@/lib/save-image';
import { useAuth } from '@/providers/auth-provider';
import { sessionService, type Achievement } from '@/services/session.service';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { currentLocale, strings, useI18n } from '@/i18n';

const VARIANTS: CardVariant[] = ['bold', 'minimal', 'data'];

type Target = { key: 'instagram' | 'facebook' | 'whatsapp' | 'more'; icon: ImageSource; background?: string };

// Instagram trae su propio fondo degradado en el SVG; el resto es un ícono blanco sobre color
const TARGETS: Target[] = [
  { key: 'instagram', icon: require('@/assets/figma/share-instagram.svg') },
  { key: 'facebook', icon: require('@/assets/figma/share-facebook.svg'), background: '#0866FF' },
  { key: 'whatsapp', icon: require('@/assets/figma/share-whatsapp.svg'), background: '#32D851' },
  { key: 'more', icon: require('@/assets/figma/share-more.svg') },
];

const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

export default function ShareAchievementScreen() {
  const { t } = useI18n();
  const s = t.session.shareCard;
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const { session, profile } = useAuth();
  const cardRef = useRef<ComponentRef<typeof View>>(null);

  const [achievement, setAchievement] = useState<Achievement | null>(null);
  const [variant, setVariant] = useState<CardVariant>('bold');
  const [busy, setBusy] = useState(false);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    sessionService
      .achievement(sessionId, userId)
      .then(setAchievement)
      .catch(() => notify(strings().common.oops, strings().loadErrors.summary));
  }, [sessionId, userId]);

  if (!achievement) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={colors.primary500} />
      </View>
    );
  }

  const dateLabel =
    !achievement.startedAt || isToday(achievement.startedAt)
      ? s.today
      : new Date(achievement.startedAt).toLocaleDateString(currentLocale(), { day: 'numeric', month: 'short' });

  const capture = () => captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile' });

  const shareText = () => {
    const summary = t.session.summary;
    const lines = [
      summary.shareFinished(achievement.playlistName),
      summary.shareStats(achievement.minutes, achievement.sets, achievement.volume),
      achievement.record ? summary.shareRecord(achievement.record.exercise, achievement.record.weightKg) : '',
    ];
    return Share.share({ message: lines.filter(Boolean).join('\n') });
  };

  const onShare = async () => {
    setBusy(true);
    try {
      if (Platform.OS === 'web' || !(await Sharing.isAvailableAsync())) {
        await shareText();
      } else {
        await Sharing.shareAsync(await capture(), { mimeType: 'image/png', UTI: 'public.png', dialogTitle: s.title });
      }
    } catch {
      notify(t.common.oops, s.error);
    } finally {
      setBusy(false);
    }
  };

  const onSave = async () => {
    if (!canSaveImages) {
      notify(s.save, s.webSaveUnavailable);
      return;
    }
    setBusy(true);
    try {
      if (await saveImageToLibrary(await capture())) notify(s.savedTitle, s.savedBody);
      else notify(s.permissionTitle, s.permissionBody);
    } catch {
      notify(t.common.oops, s.error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        pointerEvents="none"
        colors={[colors.primary500, colors.neutral900]}
        locations={[0.256, 0.999]}
        style={styles.glow}
      />
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={() => router.back()} />
        <Text style={styles.title} accessibilityRole="header">
          {s.title}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <AchievementCard
          ref={cardRef}
          achievement={achievement}
          variant={variant}
          username={profile?.username ?? ''}
          photoUrl={profile?.photo_url ?? null}
          dateLabel={dateLabel}
        />

        <View style={styles.variants} accessibilityRole="radiogroup" accessibilityLabel={s.stylesLabel}>
          {VARIANTS.map((v) => {
            const active = v === variant;
            return (
              <Pressable
                key={v}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                onPress={() => setVariant(v)}
                style={({ pressed }) => [styles.variant, active && styles.variantActive, pressed && styles.pressed]}>
                <Text style={[styles.variantText, active && styles.variantTextActive]}>{s.styles[v]}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.targets}>
          {TARGETS.map((target) => (
            <Pressable
              key={target.key}
              accessibilityRole="button"
              accessibilityLabel={target.key === 'more' ? s.more : s.shareTo(s[target.key])}
              disabled={busy}
              onPress={onShare}
              style={({ pressed }) => [styles.target, pressed && styles.pressed]}>
              {target.key === 'instagram' ? (
                <Image source={target.icon} style={styles.targetTile} />
              ) : (
                <View style={[styles.targetTile, { backgroundColor: target.background ?? colors.neutral800 }]}>
                  <Image
                    source={target.icon}
                    style={target.key === 'more' ? styles.moreIcon : styles.targetIcon}
                    tintColor={target.key === 'more' ? colors.neutral50 : undefined}
                  />
                </View>
              )}
              <Text style={styles.targetLabel}>{s[target.key]}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.spacer} />
        <Button
          title={s.save}
          variant="secondary"
          icon={require('@/assets/figma/share-download.svg')}
          loading={busy}
          onPress={onSave}
        />
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  center: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 605, opacity: 0.18 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screenX,
    paddingBottom: 27,
  },
  title: {
    fontFamily: fontFamilies.clashSemibold,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: -0.16,
    color: colors.neutral50,
  },
  headerSpacer: { width: 32 },
  content: { flexGrow: 1, paddingHorizontal: spacing.screenX, gap: 24 },
  variants: { flexDirection: 'row', gap: 13 },
  variant: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 99,
    alignItems: 'center',
    backgroundColor: colors.neutral800,
  },
  variantActive: { backgroundColor: colors.neutral50 },
  variantText: { fontFamily: fontFamilies.hankenRegular, fontWeight: '600', fontSize: 13, color: colors.neutral100 },
  variantTextActive: { color: colors.neutral900 },
  pressed: { opacity: 0.8 },
  targets: { flexDirection: 'row', justifyContent: 'space-between' },
  target: { width: 64, alignItems: 'center', gap: 8 },
  targetTile: { width: 56, height: 56, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  targetIcon: { width: 22, height: 22 },
  moreIcon: { width: 16.5, height: 17.4 },
  targetLabel: { ...typography.bodySmMedium, color: colors.neutral400, textAlign: 'center' },
  spacer: { flexGrow: 1 },
}));
