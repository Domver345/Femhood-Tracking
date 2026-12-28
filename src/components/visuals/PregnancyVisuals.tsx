import React from 'react';
import { Check, Flower2, Sparkles } from 'lucide-react';
import type { PregnancyMilestone } from '../../lib/types.ts';
import { formatReadableDate } from '../../lib/health-calculations.ts';
import { cn } from '../../lib/utils.ts';

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, radius: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export const PregnancyProgressGauge: React.FC<{
  weeks: number;
  days: number;
  progressPercent: number;
  compact?: boolean;
}> = ({ weeks, days, progressPercent, compact = false }) => {
  const size = compact ? 186 : 228;
  const cx = size / 2;
  const cy = compact ? 112 : 134;
  const radius = compact ? 68 : 84;
  const clamped = Math.max(0, Math.min(100, progressPercent));
  // 240-degree calm horseshoe arc from -120 to +120
  const start = -120;
  const sweep = 240;
  const activeEnd = start + (clamped / 100) * sweep;
  const marker = polarToCartesian(cx, cy, radius, activeEnd);

  const trim1End = start + (13 / 40) * sweep;
  const trim2End = start + (27 / 40) * sweep;
  const trim3End = start + sweep;

  return (
    <div className={cn('relative flex flex-col items-center', compact ? 'w-[186px]' : 'w-[228px]')}>
      <svg viewBox={`0 0 ${size} ${compact ? 150 : 180}`} className="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="pregGaugeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#B89FE0" />
            <stop offset="55%" stopColor="#7A5FA6" />
            <stop offset="100%" stopColor="#D94B70" />
          </linearGradient>
        </defs>
        {/* Subtle trimester guide tracks */}
        <path
          d={describeArc(cx, cy, radius, start, trim1End - 2)}
          fill="none"
          stroke="#EAE3F8"
          strokeWidth={compact ? 13 : 16}
          strokeLinecap="round"
        />
        <path
          d={describeArc(cx, cy, radius, trim1End + 2, trim2End - 2)}
          fill="none"
          stroke="#E4D6F5"
          strokeWidth={compact ? 13 : 16}
          strokeLinecap="round"
        />
        <path
          d={describeArc(cx, cy, radius, trim2End + 2, trim3End)}
          fill="none"
          stroke="#FCE4EB"
          strokeWidth={compact ? 13 : 16}
          strokeLinecap="round"
        />
        {/* Active progress arc */}
        {clamped > 1 && (
          <path
            d={describeArc(cx, cy, radius, start, activeEnd)}
            fill="none"
            stroke="url(#pregGaugeGrad)"
            strokeWidth={compact ? 13 : 16}
            strokeLinecap="round"
            className="transition-all duration-300"
          />
        )}
        {/* Current week marker */}
        <circle cx={marker.x} cy={marker.y} r={compact ? 8 : 10} fill="#FFFFFF" stroke="#5E4686" strokeWidth="2.5" />
        <circle cx={marker.x} cy={marker.y} r={compact ? 3 : 4} fill="#D94B70" />
      </svg>

      <div className={cn('pointer-events-none absolute inset-x-0 flex flex-col items-center text-center', compact ? 'top-[56px]' : 'top-[68px]')}>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A5FA6]">
          {clamped}% complete
        </span>
        <span className={cn('font-display font-medium text-[#35252B] tabular-nums leading-none mt-1', compact ? 'text-2xl' : 'text-3xl')}>
          Wk {weeks}
        </span>
        <span className="text-[11px] text-[#88747D] mt-1 tabular-nums">
          +{days} {days === 1 ? 'day' : 'days'} · of 40 wks
        </span>
      </div>
    </div>
  );
};

export const BotanicalSizeMedallion: React.FC<{
  week: number;
  sizeComparison: string;
  trimester: 1 | 2 | 3;
  className?: string;
}> = ({ week, sizeComparison, trimester, className }) => {
  // Subtle organic scale growth from week 4 (0.68) to week 40 (1.0)
  const scale = 0.72 + ((Math.max(4, Math.min(40, week)) - 4) / 36) * 0.28;
  const ringBg =
    trimester === 1
      ? 'from-[#F7F3FC] to-[#EAE3F8]/80 border-[#DCD0F0]'
      : trimester === 2
        ? 'from-[#FFF9F6] to-[#FFF1F4] border-[#F3CBD7]'
        : 'from-[#F4FAF4] to-[#DDEBDD]/80 border-[#CCE0CC]';

  const label = sizeComparison.toLowerCase();

  const renderBotanicalShape = () => {
    if (label.includes('poppy')) {
      return (
        <g>
          <path d="M50 74C46 58 46 46 50 38" stroke="#4E7A58" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M37 44c0-10 8-16 13-16s13 6 13 16c0 9-6 14-13 14s-13-5-13-14Z" fill="#FCE4EB" stroke="#D94B70" strokeWidth="1.6" />
          <circle cx="50" cy="44" r="3.2" fill="#35252B" />
          <circle cx="44" cy="48" r="1.7" fill="#35252B" />
          <circle cx="56" cy="48" r="1.7" fill="#35252B" />
        </g>
      );
    }
    if (label.includes('pea')) {
      return (
        <g>
          <path d="M26 60c14 14 38 10 48-20-16-6-36 4-48 20Z" fill="#BBD6BF" stroke="#396142" strokeWidth="1.8" />
          <circle cx="40" cy="57" r="5" fill="#4E7A58" />
          <circle cx="51" cy="51" r="5.5" fill="#4E7A58" />
          <circle cx="61" cy="44" r="4.8" fill="#4E7A58" />
        </g>
      );
    }
    if (label.includes('raspberry')) {
      return (
        <g>
          <path d="M40 32c5-6 15-6 20 0" stroke="#396142" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="42" cy="45" r="7" fill="#D94B70" />
          <circle cx="58" cy="45" r="7" fill="#D94B70" />
          <circle cx="50" cy="41" r="7.5" fill="#E6698B" />
          <circle cx="44" cy="56" r="7" fill="#B83257" />
          <circle cx="56" cy="56" r="7" fill="#B83257" />
          <circle cx="50" cy="64" r="6.5" fill="#D94B70" />
        </g>
      );
    }
    if (label.includes('strawberry')) {
      return (
        <g>
          <path d="M50 30c-14 0-22 10-18 24 4 14 12 20 18 20s14-6 18-20c4-14-4-24-18-24Z" fill="#E35D80" stroke="#B83257" strokeWidth="1.8" />
          <path d="M35 32c5-4 10-2 15-8 5 6 10 4 15 8-5 4-10 2-15 6-5-4-10-2-15-6Z" fill="#4E7A58" />
          <circle cx="44" cy="46" r="1.5" fill="#FFF9F6" />
          <circle cx="56" cy="46" r="1.5" fill="#FFF9F6" />
          <circle cx="50" cy="54" r="1.5" fill="#FFF9F6" />
          <circle cx="43" cy="60" r="1.5" fill="#FFF9F6" />
          <circle cx="57" cy="60" r="1.5" fill="#FFF9F6" />
        </g>
      );
    }
    if (label.includes('lime') || label.includes('lemon')) {
      const isLemon = label.includes('lemon');
      return (
        <g>
          <ellipse
            cx="50"
            cy="52"
            rx="22"
            ry={isLemon ? '17' : '19'}
            fill={isLemon ? '#F9E5A5' : '#C8E0C8'}
            stroke={isLemon ? '#B88D38' : '#396142'}
            strokeWidth="1.8"
          />
          <circle cx="42" cy="48" r="1.2" fill="#FFFFFF" />
          <circle cx="58" cy="56" r="1.3" fill="#FFFFFF" />
          <path d="M56 34c6-8 14-8 16-2-6 5-12 6-16 2Z" fill="#4E7A58" />
        </g>
      );
    }
    if (label.includes('avocado')) {
      return (
        <g>
          <path d="M50 22c-7 0-11 10-16 22-6 14 2 30 16 30s22-16 16-30c-5-12-9-22-16-22Z" fill="#5A8363" stroke="#396142" strokeWidth="1.8" />
          <path d="M50 27c-5 0-9 9-12 19-4 11 1 23 12 23s16-12 12-23c-3-10-7-19-12-19Z" fill="#DDEBDD" />
          <circle cx="50" cy="55" r="10" fill="#B67A62" stroke="#7A4C3A" strokeWidth="1.5" />
          <circle cx="47" cy="52" r="2.2" fill="#FFF9F6" fillOpacity="0.65" />
        </g>
      );
    }
    if (label.includes('pepper') || label.includes('corn')) {
      const isCorn = label.includes('corn');
      return isCorn ? (
        <g>
          <ellipse cx="50" cy="49" rx="12" ry="24" fill="#F8E2A6" stroke="#B98E39" strokeWidth="1.7" />
          <path d="M40 36c6 2 14 2 20 0M38 46c8 2 16 2 24 0M40 56c6 2 14 2 20 0" stroke="#D1A94F" strokeWidth="1.3" />
          <path d="M50 74c-14-4-20-16-18-30 8 8 14 18 18 30Zm0 0c14-4 20-16 18-30-8 8-14 18-18 30Z" fill="#A9CBB0" stroke="#396142" strokeWidth="1.6" />
        </g>
      ) : (
        <g>
          <path d="M50 32c-10-6-22 2-20 18 2 16 10 24 20 20 10 4 18-4 20-20 2-16-10-24-20-18Z" fill="#F4A7BB" stroke="#B83257" strokeWidth="1.8" />
          <path d="M50 32v-8M46 28c4-2 8-2 10 2" stroke="#396142" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    }
    if (label.includes('banana')) {
      return (
        <g>
          <path
            d="M32 62c16 16 38 6 42-26 2 14-8 38-28 40-7 1-14-4-14-14Z"
            fill="#F9E5A5"
            stroke="#BA923E"
            strokeWidth="1.8"
          />
          <path d="M74 36l2-5" stroke="#5E4952" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    }
    if (label.includes('eggplant')) {
      return (
        <g>
          <path d="M44 30c-10 10-14 26-6 36 8 10 26 8 30-6 4-14-4-28-14-34-4 0-7 1-10 4Z" fill="#8B6DB8" stroke="#5E4686" strokeWidth="1.8" />
          <path d="M44 30c6-4 14-2 16 4-5-1-11 0-16-4Z" fill="#4E7A58" />
          <path d="M51 28l-2-6" stroke="#396142" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M42 52c2 5 5 8 10 9" stroke="#EAE3F8" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />
        </g>
      );
    }
    if (label.includes('cabbage') || label.includes('romaine')) {
      return (
        <g>
          <circle cx="50" cy="52" r="22" fill="#DDEBDD" stroke="#396142" strokeWidth="1.6" />
          <path d="M50 74c-14-4-22-18-16-32 8 6 14 18 16 32Zm0 0c14-4 22-18 16-32-8 6-14 18-16 32Z" fill="#A9CBB0" stroke="#396142" strokeWidth="1.4" />
          <path d="M50 32c-7 6-9 18 0 28 9-10 7-22 0-28Z" fill="#EBF4EB" stroke="#4E7A58" strokeWidth="1.3" />
        </g>
      );
    }
    if (label.includes('squash') || label.includes('leek')) {
      return (
        <g>
          <path d="M50 24c-6 0-9 10-9 20 0 6-9 10-9 18 0 10 8 16 18 16s18-6 18-16c0-8-9-12-9-18 0-10-3-20-9-20Z" fill={label.includes('leek') ? '#DDEBDD' : '#F8D4BC'} stroke={label.includes('leek') ? '#396142' : '#A96B49'} strokeWidth="1.8" />
          <path d="M50 24v-6" stroke="#396142" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    }
    if (label.includes('cantaloupe')) {
      return (
        <g>
          <circle cx="50" cy="52" r="23" fill="#F9DFC7" stroke="#BA845B" strokeWidth="1.8" />
          <path d="M32 42c12 4 24 4 36 0M29 54c14 4 28 4 42 0M50 29c-6 14-6 30 0 46" stroke="#C99A73" strokeOpacity="0.45" strokeWidth="1.3" />
        </g>
      );
    }
    // Small pumpkin / default gentle blossom
    return (
      <g>
        <path d="M50 32v-9" stroke="#396142" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M50 26c6-6 14-5 15 1-5 4-11 4-15-1Z" fill="#7BA685" />
        <ellipse cx="38" cy="54" rx="14" ry="20" fill="#F6C3AF" stroke="#A66249" strokeWidth="1.6" />
        <ellipse cx="62" cy="54" rx="14" ry="20" fill="#F6C3AF" stroke="#A66249" strokeWidth="1.6" />
        <ellipse cx="50" cy="54" rx="14" ry="21" fill="#FAD4C4" stroke="#A66249" strokeWidth="1.6" />
      </g>
    );
  };

  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center rounded-3xl border bg-gradient-to-br p-4 text-center',
        ringBg,
        className,
      )}
    >
      <div className="relative h-28 w-28 flex items-center justify-center">
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <circle cx="50" cy="50" r="46" fill="#FFFFFF" fillOpacity="0.72" />
          <circle cx="50" cy="50" r="40" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="3 4" />
          <g transform={`translate(50 50) scale(${scale.toFixed(3)}) translate(-50 -50)`}>
            {renderBotanicalShape()}
          </g>
        </svg>
      </div>
      <p className="text-[11px] font-medium text-[#7D6C94] tabular-nums">Week {week} comparison</p>
      <p className="font-display text-lg font-medium text-[#35252B] leading-tight mt-0.5">
        {sizeComparison}
      </p>
    </div>
  );
};

export const PregnancyMilestoneTimeline: React.FC<{
  currentWeek: number;
  personalMilestones: PregnancyMilestone[];
  onToggleMilestone?: (id: number, completed: boolean) => void;
}> = ({ currentWeek, personalMilestones, onToggleMilestone }) => {
  const anchors = [
    { week: 8, label: 'First visit', note: 'Early ultrasound & dating' },
    { week: 13, label: 'Trimester 2', note: 'Nausea often softens' },
    { week: 20, label: 'Halfway scan', note: 'Anatomy milestone' },
    { week: 28, label: 'Trimester 3', note: 'Movement rhythm deepens' },
    { week: 40, label: 'Arrival window', note: 'Est. full-term due date' },
  ];

  const clamped = Math.max(4, Math.min(40, currentWeek));
  const fillPct = Math.round(((clamped - 4) / 36) * 100);

  return (
    <div className="space-y-4">
      <div className="relative pt-2 pb-1">
        {/* Horizontal gradient track */}
        <div className="hidden sm:block absolute top-[22px] left-6 right-6 h-1.5 rounded-full bg-[#EFE7F7]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#A48AD0] via-[#7A5FA6] to-[#D94B70] transition-all duration-500"
            style={{ width: `${fillPct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 relative">
          {anchors.map((a) => {
            const reached = clamped >= a.week;
            const isNext = !reached && anchors.find((x) => x.week > clamped)?.week === a.week;
            return (
              <div key={a.week} className="flex sm:flex-col items-start sm:items-center gap-2.5 sm:text-center">
                <div
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold tabular-nums transition-colors z-10',
                    reached
                      ? 'border-[#7A5FA6] bg-[#7A5FA6] text-white'
                      : isNext
                        ? 'border-[#D94B70] bg-[#FFF1F4] text-[#B83257]'
                        : 'border-[#DCD0F0] bg-white text-[#88747D]',
                  )}
                >
                  {reached ? <Check className="w-3.5 h-3.5" /> : a.week}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#35252B]">{a.label}</p>
                  <p className="text-[11px] text-[#88747D] leading-snug">Wk {a.week} · {a.note}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {personalMilestones.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F2E9F7]">
          {personalMilestones.slice(0, 6).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onToggleMilestone?.(m.id, !m.completed)}
              className={cn(
                'inline-flex items-center gap-2 rounded-2xl border px-3 py-1.5 text-xs transition-colors cursor-pointer',
                m.completed
                  ? 'border-[#CEE0CE] bg-[#F3F9F3] text-[#396142]'
                  : 'border-[#E6DCF5] bg-[#FAF8FE] text-[#4C366E] hover:bg-[#EAE3F8]/70',
              )}
            >
              {m.completed ? <Sparkles className="w-3 h-3" /> : <Flower2 className="w-3 h-3" />}
              <span className={m.completed ? 'line-through opacity-80' : 'font-medium'}>{m.title}</span>
              <span className="text-[10px] opacity-75 tabular-nums">
                {formatReadableDate(m.milestoneDate, 'MMM d')}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
