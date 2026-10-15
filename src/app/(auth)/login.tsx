// Figma: "Login" 127:421 — CU-02 Iniciar sesión, CU-03 Recuperar contraseña.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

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

type FieldErrors = Partial<Record<'email' | 'password', string>>;

export default function LoginScreen() {
  const styles = useStyles();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleError = (err: unknown) => {
    if (err instanceof AuthError && (err.field === 'email' || err.field === 'password')) {
      setErrors({ [err.field]: err.message });
    } else {
      setFormError(err instanceof Error ? err.message : 'Ocurrió un error.');
    }
  };

  const onSubmit = async () => {
    setErrors({});
    setFormError(null);
    setLoading(true);
    try {
      await authService.signIn(email, password);
      // El layout raíz detecta la sesión y redirige (onboarding o inicio)
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  };

  const onForgotPassword = async () => {
    setErrors({});
    setFormError(null);
    try {
      await authService.requestPasswordReset(email);
      notify(
        'Revisa tu correo',
        'Si existe una cuenta con ese correo, te enviamos un enlace para restablecer tu contraseña.',
      );
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <AuthScreen
      footer={
        <>
          <SocialButtons />
          <AuthSwitchLink question="¿No tienes cuenta?" action="Crear cuenta" href="/register" />
        </>
      }>
      <View style={styles.form}>
        <ScreenTitle title="Bienvenido de nuevo" subtitle="Inicia sesión para seguir con tu racha." />

        <View style={styles.fields}>
          <TextField
            icon={require('@/assets/figma/icon-mail.svg')}
            placeholder="Correo electrónico"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="next"
            error={errors.email}
          />
          <TextField
            icon={require('@/assets/figma/icon-lock.svg')}
            placeholder="Contraseña"
            value={password}
            onChangeText={setPassword}
            secure
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={onSubmit}
            error={errors.password}
          />
          <Pressable accessibilityRole="button" onPress={onForgotPassword} style={styles.forgot} hitSlop={8}>
            <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
          </Pressable>
        </View>

        {!!formError && <Text style={styles.formError}>{formError}</Text>}
        <Button title="Iniciar sesión" onPress={onSubmit} loading={loading} />
      </View>
    </AuthScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  form: { gap: 23 },
  fields: { gap: 12 },
  forgot: { alignSelf: 'flex-end' },
  forgotText: { ...typography.bodySmMedium, color: colors.primary300 },
  formError: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center', marginBottom: -8 },
}));
