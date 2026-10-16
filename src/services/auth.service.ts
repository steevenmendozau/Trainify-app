// AuthService — reglas de negocio de registro, inicio de sesión y recuperación de contraseña (CU-01, CU-02, CU-03).
// Valida antes de llamar al repositorio y traduce los errores de Supabase a mensajes para el usuario.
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

// Códigos de error de Supabase Auth → mensaje para el usuario
// (https://supabase.com/docs/guides/auth/debugging/error-codes)
const AUTH_ERRORS: Record<string, AuthError> = {
  invalid_credentials: new AuthError('Correo o contraseña incorrectos.'), // CU-02 FA-1: mensaje genérico
  email_not_confirmed: new AuthError('Confirma tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.'),
  user_already_exists: new AuthError('Ya existe una cuenta con este correo.', 'email'),
  email_exists: new AuthError('Ya existe una cuenta con este correo.', 'email'),
  email_address_invalid: new AuthError('Ese correo no es válido o no puede recibir mensajes.', 'email'),
  email_address_not_authorized: new AuthError('No podemos enviar correos a esa dirección por ahora.', 'email'),
  weak_password: new AuthError(`La contraseña es muy débil. Usa al menos ${MIN_PASSWORD} caracteres.`, 'password'),
  over_email_send_rate_limit: new AuthError('Enviamos demasiados correos. Espera unos minutos e intenta de nuevo.'),
  over_request_rate_limit: new AuthError('Demasiados intentos. Espera un momento y vuelve a intentar.'),
  signup_disabled: new AuthError('El registro está deshabilitado temporalmente.'),
  same_password: new AuthError('La nueva contraseña debe ser distinta a la anterior.', 'password'),
  otp_expired: new AuthError('El enlace ya expiró. Pide uno nuevo desde "¿Olvidaste tu contraseña?".'),
  flow_state_expired: new AuthError('El enlace ya expiró. Pide uno nuevo desde "¿Olvidaste tu contraseña?".'),
  session_not_found: new AuthError('El enlace ya no es válido. Pide uno nuevo desde "¿Olvidaste tu contraseña?".'),
};

const INVALID_RECOVERY_LINK = new AuthError('El enlace no es válido o ya se usó. Pide uno nuevo desde "¿Olvidaste tu contraseña?".');

/** Parámetros del enlace, vengan en la query (?code=…) o en el fragmento (#access_token=…). */
function linkParams(url: string) {
  const params = new URLSearchParams();
  for (const part of [url.split('#')[1], url.split('#')[0]!.split('?')[1]]) {
    new URLSearchParams(part ?? '').forEach((value, key) => params.set(key, value));
  }
  return params;
}

function mapSupabaseError(error: { message: string; code?: string }): AuthError {
  if (error.code && AUTH_ERRORS[error.code]) return AUTH_ERRORS[error.code];
  const m = error.message.toLowerCase();
  if (m.includes('network') || m.includes('fetch')) return new AuthError('Sin conexión a internet.'); // CU-01 FE-1
  return new AuthError('Ocurrió un error. Intenta de nuevo.');
}

export const authService = {
  async signIn(emailRaw: string, password: string) {
    const email = emailRaw.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new AuthError('Ingresa un correo válido.', 'email');
    if (!password) throw new AuthError('Ingresa tu contraseña.', 'password');

    const { data, error } = await authRepository.signIn(email, password);
    if (error) throw mapSupabaseError(error);
    return data.session;
  },

  /** Devuelve needsEmailConfirmation = true cuando el proyecto exige confirmar el correo. */
  async signUp(input: { username: string; email: string; password: string; confirm: string }) {
    const username = input.username.trim().toLowerCase();
    const email = input.email.trim().toLowerCase();

    if (!USERNAME_RE.test(username))
      throw new AuthError('Usa de 3 a 30 caracteres: letras, números, "_" o ".".', 'username');
    if (!EMAIL_RE.test(email)) throw new AuthError('Ingresa un correo válido.', 'email');
    if (input.password.length < MIN_PASSWORD)
      throw new AuthError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`, 'password');
    if (input.password !== input.confirm) throw new AuthError('Las contraseñas no coinciden.', 'confirm');

    const { data: available, error: availabilityError } = await authRepository.isUsernameAvailable(username);
    if (availabilityError) throw mapSupabaseError(availabilityError);
    if (!available) throw new AuthError('Ese nombre de usuario ya está en uso.', 'username'); // CU-01 FA-1

    const { data, error } = await authRepository.signUp(email, input.password, username);
    if (error) throw mapSupabaseError(error);
    return { session: data.session, needsEmailConfirmation: !data.session };
  },

  async requestPasswordReset(emailRaw: string) {
    const email = emailRaw.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new AuthError('Escribe tu correo arriba para enviarte el enlace.', 'email');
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
      throw AUTH_ERRORS[params.get('error_code') ?? ''] ?? INVALID_RECOVERY_LINK;
    }
    const code = params.get('code');
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');

    if (code) {
      const { error } = await authRepository.exchangeCodeForSession(code);
      if (error) throw AUTH_ERRORS[error.code ?? ''] ?? INVALID_RECOVERY_LINK;
      return;
    }
    if (accessToken && refreshToken) {
      const { error } = await authRepository.setSession(accessToken, refreshToken);
      if (error) throw AUTH_ERRORS[error.code ?? ''] ?? INVALID_RECOVERY_LINK;
      return;
    }
    const { data } = await authRepository.getSession();
    if (!data.session) throw INVALID_RECOVERY_LINK;
  },

  /** Guarda la contraseña nueva y cierra la sesión para que entre con ella (RF-03). */
  async updatePassword(password: string, confirm: string) {
    if (password.length < MIN_PASSWORD)
      throw new AuthError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`, 'password');
    if (password !== confirm) throw new AuthError('Las contraseñas no coinciden.', 'confirm');

    const { error } = await authRepository.updatePassword(password);
    if (error) throw mapSupabaseError(error);
    await authRepository.signOut('local');
  },
};
