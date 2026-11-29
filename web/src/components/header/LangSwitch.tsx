import { LANGS, setLang, useLang, useT } from '../../i18n';
import { Segmented, type SegOption } from '../ui/Segmented';

const OPTIONS: readonly SegOption<(typeof LANGS)[number]['value']>[] = LANGS.map(l => ({ value: l.value, label: l.label, title: l.name, className: 'font-mono' }));

/** English / Macedonian. On a phone it sits at the right end of the brand row. */
export function LangSwitch() {
  const t = useT();
  return <Segmented options={OPTIONS} value={useLang()} onChange={setLang} label={t('Language')} className="max-md:ml-auto" />;
}
