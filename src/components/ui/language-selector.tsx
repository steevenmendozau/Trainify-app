// Selector de idioma: Sistema / Español / English. Se guarda en el dispositivo.
// Los nombres de los idiomas van siempre en su propio idioma, para que se reconozcan en cualquier caso.
import { SettingSelector } from '@/components/ui/setting-selector';
import { useI18n } from '@/i18n';

export function LanguageSelector() {
  const { t, preference, setPreference } = useI18n();
  return (
    <SettingSelector
      label={t.ui.language}
      value={preference}
      onChange={setPreference}
      options={[
        { value: 'system', label: t.ui.languageSystem },
        { value: 'es', label: 'Español' },
        { value: 'en', label: 'English' },
      ]}
    />
  );
}
