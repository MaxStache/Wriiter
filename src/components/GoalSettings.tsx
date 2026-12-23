import { useEffect, useState } from 'react';
import { useGoal } from '../hooks/useGoal';
import { useStrings } from '../hooks/useStrings';
import { GOAL_PRESETS, cleanTarget, dayOf, getGoal, setGoal, wordsToday } from '../lib/goal';
import GoalMeter from './GoalMeter';
import { IconTarget } from './icons';
import { cn } from '@/lib/utils';
import { chipInputClass, chipVariants } from '@/components/ui/chip';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { SettingName, SettingsGroup } from '@/components/ui/settings';

/** The daily word goal: off, a preset, or a number of your own, with today's progress. */
export default function GoalSettings() {
  const t = useStrings();
  const s = t.settings;
  const goal = useGoal();
  const n = (value: number) => value.toLocaleString(t.locale);
  const custom = goal.target > 0 && !GOAL_PRESETS.includes(goal.target);
  const [draft, setDraft] = useState(custom ? String(goal.target) : '');
  useEffect(() => setDraft(custom ? String(goal.target) : ''), [custom, goal.target]);

  const choose = (target: number) => setGoal({ ...getGoal(), target });
  const done = wordsToday(goal, dayOf(new Date()));

  return (
    <SettingsGroup>
      <SettingName className="inline-flex items-center gap-[7px]">
        <IconTarget />
        {s.dailyGoal}
      </SettingName>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <RadioGroup
            className="contents"
            aria-label={s.dailyGoal}
            value={custom ? '' : String(goal.target)}
            onValueChange={(value) => choose(Number(value))}
          >
            {[0, ...GOAL_PRESETS].map((target) => (
              <RadioGroupItem key={target} value={String(target)} className={cn(chipVariants({ kind: 'pick' }), 'font-ui')}>
                {target === 0 ? s.goalOff : n(target)}
              </RadioGroupItem>
            ))}
          </RadioGroup>
          <input
            className={cn(
              chipInputClass,
              'w-[120px] font-ui',
              custom && 'border-primary shadow-[0_0_0_1px_var(--primary)]',
            )}
            type="number"
            min={1}
            inputMode="numeric"
            aria-label={s.goalWordsADay}
            placeholder={s.goalWordsADay}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => draft && choose(cleanTarget(draft))}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && draft) choose(cleanTarget(draft));
            }}
          />
        </div>
        {goal.target > 0 && (
          <span className="inline-flex items-center gap-[10px] text-[12px]">
            <GoalMeter done={done} target={goal.target} format={n} wide />
            <span className="text-muted-foreground">{s.goalTodayLabel}</span>
          </span>
        )}
      </div>
    </SettingsGroup>
  );
}
