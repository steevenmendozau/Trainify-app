// AuthService — reglas de negocio de registro, inicio de sesión y recuperación de contraseña (CU-01, CU-02, CU-03).
// Valida antes de llamar al repositorio y traduce los errores de Supabase a mensajes para el usuario.
import { strings } from '@/i18n';
import type { Strings } from '@/i18n/es';
import { authRepository } from '@/repositories/auth.repository';

export class AuthError extends Error {
  constructor(
    message: string,
    public field?: 'username' | 'email' | 'password' | 'confirm',
  ) {
    super(message);
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-z0-9_.]{3,30}$/; // mismo CHECK que user_profiles.username
const MIN_PASSWORD = 8; // igual que Auth → Password settings

// Códigos de error de Supabase Auth → mensaje para el usuario, en el idioma activo
// (https://supabase.com/docs/guides/auth/debugging/error-codes)
type ErrorKey = Exclude<keyof Strings['auth']['errors'], 'weakPassword' | 'passwordMin'>;
const AUTH_ERRORS: Record<string, [ErrorKey | 'weakPassword', AuthError['field']?]> = {
  invalid_credentials: ['invalidCredentials'], // CU-02 FA-1: mensaje genérico
  email_not_confirmed: ['emailNotConfirmed'],
  user_already_exists: ['emailExists', 'email'],
  email_exists: ['emailExists', 'email'],
  email_address_invalid: ['emailInvalid', 'email'],
  email_address_not_authorized: ['emailNotAuthorized', 'email'],
  weak_password: ['weakPassword', 'password'],
  over_email_send_rate_limit: ['emailRateLimit'],
  over_request_rate_limit: ['requestRateLimit'],
  signup_disabled: ['signupDisabled'],
  same_password: ['samePassword', 'password'],
  otp_expired: ['linkExpired'],
  flow_state_expired: ['linkExpired'],
  session_not_found: ['linkInvalid'],
};

const err = (key: ErrorKey, field?: AuthError['field']) => new AuthError(strings().auth.errors[key], field);

function knownError(code: string | undefined | null): AuthError | undefined {
  const entry = code ? AUTH_ERRORS[code] : undefined;
  if (!entry) return undefined;
  const [key, field] = entry;
  return key === 'weakPassword' ? new AuthError(strings().auth.errors.weakPassword(MIN_PASSWORD), field) : err(key, field);
}

const invalidRecoveryLink = () => err('linkUsed');

/** Parámetros del enlace, vengan en la query (?code=…) o en el fragmento (#access_token=…). */
function linkParams(url: string) {
  const params = new URLSearchParams();
  for (const part of [url.split('#')[1], url.split('#')[0]!.split('?')[1]]) {
    new URLSearchParams(part ?? '').forEach((value, key) => params.set(key, value));
  }
  return params;
}

function mapSupabaseError(error: { message: string; code?: string }): AuthError {
  const known = knownError(error.code);
  if (known) return known;
  const m = error.message.toLowerCase();
  if (m.includes('network') || m.includes('fetch')) return err('offline'); // CU-01 FE-1
  return err('unknown');
}

export const authService = {
  async signIn(emailRaw: string, password: string) {
    const email = emailRaw.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw err('emailRequired', 'email');
    if (!password) throw err('passwordRequired', 'password');

    const { data, error } = await authRepository.signIn(email, password);
    if (error) throw mapSupabaseError(error);
    return data.session;
  },

  /** Devuelve needsEmailConfirmation = true cuando el proyecto exige confirmar el correo. */
  async signUp(input: { username: string; email: string; password: string; confirm: string }) {
    const username = input.username.trim().toLowerCase();
    const email = input.email.trim().toLowerCase();

    if (!USERNAME_RE.test(username))
      throw err('usernameFormat', 'username');
    if (!EMAIL_RE.test(email)) throw err('emailRequired', 'email');
    if (input.password.length < MIN_PASSWORD)
      throw new AuthError(strings().auth.errors.passwordMin(MIN_PASSWORD), 'password');
    if (input.password !== input.confirm) throw err('passwordsDontMatch', 'confirm');

    const { data: available, error: availabilityError } = await authRepository.isUsernameAvailable(username);
    if (availabilityError) throw mapSupabaseError(availabilityError);
    if (!available) throw err('usernameTaken', 'username'); // CU-01 FA-1

    const { data, error } = await authRepository.signUp(email, input.password, username);
    if (error) throw mapSupabaseError(error);
    return { session: data.session, needsEmailConfirmation: !data.session };
  },

  async requestPasswordReset(emailRaw: string) {
    const email = emailRaw.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw err('resetEmailRequired', 'email');
    const { error } = await authRepository.resetPassword(email);
    // CU-03 FA-1: no se revela si el correo existe
    if (error && error.code !== 'user_not_found') throw mapSupabaseError(error);
  },

  async signOut() {
    await authRepository.signOut();
  },

  /**
   * CU-03: abre la sesión de recuperación que trae el enlace del correo (trainify://reset-password).
   * Si el enlace no trae tokens pero ya hay sesión (se abrió de nuevo la pantalla), sirve igual.
   */
  async startPasswordRecovery(url: string | null) {
    const params = linkParams(url ?? '');
    if (params.get('error_code') || params.get('error')) {
      throw knownError(params.get('error_code')) ?? invalidRecoveryLink();
    }
    const code = params.get('code');
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');

    if (code) {
      const { error } = await authRepository.exchangeCodeForSession(code);
      if (error) throw knownError(error.code) ?? invalidRecoveryLink();
      return;
    }
    if (accessToken && refreshToken) {
      const { error } = await authRepository.setSession(accessToken, refreshToken);
      if (error) throw knownError(error.code) ?? invalidRecoveryLink();
      return;
    }
    const { data } = await authRepository.getSession();
    if (!data.session) throw invalidRecoveryLink();
  },

  /** Guarda la contraseña nueva y cierra la sesión para que entre con ella (RF-03). */
  async updatePassword(password: string, confirm: string) {
    if (password.length < MIN_PASSWORD)
      throw new AuthError(strings().auth.errors.passwordMin(MIN_PASSWORD), 'password');
    if (password !== confirm) throw err('passwordsDontMatch', 'confirm');

    const { error } = await authRepository.updatePassword(password);
    if (error) throw mapSupabaseError(error);
    await authRepository.signOut('local');
  },
};
