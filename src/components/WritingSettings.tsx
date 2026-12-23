import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { useWritingPrefs } from '../hooks/useWritingPrefs';
import { useStrings } from '../hooks/useStrings';
import { SUCCESSOR } from '../lib/elementRules';
import { useDefaultTerms } from '../hooks/useDefaultTerms';
import { resolveTerms } from '../lib/terms';
import type { ElementType } from '../lib/types';
import {
  cleanWord,
  setWritingPrefs,
  successorOf,
  withSuccessor,
} from '../lib/writingPrefs';
import type { WritingPrefs } from '../lib/writingPrefs';
import SettingToggle from './SettingToggle';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Demo } from '@/components/ui/demo';
import { Input } from '@/components/ui/input';
import { Kbd } from '@/components/ui/kbd';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SettingName, SettingsGroup, SettingsList, SettingsRule } from '@/components/ui/settings';

const CELL = 'border-b border-border py-1.5 text-left';
const HEAD = 'pt-0 text-[9.5px] font-semibold tracking-[1.1px] text-muted-foreground uppercase';

/**
 * The Settings sections that shape typing. Each reads and writes the writing
 * preferences store directly, so SettingsSheet only has to place them.
 */

const TYPES = Object.keys(SUCCESSOR) as ElementType[];

export function TypingSettings() {
  const s = useStrings().settings;
  const prefs = useWritingPrefs();
  const flip = (key: 'smartQuotes' | 'emDash' | 'autoCapitals' | 'autoTypes') => () =>
    setWritingPrefs({ [key]: !prefs[key] });

  return (
    <>
      <SettingToggle
        name={s.smartQuotes}
        demo={s.smartQuotesDemo}
        checked={prefs.smartQuotes}
        onChange={flip('smartQuotes')}
      />
      <SettingToggle
        name={s.emDash}
        demo={s.emDashDemo}
        checked={prefs.emDash}
        onChange={flip('emDash')}
      />
      <SettingToggle
        name={s.autoCapitals}
        demo={s.autoCapitalsDemo}
        checked={prefs.autoCapitals}
        onChange={flip('autoCapitals')}
      />
      <SettingToggle
        name={s.autoTypes}
        demo={s.autoTypesDemo}
        checked={prefs.autoTypes}
        onChange={flip('autoTypes')}
      />
    </>
  );
}

/** Words of your own: the built-in ones listed for reference, yours removable. */
function WordList({
  name,
  builtIn,
  own,
  onChange,
  placeholder,
}: {
  name: string;
  builtIn: string[];
  own: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const s = useStrings().settings;
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const id = useId();

  function add(event: FormEvent) {
    event.preventDefault();
    const word = cleanWord(draft);
    if (!word) return;
    if (builtIn.includes(word) || own.includes(word)) {
      setNote(s.alreadyListed(word));
      return;
    }
    onChange([...own, word]);
    setDraft('');
    setNote(null);
  }

  return (
    <div className="flex flex-col gap-[10px]">
      <SettingName>{name}</SettingName>
      <p className="m-0 text-[11px] leading-[17px] text-muted-foreground">
        <span className="text-foreground">{s.builtIn}</span> {builtIn.join(' · ')}
      </p>
      {own.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label={s.yours(name)}>
          {own.map((word) => (
            <Chip asChild key={word}>
              <li>
              {word}
              <button
                type="button"
                className="size-5 rounded-full bg-transparent text-[14px] leading-none text-muted-foreground hover:bg-border hover:text-foreground"
                aria-label={s.remove(word)}
                onClick={() => onChange(own.filter((w) => w !== word))}
              >
                &times;
              </button>
              </li>
            </Chip>
          ))}
        </ul>
      )}
      <form className="flex max-w-[340px] gap-2" onSubmit={add}>
        <label className="sr-only" htmlFor={id}>
          {s.addTo(name)}
        </label>
        <Input
          id={id}
          className="min-w-0 flex-1 uppercase placeholder:normal-case"
          value={draft}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setDraft(e.target.value);
            setNote(null);
          }}
        />
        <Button type="submit" variant="outline" disabled={!cleanWord(draft)}>
          {s.add}
        </Button>
      </form>
      {note && <p className="m-0 text-[11.5px] text-ext">{note}</p>}
    </div>
  );
}

/**
 * What one kind of completion offers: each case named, with what you type and
 * what it is finished to. The demos line up under the toggle rows' own.
 */
function Completes({ rows }: { rows: { what: string; demo: [string, string] }[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 p-0 pr-14">
      {rows.map((row) => (
        <li key={row.what} className="contents">
          <span className="text-[11.5px] text-muted-foreground">{row.what}</span>
          <Demo value={row.demo} className="justify-self-end" />
        </li>
      ))}
    </ul>
  );
}

export function SuggestionSettings() {
  const s = useStrings().settings;
  const prefs = useWritingPrefs();
  // The built-in words shown are those new scripts start with.
  const terms = resolveTerms(useDefaultTerms());
  // The examples use real words from those lists, so they read as the script will.
  const name = s.completeNamesDemo[1];
  const extension = terms.extensions.find((word) => word.includes('.')) ?? terms.extensions[0];
  // The same in English and German, like the heading sample under Page.
  const place = ['MO', 'MOTEL'];
  const time = terms.times[1] ?? terms.times[0];

  return (
    <>
      <SettingsList>
        <SettingToggle
          name={s.completeNames}
          checked={prefs.completeNames}
          onChange={() => setWritingPrefs({ completeNames: !prefs.completeNames })}
          details={
            <Completes
              rows={[
                { what: s.completes.names, demo: s.completeNamesDemo },
                { what: s.completes.extensions, demo: [`${name} (${extension[0]}`, `${name} (${extension})`] },
              ]}
            />
          }
        />
        <SettingToggle
          name={s.completeHeadings}
          checked={prefs.completeHeadings}
          onChange={() => setWritingPrefs({ completeHeadings: !prefs.completeHeadings })}
          details={
            <Completes
              rows={[
                { what: s.completes.prefixes, demo: [terms.interior[0].toLowerCase(), terms.interior] },
                {
                  what: s.completes.places,
                  demo: [`${terms.interior} ${place[0]}`, `${terms.interior} ${place[1]}`],
                },
                { what: s.completes.times, demo: [`… - ${time.slice(0, 2)}`, `… - ${time}`] },
              ]}
            />
          }
        />
      </SettingsList>
      {/* The same keys take either kind; anything else typed carries on past it. */}
      <p className="m-0 mt-3 flex flex-wrap items-center gap-1 text-[11.5px] text-muted-foreground">
        {s.acceptWith} <Kbd>Tab</Kbd> <Kbd>Enter</Kbd> <Kbd>→</Kbd> {s.orKeepTyping}
      </p>
      <SettingsRule />
      <WordList
        name={s.extensions}
        builtIn={terms.extensions}
        own={prefs.extensions}
        onChange={(extensions) => setWritingPrefs({ extensions })}
        placeholder={s.extensionsExample}
      />
      <SettingsRule />
      <WordList
        name={s.times}
        builtIn={terms.times}
        own={prefs.times}
        onChange={(times) => setWritingPrefs({ times })}
        placeholder={s.timesExample}
      />
    </>
  );
}

export function EnterSettings() {
  const t = useStrings();
  const s = t.settings;
  const prefs: WritingPrefs = useWritingPrefs();
  const changed = Object.keys(prefs.enterAfter).length;

  return (
    <SettingsGroup>
      <table className="w-full max-w-[400px] border-collapse text-[12.5px]">
        <thead>
          <tr>
            <th scope="col" className={cn(CELL, HEAD)}>
              {s.enterAfter}
            </th>
            <th scope="col" className={cn(CELL, HEAD)}>
              {s.enterStarts}
            </th>
          </tr>
        </thead>
        <tbody>
          {TYPES.map((type) => {
            const next = successorOf(type, prefs);
            const custom = next !== SUCCESSOR[type];
            return (
              <tr key={type}>
                <th scope="row" className={cn(CELL, 'font-medium text-foreground')}>
                  {t.elements[type]}
                </th>
                <td className={CELL}>
                  <Select
                    value={next}
                    onValueChange={(value) =>
                      setWritingPrefs(withSuccessor(prefs, type, value as ElementType))
                    }
                  >
                    <SelectTrigger
                      className={cn(custom && 'border-primary')}
                      aria-label={s.enterPick(t.elements[type])}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TYPES.map((option) => (
                        <SelectItem key={option} value={option}>
                          {t.elements[option]}
                          {option === SUCCESSOR[type] ? ` ${s.isDefault}` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex items-center gap-3">
        <Button variant="outline" disabled={changed === 0} onClick={() => setWritingPrefs({ enterAfter: {} })}>
          {s.resetDefaults}
        </Button>
        <span className="text-[11.5px] text-muted-foreground">
          {changed === 0 ? s.allDefault : s.changedCount(changed)}
        </span>
      </div>
    </SettingsGroup>
  );
}
