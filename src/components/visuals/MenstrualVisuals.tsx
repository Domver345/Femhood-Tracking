import React, { useMemo, useState } from 'react';
import {
  Activity,
  BatteryLow,
  CloudRain,
  Compass,
  Droplets,
  Flame,
  Flower2,
  Heart,
  Moon,
  Smile,
  Sparkles,
  Sun,
  Thermometer,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils.ts';

export type CyclePhaseKey = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export interface CyclePhaseInfo {
  key: CyclePhaseKey;
  label: string;
  color: string;
  trackBg: string;
  textColor: string;
  rangeLabel: string;
  energy: string;
  summary: string;
  careTip: string;
}

interface CyclePhaseWheelProps {
  currentCycleDay: number | null;
  averageCycleLength: number;
  averagePeriodLength: number;
  lutealPhaseLength: number;
  activePhaseKey?: CyclePhaseKey;
  onSelectPhase?: (phase: CyclePhaseKey) => void;
  compact?: boolean;
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, radius: number, startAngle: number, endAngle: number) {
  const safeEnd = endAngle - startAngle >= 360 ? startAngle + 359.99 : endAngle;
  const start = polarToCartesian(cx, cy, radius, safeEnd);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArc = safeEnd - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export function buildCyclePhases(
  averageCycleLength: number,
  averagePeriodLength: number,
  lutealPhaseLength: number,
): CyclePhaseInfo[] {
  const cycleLen = Math.max(21, Math.min(45, averageCycleLength));
  const periodEnd = Math.max(3, Math.min(8, averagePeriodLength));
  const ovulationDay = Math.max(periodEnd + 3, cycleLen - Math.max(10, Math.min(17, lutealPhaseLength)));
  const fertileStart = Math.max(periodEnd + 1, ovulationDay - 2);
  const fertileEnd = Math.min(cycleLen - 2, ovulationDay + 1);

  return [
    {
      key: 'menstrual',
      label: 'Menstrual',
      color: '#D94B70',
      trackBg: 'bg-[#FFF1F4] border-[#F3CBD7]',
      textColor: 'text-[#B83257]',
      rangeLabel: `Days 1–${periodEnd}`,
      energy: 'Restorative',
      summary: 'Progesterone and estrogen rest low as the uterine lining gently sheds.',
      careTip: 'Prioritize warmth, iron-rich foods, hydration, and slower mornings.',
    },
    {
      key: 'follicular',
      label: 'Follicular',
      color: '#F09BB4',
      trackBg: 'bg-[#FFF8FA] border-[#F5DCE5]',
      textColor: 'text-[#A63D5E]',
      rangeLabel: `Days ${periodEnd + 1}–${Math.max(periodEnd + 1, fertileStart - 1)}`,
      energy: 'Rising',
      summary: 'Estrogen climbs steadily while follicles mature, often lifting focus and clarity.',
      careTip: 'Great window for creative planning, gentle strength, and fresh routines.',
    },
    {
      key: 'ovulation',
      label: 'Ovulation',
      color: '#7A5FA6',
      trackBg: 'bg-[#F6F2FD] border-[#DFD4F2]',
      textColor: 'text-[#5E4686]',
      rangeLabel: `Days ${fertileStart}–${fertileEnd}`,
      energy: 'Vibrant',
      summary: 'An LH surge invites egg release around the middle of your cycle (approximate).',
      careTip: 'Observe cervical mucus or BBT if tracking fertility cues more closely.',
    },
    {
      key: 'luteal',
      label: 'Luteal',
      color: '#5F8E6A',
      trackBg: 'bg-[#F3F9F3] border-[#CEE0CE]',
      textColor: 'text-[#396142]',
      rangeLabel: `Days ${fertileEnd + 1}–${cycleLen}`,
      energy: 'Grounding',
      summary: 'Progesterone rises to support calm, warmth, and the uterine lining before rest.',
      careTip: 'Lean into steady meals, gentle walks, extra sleep, and compassionate pacing.',
    },
  ];
}

export function detectPhaseKey(
  currentCycleDay: number | null,
  averageCycleLength: number,
  averagePeriodLength: number,
  lutealPhaseLength: number,
): CyclePhaseKey {
  if (!currentCycleDay || currentCycleDay < 1) return 'menstrual';
  const cycleLen = Math.max(21, Math.min(45, averageCycleLength));
  const wrappedDay = ((currentCycleDay - 1) % cycleLen) + 1;
  const periodEnd = Math.max(3, Math.min(8, averagePeriodLength));
  const ovulationDay = Math.max(periodEnd + 3, cycleLen - Math.max(10, Math.min(17, lutealPhaseLength)));
  const fertileStart = Math.max(periodEnd + 1, ovulationDay - 2);
  const fertileEnd = Math.min(cycleLen - 2, ovulationDay + 1);

  if (wrappedDay <= periodEnd) return 'menstrual';
  if (wrappedDay < fertileStart) return 'follicular';
  if (wrappedDay <= fertileEnd) return 'ovulation';
  return 'luteal';
}

export const CyclePhaseWheel: React.FC<CyclePhaseWheelProps> = ({
  currentCycleDay,
  averageCycleLength,
  averagePeriodLength,
  lutealPhaseLength,
  activePhaseKey,
  onSelectPhase,
  compact = false,
}) => {
  const [hovered, setHovered] = useState<CyclePhaseKey | null>(null);

  const cycleLen = Math.max(21, Math.min(45, averageCycleLength));
  const periodEnd = Math.max(3, Math.min(8, averagePeriodLength));
  const ovulationDay = Math.max(periodEnd + 3, cycleLen - Math.max(10, Math.min(17, lutealPhaseLength)));
  const fertileStart = Math.max(periodEnd + 1, ovulationDay - 2);
  const fertileEnd = Math.min(cycleLen - 2, ovulationDay + 1);

  const phases = useMemo(
    () => buildCyclePhases(averageCycleLength, averagePeriodLength, lutealPhaseLength),
    [averageCycleLength, averagePeriodLength, lutealPhaseLength],
  );

  const detectedKey = detectPhaseKey(
    currentCycleDay,
    averageCycleLength,
    averagePeriodLength,
    lutealPhaseLength,
  );
  const focusedKey = hovered ?? activePhaseKey ?? detectedKey;
  const focusedPhase = phases.find((p) => p.key === focusedKey) ?? phases[0];

  const segments: Array<{ key: CyclePhaseKey; startDay: number; endDay: number; color: string }> = [
    { key: 'menstrual', startDay: 0, endDay: periodEnd, color: '#D94B70' },
    { key: 'follicular', startDay: periodEnd, endDay: fertileStart - 1, color: '#F09BB4' },
    { key: 'ovulation', startDay: fertileStart - 1, endDay: fertileEnd, color: '#7A5FA6' },
    { key: 'luteal', startDay: fertileEnd, endDay: cycleLen, color: '#7BA685' },
  ];

  const size = compact ? 190 : 256;
  const cx = size / 2;
  const cy = size / 2;
  const radius = compact ? 70 : 94;
  const strokeWidth = compact ? 20 : 26;
  const gapDeg = 3.2;

  const dayWrapped = currentCycleDay && currentCycleDay > 0 ? ((currentCycleDay - 1) % cycleLen) + 1 : null;
  const markerAngle = dayWrapped ? ((dayWrapped - 0.5) / cycleLen) * 360 : null;
  const markerPos = markerAngle !== null ? polarToCartesian(cx, cy, radius, markerAngle) : null;

  return (
    <div className="flex flex-col items-center">
      <div className={cn('relative flex items-center justify-center', compact ? 'w-[190px] h-[190px]' : 'w-[256px] h-[256px]')}>
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full overflow-visible">
          {/* Outer delicate botanical ring */}
          <circle
            cx={cx}
            cy={cy}
            r={radius + strokeWidth / 2 + 8}
            fill="none"
            stroke="#F2DFE6"
            strokeWidth="1"
            strokeDasharray="2 5"
          />
          {/* Base soft halo */}
          <circle cx={cx} cy={cy} r={radius - strokeWidth / 2 - 4} fill="#FFFDFC" stroke="#F4E3E9" strokeWidth="1" />

          {segments.map((seg) => {
            const rawStart = (seg.startDay / cycleLen) * 360;
            const rawEnd = (seg.endDay / cycleLen) * 360;
            if (rawEnd - rawStart <= 4) return null;
            const isSelected = seg.key === focusedKey;
            const d = describeArc(cx, cy, radius, rawStart + gapDeg / 2, rawEnd - gapDeg / 2);
            return (
              <path
                key={seg.key}
                d={d}
                fill="none"
                stroke={seg.color}
                strokeWidth={isSelected ? strokeWidth + 5 : strokeWidth}
                strokeLinecap="round"
                opacity={isSelected ? 1 : 0.72}
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setHovered(seg.key)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectPhase?.(seg.key)}
              />
            );
          })}

          {markerPos && (
            <g>
              <circle cx={markerPos.x} cy={markerPos.y} r={compact ? 11 : 13} fill="#FFFFFF" stroke="#35252B" strokeWidth="2.5" />
              <circle cx={markerPos.x} cy={markerPos.y} r={compact ? 4 : 5} fill="#D94B70" />
            </g>
          )}
        </svg>

        {/* Centered Editorial Readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <span
            className={cn(
              'text-[11px] font-semibold tracking-wide',
              focusedPhase.textColor,
            )}
          >
            {focusedPhase.label}
          </span>
          <span
            className={cn(
              'font-display font-medium text-[#35252B] tabular-nums leading-tight mt-0.5',
              compact ? 'text-2xl' : 'text-3xl',
            )}
          >
            {currentCycleDay ? `Day ${currentCycleDay}` : `~${cycleLen}d`}
          </span>
          <span className="text-[11px] text-[#88747D] mt-0.5 tabular-nums">
            {focusedPhase.rangeLabel}
          </span>
        </div>
      </div>

      {!compact && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-[#6D5A63]">
          {phases.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => onSelectPhase?.(p.key)}
              onMouseEnter={() => setHovered(p.key)}
              onMouseLeave={() => setHovered(null)}
              className={cn(
                'inline-flex items-center gap-1.5 cursor-pointer transition-opacity',
                focusedKey === p.key ? 'font-semibold text-[#35252B] opacity-100' : 'opacity-75 hover:opacity-100',
              )}
            >
              <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const CyclePhaseCards: React.FC<{
  phases: CyclePhaseInfo[];
  currentPhaseKey: CyclePhaseKey;
  selectedPhaseKey: CyclePhaseKey;
  onSelectPhase: (key: CyclePhaseKey) => void;
}> = ({ phases, currentPhaseKey, selectedPhaseKey, onSelectPhase }) => {
  const renderGlyph = (key: CyclePhaseKey) => {
    switch (key) {
      case 'menstrual':
        return (
          <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" fill="none" aria-hidden="true">
            <circle cx="20" cy="20" r="18" fill="#FCE4EB" />
            <path d="M20 10c-5 7-8 11-8 15a8 8 0 0 0 16 0c0-4-3-8-8-15Z" fill="#D94B70" />
            <path d="M17 25c0 2 1.5 3.5 3 3.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        );
      case 'follicular':
        return (
          <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" fill="none" aria-hidden="true">
            <circle cx="20" cy="20" r="18" fill="#FFF1F4" />
            <path d="M20 30V18" stroke="#4E7A58" strokeWidth="2" strokeLinecap="round" />
            <path d="M20 22c-6-1-9-5-8-10 5 1 8 4 8 10Zm0 0c6-1 9-5 8-10-5 1-8 4-8 10Z" fill="#F09BB4" />
            <circle cx="20" cy="14" r="3" fill="#D94B70" fillOpacity="0.8" />
          </svg>
        );
      case 'ovulation':
        return (
          <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" fill="none" aria-hidden="true">
            <circle cx="20" cy="20" r="18" fill="#EAE3F8" />
            <circle cx="20" cy="20" r="6" fill="#7A5FA6" />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const p = polarToCartesian(20, 20, 10.5, deg);
              return <circle key={deg} cx={p.x} cy={p.y} r="2.2" fill="#A48AD0" />;
            })}
          </svg>
        );
      case 'luteal':
      default:
        return (
          <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" fill="none" aria-hidden="true">
            <circle cx="20" cy="20" r="18" fill="#DDEBDD" />
            <path
              d="M23 11a9 9 0 1 0 6 15.5A7.5 7.5 0 0 1 23 11Z"
              fill="#4E7A58"
            />
            <circle cx="27" cy="14" r="1.6" fill="#D94B70" fillOpacity="0.7" />
          </svg>
        );
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
      {phases.map((phase) => {
        const isCurrent = phase.key === currentPhaseKey;
        const isSelected = phase.key === selectedPhaseKey;
        return (
          <button
            key={phase.key}
            type="button"
            onClick={() => onSelectPhase(phase.key)}
            className={cn(
              'text-left rounded-3xl border p-4 transition-all duration-150 cursor-pointer flex flex-col gap-2.5',
              phase.trackBg,
              isSelected
                ? 'ring-2 ring-[#35252B]/20 shadow-wellness -translate-y-0.5'
                : 'hover:shadow-sm',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              {renderGlyph(phase.key)}
              <span className={cn('text-[11px] font-semibold tabular-nums', phase.textColor)}>
                {isCurrent ? 'Now · ' : ''}
                {phase.rangeLabel}
              </span>
            </div>
            <div>
              <h3 className="font-display text-lg font-medium text-[#35252B]">{phase.label}</h3>
              <p className="text-[11px] font-medium text-[#88747D]">{phase.energy} rhythm</p>
            </div>
            <p className="text-xs text-[#5E4952] leading-relaxed">{phase.summary}</p>
            <p className={cn('text-[11px] font-medium mt-auto pt-1', phase.textColor)}>
              {phase.careTip}
            </p>
          </button>
        );
      })}
    </div>
  );
};

export function getSymptomIcon(label: string): React.ReactNode {
  const map: Record<string, React.ReactNode> = {
    Cramps: <Waves className="w-3.5 h-3.5" />,
    Headache: <Zap className="w-3.5 h-3.5" />,
    Bloating: <Wind className="w-3.5 h-3.5" />,
    Fatigue: <BatteryLow className="w-3.5 h-3.5" />,
    'Breast tenderness': <Heart className="w-3.5 h-3.5" />,
    Backache: <Activity className="w-3.5 h-3.5" />,
    Nausea: <CloudRain className="w-3.5 h-3.5" />,
    Insomnia: <Moon className="w-3.5 h-3.5" />,
    'Hot flashes': <Flame className="w-3.5 h-3.5" />,
    Acne: <Sparkles className="w-3.5 h-3.5" />,
    'Joint ache': <Compass className="w-3.5 h-3.5" />,
    'Brain fog': <Thermometer className="w-3.5 h-3.5" />,
    'Perineal soreness': <Droplets className="w-3.5 h-3.5" />,
    'Incision discomfort': <Activity className="w-3.5 h-3.5" />,
    'Night sweats': <Moon className="w-3.5 h-3.5" />,
    'Breast engorgement': <Heart className="w-3.5 h-3.5" />,
    'Nipple tenderness': <Flower2 className="w-3.5 h-3.5" />,
    'Pelvic heaviness': <Waves className="w-3.5 h-3.5" />,
    Afterpains: <Flame className="w-3.5 h-3.5" />,
    Constipation: <Wind className="w-3.5 h-3.5" />,
    'Back tension': <Activity className="w-3.5 h-3.5" />,
  };
  return map[label] ?? <Flower2 className="w-3.5 h-3.5" />;
}

export function getMoodIcon(label: string): React.ReactNode {
  const map: Record<string, React.ReactNode> = {
    Calm: <Moon className="w-3.5 h-3.5" />,
    Happy: <Sun className="w-3.5 h-3.5" />,
    Grateful: <Heart className="w-3.5 h-3.5" />,
    Energized: <Sparkles className="w-3.5 h-3.5" />,
    Sensitive: <Flower2 className="w-3.5 h-3.5" />,
    Anxious: <Wind className="w-3.5 h-3.5" />,
    Irritable: <Flame className="w-3.5 h-3.5" />,
    Low: <CloudRain className="w-3.5 h-3.5" />,
    Overwhelmed: <Waves className="w-3.5 h-3.5" />,
    Hopeful: <Smile className="w-3.5 h-3.5" />,
  };
  return map[label] ?? <Smile className="w-3.5 h-3.5" />;
}
