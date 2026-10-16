// Selector de apariencia: Sistema / Claro / Oscuro. Se guarda en el dispositivo.
import { SettingSelector } from '@/components/ui/setting-selector';
import { useI18n } from '@/i18n';
import { useTheme } from '@/theme';

export function ThemeSelector() {
  const { t } = useI18n();
  const { preference, setPreference } = useTheme();
  return (
    <SettingSelector
      label={t.ui.appearance}
      value={preference}
      onChange={setPreference}
      options={[
        { value: 'system', label: t.ui.themeSystem },
        { value: 'light', label: t.ui.themeLight },
        { value: 'dark', label: t.ui.themeDark },
      ]}
    />
  );
}
