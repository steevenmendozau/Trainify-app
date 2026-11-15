// Idioma de la app: Español o English. El usuario elige "Sistema", "Español" o "English" en el perfil
// (se recuerda entre sesiones); con "Sistema" se sigue el idioma del teléfono.
//   en componentes:  const { t, lang } = useI18n();   <Text>{t.home.forYou}</Text>
//   en servicios:    strings().errors.network          (no son componentes, leen el idioma activo)
// Los textos viven en es.ts (el original) y en.ts, que TypeScript obliga a tener las mismas claves.
import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { en } from '@/i18n/en';
import { es, type Strings } from '@/i18n/es';
import { secureStorage } from '@/lib/secure-storage';

export type Language = 'es' | 'en';
export type LanguagePreference = 'system' | Language;

const STORAGE_KEY = 'trainify.language';
const dictionaries: Record<Language, Strings> = { es, en };

function deviceLanguage(): Language {
  const locale = Intl.DateTimeFormat().resolvedOptions().locale ?? 'es';
  return locale.toLowerCase().startsWith('en') ? 'en' : 'es';
}

const resolve = (preference: LanguagePreference): Language => (preference === 'system' ? deviceLanguage() : preference);

// Idioma activo para el código que no es React (servicios). Lo actualiza el provider.
let active: Language = deviceLanguage();

/** Textos del idioma activo, para servicios y funciones fuera de componentes. */
export const strings = (): Strings => dictionaries[active];
export const currentLanguage = (): Language => active;
/** Locale para Intl (fechas, números) */
export const currentLocale = () => (active === 'en' ? 'en-US' : 'es');

type I18nState = {
  t: Strings;
  lang: Language;
  preference: LanguagePreference;
  setPreference: (preference: LanguagePreference) => void;
};

const I18nContext = createContext<I18nState | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<LanguagePreference>('system');

  // El idioma activo de los servicios se actualiza junto con la preferencia, antes del render que la usa
  useEffect(() => {
    secureStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved !== 'es' && saved !== 'en' && saved !== 'system') return;
      active = resolve(saved);
      setPreferenceState(saved);
    });
  }, []);

  const setPreference = useCallback((next: LanguagePreference) => {
    active = resolve(next);
    setPreferenceState(next);
    secureStorage.setItem(STORAGE_KEY, next);
  }, []);

  const lang = resolve(preference);

  const value = useMemo(() => ({ t: dictionaries[lang], lang, preference, setPreference }), [lang, preference, setPreference]);
  // Los textos de pantalla cambian al instante. Los que arma un servicio (motivos de las recomendaciones,
  // mensajes de error) salen en el idioma nuevo la próxima vez que la pantalla carga sus datos.
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n debe usarse dentro de <LanguageProvider>');
  return ctx;
}

/** Nombre del ejercicio en el idioma activo. Los personalizados no tienen traducción. */
export function exerciseName(exercise: { name: string; name_es?: string | null }, lang: Language = active) {
  return lang === 'es' ? (exercise.name_es ?? exercise.name) : exercise.name;
}

/** Copia del ejercicio con `name` en el idioma activo (para los objetos que arman los servicios). */
export function localizeExercise<T extends { name: string; name_es?: string | null }>(exercise: T): T {
  return { ...exercise, name: exerciseName(exercise) };
}

/** Bloques de una rutina con el nombre de cada ejercicio en el idioma activo. */
export function localizeBlocks<T extends { exercise: { name: string; name_es?: string | null } | null }>(blocks: T[]): T[] {
  return blocks.map((b) => (b.exercise ? { ...b, exercise: localizeExercise(b.exercise) } : b));
}

/**
 * Vuelve a montar su contenido cuando cambia el idioma. El React Compiler memoriza lo que calculan
 * los componentes según sus props y estado, y no sabe que las etiquetas dependen del idioma activo;
 * al volver a montar, todo se calcula de nuevo en el idioma elegido. Se usa como screenLayout de las
 * pestañas, que son lo que está montado cuando el usuario cambia el idioma desde el perfil.
 */
export function LanguageScope({ children }: { children: ReactNode }) {
  const { lang } = useI18n();
  return <Fragment key={lang}>{children}</Fragment>;
}
