import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { Baby, Droplets, HeartHandshake } from 'lucide-react';
import { getWeeklyGuide } from '../../lib/education-content.ts';
import { CyclePhaseWheel, type CyclePhaseKey } from './MenstrualVisuals.tsx';
import { BotanicalSizeMedallion, PregnancyProgressGauge } from './PregnancyVisuals.tsx';
import { PostpartumWellnessRings } from './PostpartumVisuals.tsx';
import { cn } from '../../lib/utils.ts';

type PreviewTab = 'menstrual' | 'pregnancy' | 'postpartum';

const SAMPLE_CALENDAR_DAYS: Array<{
  day: number;
  status: 'period' | 'forecast' | 'fertile' | 'ovulation' | 'quiet';
  note: string;
}> = [
  { day: 8, status: 'period', note: 'Medium flow · Warm tea & rest' },
  { day: 9, status: 'period', note: 'Light flow · Gentle stretching' },
  { day: 10, status: 'period', note: 'Spotting · Energy softening' },
  { day: 11, status: 'quiet', note: 'Follicular day · Rising clarity' },
  { day: 12, status: 'quiet', note: 'Steady energy logged' },
  { day: 13, status: 'quiet', note: 'Clear skin & calm mood' },
  { day: 14, status: 'quiet', note: 'Good sleep (8h)' },
  { day: 15, status: 'quiet', note: 'Energetic morning walk' },
  { day: 16, status: 'fertile', note: 'Est. fertile window begins' },
  { day: 17, status: 'fertile', note: 'Est. fertile day' },
  { day: 18, status: 'ovulation', note: 'Est. ovulation peak' },
  { day: 19, status: 'fertile', note: 'Est. fertile window ends' },
  { day: 20, status: 'quiet', note: 'Luteal phase begins' },
  { day: 21, status: 'forecast', note: 'Projected next-cycle marker' },
];

const SAMPLE_PP_SERIES = [
  { day: 'Mon', sleep: 5.0, mood: 3 },
  { day: 'Tue', sleep: 5.5, mood: 3 },
  { day: 'Wed', sleep: 4.5, mood: 2 },
  { day: 'Thu', sleep: 6.0, mood: 4 },
  { day: 'Fri', sleep: 6.5, mood: 4 },
  { day: 'Sat', sleep: 6.0, mood: 4 },
  { day: 'Sun', sleep: 7.0, mood: 5 },
];

const SAMPLE_WEEKS = [8, 12, 16, 20, 28, 36, 40];

export const LandingProductPreviews: React.FC = () => {
  const [tab, setTab] = useState<PreviewTab>('menstrual');
  const [previewDay, setPreviewDay] = useState<number>(18);
  const [selectedPhase, setSelectedPhase] = useState<CyclePhaseKey>('ovulation');
  const [previewWeek, setPreviewWeek] = useState<number>(20);

  const activeSampleDay =
    SAMPLE_CALENDAR_DAYS.find((d) => d.day === previewDay) ?? SAMPLE_CALENDAR_DAYS[10];
  const weekGuide = useMemo(() => getWeeklyGuide(previewWeek), [previewWeek]);
  const pregPct = Math.round((previewWeek / 40) * 100);

  return (
    <div className="rounded-[2.25rem] border border-[#F2DFE6] bg-white/95 shadow-wellness overflow-hidden">
      {/* Preview Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F4E3E9] bg-gradient-to-r from-[#FFF1F4] via-[#FFF9F6] to-[#EAE3F8]/55 px-5 sm:px-7 py-4">
        <div>
          <p className="text-xs font-semibold text-[#B83257]">Interactive preview · Sample data</p>
          <p className="text-sm text-[#6A4E58]">
            Tap between chapters to explore real diagrams and tools inside the companion.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white border border-[#F2DFE6] shadow-xs w-fit">
          {[
            { id: 'menstrual' as const, label: 'Cycle', icon: <Droplets className="w-3.5 h-3.5" /> },
            { id: 'pregnancy' as const, label: 'Pregnancy', icon: <Baby className="w-3.5 h-3.5" /> },
            { id: 'postpartum' as const, label: 'Postpartum', icon: <HeartHandshake className="w-3.5 h-3.5" /> },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                  active
                    ? item.id === 'pregnancy'
                      ? 'bg-[#7A5FA6] text-white shadow-xs'
                      : item.id === 'postpartum'
                        ? 'bg-[#4E7A58] text-white shadow-xs'
                        : 'bg-[#D94B70] text-white shadow-xs'
                    : 'text-[#88747D] hover:text-[#35252B] hover:bg-[#FFF1F4]',
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview Canvas */}
      <div className="p-5 sm:p-8 lg:p-9 bg-gradient-to-br from-[#FFFDFC] via-[#FFF9F6] to-[#FFF1F4]/45">
        {tab === 'menstrual' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            <div className="lg:col-span-5 flex justify-center">
              <CyclePhaseWheel
                currentCycleDay={previewDay}
                averageCycleLength={28}
                averagePeriodLength={5}
                lutealPhaseLength={14}
                activePhaseKey={selectedPhase}
                onSelectPhase={setSelectedPhase}
              />
            </div>
            <div className="lg:col-span-7 space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#D94B70]">Sample cycle calendar</p>
                <h3 className="font-display text-2xl font-medium text-[#35252B] mt-0.5">
                  Tap a day to preview cycle insights
                </h3>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {SAMPLE_CALENDAR_DAYS.map((d) => {
                  const selected = d.day === previewDay;
                  let style = 'bg-white border-[#F2DFE6] text-[#35252B] hover:bg-[#FFF1F4]';
                  if (d.status === 'period') style = 'bg-[#D94B70] border-[#B83257] text-white';
                  else if (d.status === 'forecast') style = 'bg-[#FFF1F4] border-dashed border-[#E89EB4] text-[#B83257]';
                  else if (d.status === 'fertile') style = 'bg-[#DDEBDD] border-[#BBD6BF] text-[#2D5035]';
                  else if (d.status === 'ovulation') style = 'bg-[#EAE3F8] border-[#C9B7EB] text-[#4C366E]';
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => setPreviewDay(d.day)}
                      className={cn(
                        'min-h-[48px] rounded-2xl border text-xs font-semibold tabular-nums transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5',
                        style,
                        selected && 'ring-2 ring-[#35252B] ring-offset-1 scale-[1.03]',
                      )}
                    >
                      <span>{d.day}</span>
                      {d.status === 'ovulation' && <span className="h-1.5 w-1.5 rounded-full bg-[#7A5FA6]" />}
                      {d.status === 'period' && <span className="h-1.5 w-1.5 rounded-full bg-white/80" />}
                    </button>
                  );
                })}
              </div>
              <div className="rounded-2xl border border-[#F2DFE6] bg-white px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#B83257] tabular-nums">
                    Day {activeSampleDay.day} · Preview note
                  </p>
                  <p className="text-sm text-[#35252B] mt-0.5">{activeSampleDay.note}</p>
                </div>
                <span className="text-xs text-[#88747D]">Informational estimate</span>
              </div>
            </div>
          </div>
        )}

        {tab === 'pregnancy' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            <div className="lg:col-span-4 flex justify-center">
              <PregnancyProgressGauge
                weeks={previewWeek}
                days={3}
                progressPercent={pregPct}
              />
            </div>
            <div className="lg:col-span-4">
              <BotanicalSizeMedallion
                week={previewWeek}
                sizeComparison={weekGuide.sizeComparison}
                trimester={weekGuide.trimester}
              />
            </div>
            <div className="lg:col-span-4 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#5E4686]">
                  Trimester {weekGuide.trimester} · Sample week explorer
                </p>
                <h3 className="font-display text-2xl font-medium text-[#35252B] mt-0.5">
                  Week {previewWeek} bloom guide
                </h3>
                <p className="text-sm text-[#5A4F6B] leading-relaxed mt-2">
                  {weekGuide.babyDevelopment}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_WEEKS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setPreviewWeek(w)}
                    className={cn(
                      'min-h-[36px] px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer tabular-nums',
                      previewWeek === w
                        ? 'bg-[#7A5FA6] border-[#5E4686] text-white shadow-xs'
                        : 'bg-white border-[#DFD4F2] text-[#5E4686] hover:bg-[#EAE3F8]',
                    )}
                  >
                    Wk {w}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'postpartum' && (
          <div className="space-y-6">
            <PostpartumWellnessRings
              avgSleep={5.8}
              avgMood={3.9}
              avgComfort={78}
              todayFeedCount={6}
            />
            <div className="rounded-3xl border border-[#DCE8DC] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <p className="text-xs font-semibold text-[#396142]">Week 3 · Sample healing trend</p>
                  <h3 className="font-display text-xl font-medium text-[#35252B]">
                    Gentle rest &amp; emotional balance
                  </h3>
                </div>
                <span className="text-xs text-[#6E7E72]">Illustrative 7-day preview</span>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={SAMPLE_PP_SERIES} margin={{ top: 8, right: 12, left: 12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="ppPreviewSleep" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#4E7A58" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#4E7A58" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="ppPreviewMood" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7A5FA6" stopOpacity={0.24} />
                        <stop offset="100%" stopColor="#7A5FA6" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#7D8A80' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #DCE8DC',
                        borderRadius: '14px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="sleep"
                      name="Sleep (hrs)"
                      stroke="#4E7A58"
                      strokeWidth={2.5}
                      fill="url(#ppPreviewSleep)"
                    />
                    <Area
                      type="monotone"
                      dataKey="mood"
                      name="Mood (1–5)"
                      stroke="#7A5FA6"
                      strokeWidth={2.2}
                      fill="url(#ppPreviewMood)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
