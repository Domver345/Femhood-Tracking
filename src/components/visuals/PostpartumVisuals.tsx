import React from 'react';
import { cn } from '../../lib/utils.ts';

export const PostpartumRecoveryTimeline: React.FC<{ daysPostpartum: number }> = ({ daysPostpartum }) => {
  const stages = [
    {
      index: 0,
      title: 'Early Rest',
      range: 'Days 1–14',
      note: 'Prioritize bed rest, bleeding recovery, bonding, and gentle nourishment.',
      active: daysPostpartum < 14,
      done: daysPostpartum >= 14,
    },
    {
      index: 1,
      title: 'Healing & Bonding',
      range: 'Weeks 2–6',
      note: 'Gradual walks, emotional check-ins, and preparing for your 6-week visit.',
      active: daysPostpartum >= 14 && daysPostpartum < 42,
      done: daysPostpartum >= 42,
    },
    {
      index: 2,
      title: 'Rebuilding',
      range: 'Weeks 6–24',
      note: 'Pelvic floor awareness, sleep rhythms, and steady return to movement.',
      active: daysPostpartum >= 42 && daysPostpartum < 180,
      done: daysPostpartum >= 180,
    },
    {
      index: 3,
      title: 'Ongoing Rhythm',
      range: '6+ months',
      note: 'Continuing emotional wellness, cycles returning, and family balance.',
      active: daysPostpartum >= 180,
      done: false,
    },
  ];

  const renderIcon = (idx: number, active: boolean, done: boolean) => {
    const stroke = active ? '#FFFFFF' : done ? '#396142' : '#7C9482';
    switch (idx) {
      case 0:
        return (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
            <path d="M12 20c-5 0-8-4-8-8 0-5 8-9 8-9s8 4 8 9c0 4-3 8-8 8Z" />
          </svg>
        );
      case 1:
        return (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
            <path d="M12 20V11M12 14c-4-1-6-4-6-8 4 0 6 3 6 8Zm0 0c4-1 6-4 6-8-4 0-6 3-6 8Z" />
          </svg>
        );
      case 2:
        return (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="5" />
            <path d="M12 3v2M12 19v2M3 12h2M19 12h2" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
            <path d="M15 4a7 7 0 1 0 5 11.9A6 6 0 0 1 15 4Z" />
          </svg>
        );
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
      {stages.map((s) => (
        <div
          key={s.title}
          className={cn(
            'rounded-3xl border p-4 transition-all',
            s.active
              ? 'border-[#7BA685] bg-gradient-to-br from-[#F4FAF4] to-[#DDEBDD]/85 shadow-wellness'
              : s.done
                ? 'border-[#D4E4D4] bg-[#F8FBF8]'
                : 'border-[#EBF2EB] bg-white',
          )}
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-xl',
                s.active ? 'bg-[#396142]' : s.done ? 'bg-[#DDEBDD]' : 'bg-[#F2F6F2]',
              )}
            >
              {renderIcon(s.index, s.active, s.done)}
            </span>
            <span
              className={cn(
                'text-[11px] font-semibold tabular-nums',
                s.active ? 'text-[#2B4E33]' : s.done ? 'text-[#4E7A58]' : 'text-[#88747D]',
              )}
            >
              {s.active ? 'Current · ' : s.done ? 'Passed · ' : ''}
              {s.range}
            </span>
          </div>
          <h3 className="font-display text-lg font-medium text-[#35252B]">{s.title}</h3>
          <p className="mt-1 text-xs text-[#516354] leading-relaxed">{s.note}</p>
        </div>
      ))}
    </div>
  );
};

interface RingMetricProps {
  label: string;
  valueText: string;
  sublabel: string;
  percent: number;
  color: string;
  trackColor: string;
}

const WellnessRing: React.FC<RingMetricProps> = ({
  label,
  valueText,
  sublabel,
  percent,
  color,
  trackColor,
}) => {
  const r = 30;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = c - (clamped / 100) * c;

  return (
    <div className="rounded-3xl bg-white border border-[#E7EFE7] p-4 shadow-wellness flex items-center gap-3.5">
      <div className="relative h-[74px] w-[74px] shrink-0">
        <svg viewBox="0 0 74 74" className="h-full w-full -rotate-90">
          <circle cx="37" cy="37" r={r} fill="none" stroke={trackColor} strokeWidth="7" />
          <circle
            cx="37"
            cy="37"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-display text-base font-medium text-[#35252B] tabular-nums">
            {valueText}
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[#35252B] truncate">{label}</p>
        <p className="text-[11px] text-[#7D8A80] mt-0.5 leading-snug">{sublabel}</p>
      </div>
    </div>
  );
};

export const PostpartumWellnessRings: React.FC<{
  avgSleep: number | null;
  avgMood: number | null;
  avgComfort: number | null;
  todayFeedCount: number;
}> = ({ avgSleep, avgMood, avgComfort, todayFeedCount }) => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
    <WellnessRing
      label="Rest & sleep"
      valueText={avgSleep !== null ? `${avgSleep.toFixed(1)}h` : '—'}
      sublabel={avgSleep !== null ? 'Recent nightly average' : 'Log sleep hours'}
      percent={avgSleep !== null ? (avgSleep / 7.5) * 100 : 0}
      color="#4E7A58"
      trackColor="#DDEBDD"
    />
    <WellnessRing
      label="Emotional mood"
      valueText={avgMood !== null ? `${avgMood.toFixed(1)}/5` : '—'}
      sublabel={avgMood !== null ? 'Recent check-in avg' : 'Log daily mood'}
      percent={avgMood !== null ? (avgMood / 5) * 100 : 0}
      color="#7A5FA6"
      trackColor="#EAE3F8"
    />
    <WellnessRing
      label="Body comfort"
      valueText={avgComfort !== null ? `${Math.round(avgComfort)}%` : '—'}
      sublabel={avgComfort !== null ? 'Based on pain scores' : 'Log pain comfort'}
      percent={avgComfort ?? 0}
      color="#D94B70"
      trackColor="#FCE4EB"
    />
    <WellnessRing
      label="Feedings today"
      valueText={String(todayFeedCount)}
      sublabel={todayFeedCount > 0 ? 'Sessions recorded' : 'Ready when you are'}
      percent={Math.min(100, (todayFeedCount / 8) * 100)}
      color="#C96B84"
      trackColor="#FFF1F4"
    />
  </div>
);
