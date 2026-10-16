// Contraseña nueva (RF-03; CU-03). Aquí llega el enlace del correo: trainify://reset-password.
// Vive fuera de los grupos protegidos porque al abrir el enlace la app recibe una sesión de
// recuperación, y con sesión las pantallas de (auth) no están disponibles.
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { AuthScreen } from '@/components/ui/auth-screen';
import { Button } from '@/components/ui/button';
import { ScreenTitle } from '@/components/ui/screen-title';
import { TextField } from '@/components/ui/text-field';
import { notify } from '@/lib/notify';
import { AuthError, authService } from '@/services/auth.service';
import { typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

type FieldErrors = Partial<Record<'password' | 'confirm', string>>;

const toLogin = () => router.replace('/login');

export default function ResetPasswordScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const url = Linking.useURL();
  const [status, setStatus] = useState<'checking' | 'ready' | 'invalid'>('checking');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // useURL empieza en null y luego trae el enlace con el que se abrió la app
  useEffect(() => {
    if (url === null) return;
    authService
      .startPasswordRecovery(url)
      .then(() => setStatus('ready'))
      .catch((err) => {
        setLinkError(err instanceof Error ? err.message : strings().auth.resetInvalidFallback);
        setStatus('invalid');
      });
  }, [url]);

  const onSubmit = async () => {
    setErrors({});
    setFormError(null);
    setSaving(true);
    try {
      await authService.updatePassword(password, confirm);
      notify(t.auth.resetDoneTitle, t.auth.resetDoneBody, toLogin);
    } catch (err) {
      if (err instanceof AuthError && (err.field === 'password' || err.field === 'confirm')) {
        setErrors({ [err.field]: err.message });
      } else {
        setFormError(err instanceof Error ? err.message : t.common.genericError);
      }
      setSaving(false);
    }
  };

  if (status === 'checking') {
    return (
      <AuthScreen showBack={false}>
        <ActivityIndicator color={colors.primary500} style={styles.loader} />
      </AuthScreen>
    );
  }

  if (status === 'invalid') {
    return (
      <AuthScreen onBack={toLogin}>
        <View style={styles.form}>
          <ScreenTitle title={t.auth.resetInvalidTitle} subtitle={linkError ?? undefined} />
          <Button title={t.auth.backToLogin} onPress={toLogin} />
        </View>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen onBack={toLogin}>
      <View style={styles.form}>
        <ScreenTitle title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle} />

        <View style={styles.fields}>
          <TextField
            icon={require('@/assets/figma/icon-lock.svg')}
            placeholder={t.auth.resetNew}
            value={password}
            onChangeText={setPassword}
            secure
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            error={errors.password}
          />
          <TextField
            icon={require('@/assets/figma/icon-lock.svg')}
            placeholder={t.auth.resetConfirm}
            value={confirm}
            onChangeText={setConfirm}
            secure
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={onSubmit}
            error={errors.confirm}
          />
        </View>

        {!!formError && <Text style={styles.formError}>{formError}</Text>}
        <Button title={t.auth.resetSave} onPress={onSubmit} loading={saving} />
      </View>
    </AuthScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  loader: { marginTop: 80 },
  form: { gap: 23 },
  fields: { gap: 12 },
  formError: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center', marginBottom: -8 },
}));
