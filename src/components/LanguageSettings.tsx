import { useLanguageChoice, useStrings } from '../hooks/useStrings';
import { LANGUAGES, browserLanguage, setLanguageChoice } from '../lib/language';
import type { Language, LanguageChoice } from '../lib/language';
import { useDefaultTerms } from '../hooks/useDefaultTerms';
import { setDefaultTerms } from '../lib/termsDefault';
import TermsSettings from './TermsSettings';
import { SettingName, SettingsGroup, SettingsRadio, SettingsRadios, SettingsRule } from '@/components/ui/settings';

/** The Language section of Settings: which language the interface speaks. */
export default function LanguageSettings() {
  const t = useStrings();
  const choice = useLanguageChoice();
  const defaultTerms = useDefaultTerms();
  const options: { value: LanguageChoice; label: string }[] = [
    { value: 'auto', label: t.settings.followBrowser(LANGUAGES[browserLanguage()].name) },
    ...(Object.keys(LANGUAGES) as Language[]).map((code) => ({
      value: code,
      label: LANGUAGES[code].name,
    })),
  ];

  return (
    <>
      <SettingsGroup>
        <SettingName>{t.settings.interfaceLanguage}</SettingName>
        <SettingsRadios aria-label={t.settings.interfaceLanguage}>
          {options.map((option) => (
            <SettingsRadio
              key={option.value}
              name="interface-language"
              checked={choice === option.value}
              onChange={() => setLanguageChoice(option.value)}
            >
              {/* Each language names itself, so it can be found from any other. */}
              <span lang={option.value === 'auto' ? undefined : option.value}>{option.label}</span>
            </SettingsRadio>
          ))}
        </SettingsRadios>
      </SettingsGroup>
      <SettingsRule />
      <TermsSettings
        name={t.settings.termsDefault}
        value={defaultTerms}
        onChange={setDefaultTerms}
      />
    </>
  );
}
