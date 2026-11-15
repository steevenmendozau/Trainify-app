// Figma: "Registro" 127:564 — CU-01 Registrarse.
// Nota: en el diseño el primer campo dice {t.auth.email} pero lleva ícono de usuario;
// se interpreta como el nombre de usuario (CU-01 pide email + username + contraseña).
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { AuthScreen } from '@/components/ui/auth-screen';
import { AuthSwitchLink } from '@/components/ui/auth-switch-link';
import { Button } from '@/components/ui/button';
import { ScreenTitle } from '@/components/ui/screen-title';
import { SocialButtons } from '@/components/ui/social-buttons';
import { TextField } from '@/components/ui/text-field';
import { notify } from '@/lib/notify';
import { AuthError, authService } from '@/services/auth.service';
import { typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

type Field = 'username' | 'email' | 'password' | 'confirm';
// Los íconos de Registro van al 56 % de opacidad en el diseño
const ICON_OPACITY = 0.56;

export default function RegisterScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const [form, setForm] = useState<Record<Field, string>>({ username: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (field: Field) => (value: string) => setForm((f) => ({ ...f, [field]: value }));

  const onSubmit = async () => {
    setErrors({});
    setFormError(null);
    setLoading(true);
    try {
      const { needsEmailConfirmation } = await authService.signUp(form);
      if (needsEmailConfirmation) {
        notify(
          t.auth.confirmEmailTitle,
          t.auth.confirmEmailBody(form.email.trim().toLowerCase()),
          () => router.replace('/login'),
        );
      }
      // Si no hace falta confirmar, ya hay sesión: el layout raíz lleva al onboarding
    } catch (err) {
      if (err instanceof AuthError && err.field) setErrors({ [err.field]: err.message });
      else setFormError(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      footer={
        <>
          <SocialButtons />
          <AuthSwitchLink question={t.auth.alreadyHaveAccount} action={t.auth.signIn} href="/login" />
        </>
      }>
      <View style={styles.form}>
        <ScreenTitle title={t.auth.registerTitle} subtitle={t.auth.registerSubtitle} />

        <View style={styles.fields}>
          <TextField
            icon={require('@/assets/figma/icon-user.svg')}
            placeholder={t.auth.username}
            value={form.username}
            onChangeText={set('username')}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username-new"
            textContentType="username"
            error={errors.username}
          />
          <TextField
            icon={require('@/assets/figma/icon-mail.svg')}
            iconOpacity={ICON_OPACITY}
            placeholder={t.auth.email}
            value={form.email}
            onChangeText={set('email')}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            error={errors.email}
          />
          <TextField
            icon={require('@/assets/figma/icon-lock.svg')}
            iconOpacity={ICON_OPACITY}
            placeholder={t.auth.newPassword}
            value={form.password}
            onChangeText={set('password')}
            secure
            autoComplete="new-password"
            textContentType="newPassword"
            error={errors.password}
          />
          <TextField
            icon={require('@/assets/figma/icon-lock.svg')}
            iconOpacity={ICON_OPACITY}
            placeholder={t.auth.confirmPassword}
            value={form.confirm}
            onChangeText={set('confirm')}
            secure
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={onSubmit}
            error={errors.confirm}
          />
          <Text style={styles.privacy}>{t.auth.privacy}</Text>
        </View>

        {!!formError && <Text style={styles.formError}>{formError}</Text>}
        <Button title={t.auth.createAccount} onPress={onSubmit} loading={loading} />
      </View>
    </AuthScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  form: { gap: 23 },
  fields: { gap: 12 },
  privacy: { ...typography.bodySmRegular, color: colors.neutral500 },
  formError: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center', marginBottom: -8 },
}));
