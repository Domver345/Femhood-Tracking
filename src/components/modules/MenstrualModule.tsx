import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarDays, CalendarHeart, Droplets, Flower2, Moon, Plus, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { COMMON_MOODS, COMMON_SYMPTOMS } from '../../lib/education-content.ts';
import {
  calculateCyclePrediction,
  formatReadableDate,
  todayISODate,
} from '../../lib/health-calculations.ts';
import type { BootstrapPayload, MenstrualCycle } from '../../lib/types.ts';
import {
  Button,
  Card,
  Dialog,
  EmptyState,
  FieldLabel,
  Input,
  MedicalNote,
  Select,
  Textarea,
  TintedIconBox,
} from '../ui/primitives.tsx';
import {
  buildCyclePhases,
  CyclePhaseCards,
  CyclePhaseWheel,
  detectPhaseKey,
  getMoodIcon,
  getSymptomIcon,
  type CyclePhaseKey,
} from '../visuals/MenstrualVisuals.tsx';
import { WellnessImage } from '../visuals/WellnessImage.tsx';

interface MenstrualModuleProps {
  data: BootstrapPayload;
  onSaveCycle: (payload: { startDate: string; endDate?: string; notes?: string }, id?: number) => Promise<void>;
  onDeleteCycle: (id: number) => Promise<void>;
  onSaveDailyLog: (payload: {
    logDate: string;
    module: 'menstrual';
    flowLevel: 'none' | 'spotting' | 'light' | 'medium' | 'heavy';
    symptoms: string[];
    moods: string[];
    painLevel: number | null;
    energyLevel: number | null;
    sleepHours: number | null;
    basalTempC: number | null;
    cervicalMucus: string | null;
    notes: string | null;
  }) => Promise<void>;
}

const FLOW_OPTIONS: Array<{
  value: 'none' | 'spotting' | 'light' | 'medium' | 'heavy';
  label: string;
  swatch: string;
}> = [
  { value: 'none', label: 'None', swatch: 'bg-[#F2E6EA]' },
  { value: 'spotting', label: 'Spotting', swatch: 'bg-[#F7C6D4]' },
  { value: 'light', label: 'Light', swatch: 'bg-[#EC94AE]' },
  { value: 'medium', label: 'Medium', swatch: 'bg-[#D94B70]' },
  { value: 'heavy', label: 'Heavy', swatch: 'bg-[#9E2448]' },
];

export const MenstrualModule: React.FC<MenstrualModuleProps> = ({
  data,
  onSaveCycle,
  onDeleteCycle,
  onSaveDailyLog,
}) => {
  const prediction = useMemo(
    () =>
      calculateCyclePrediction(
        data.cycles,
        data.user.averageCycleLength,
        data.user.averagePeriodLength,
        data.user.lutealPhaseLength,
      ),
    [data.cycles, data.user.averageCycleLength, data.user.averagePeriodLength, data.user.lutealPhaseLength],
  );

  const cyclePhases = useMemo(
    () =>
      buildCyclePhases(
        prediction.averageCycleLength,
        prediction.averagePeriodLength,
        data.user.lutealPhaseLength,
      ),
    [prediction.averageCycleLength, prediction.averagePeriodLength, data.user.lutealPhaseLength],
  );

  const currentPhaseKey = useMemo(
    () =>
      detectPhaseKey(
        prediction.currentCycleDay,
        prediction.averageCycleLength,
        prediction.averagePeriodLength,
        data.user.lutealPhaseLength,
      ),
    [
      prediction.currentCycleDay,
      prediction.averageCycleLength,
      prediction.averagePeriodLength,
      data.user.lutealPhaseLength,
    ],
  );
  const [selectedPhaseKey, setSelectedPhaseKey] = useState<CyclePhaseKey>(currentPhaseKey);
  useEffect(() => {
    setSelectedPhaseKey(currentPhaseKey);
  }, [currentPhaseKey]);

  // Cycle modal state
  const [cycleDialogOpen, setCycleDialogOpen] = useState(false);
  const [editingCycle, setEditingCycle] = useState<MenstrualCycle | null>(null);
  const [cycleStart, setCycleStart] = useState(todayISODate());
  const [cycleEnd, setCycleEnd] = useState('');
  const [cycleNotes, setCycleNotes] = useState('');
  const [savingCycle, setSavingCycle] = useState(false);
  const [deletingCycleId, setDeletingCycleId] = useState<number | null>(null);

  // Daily check-in state
  const [logDate, setLogDate] = useState(todayISODate());
  const existingLog = useMemo(
    () => data.dailyLogs.find((l) => l.logDate === logDate),
    [data.dailyLogs, logDate],
  );

  const [flowLevel, setFlowLevel] = useState<'none' | 'spotting' | 'light' | 'medium' | 'heavy'>(
    existingLog?.flowLevel ?? 'none',
  );
  const [symptoms, setSymptoms] = useState<string[]>(existingLog?.symptoms ?? []);
  const [moods, setMoods] = useState<string[]>(existingLog?.moods ?? []);
  const [painLevel, setPainLevel] = useState<string>(
    existingLog?.painLevel !== null && existingLog?.painLevel !== undefined
      ? String(existingLog.painLevel)
      : '',
  );
  const [energyLevel, setEnergyLevel] = useState<string>(
    existingLog?.energyLevel !== null && existingLog?.energyLevel !== undefined
      ? String(existingLog.energyLevel)
      : '3',
  );
  const [sleepHours, setSleepHours] = useState<string>(
    existingLog?.sleepHours !== null && existingLog?.sleepHours !== undefined
      ? String(existingLog.sleepHours)
      : '',
  );
  const [basalTempC, setBasalTempC] = useState<string>(
    existingLog?.basalTempC !== null && existingLog?.basalTempC !== undefined
      ? String(existingLog.basalTempC)
      : '',
  );
  const [cervicalMucus, setCervicalMucus] = useState<string>(existingLog?.cervicalMucus ?? '');
  const [logNotes, setLogNotes] = useState<string>(existingLog?.notes ?? '');
  const [savingLog, setSavingLog] = useState(false);

  const syncLogDate = (nextDate: string) => {
    setLogDate(nextDate);
  };

  useEffect(() => {
    const match = data.dailyLogs.find((l) => l.logDate === logDate);
    setFlowLevel(match?.flowLevel ?? 'none');
    setSymptoms(match?.symptoms ?? []);
    setMoods(match?.moods ?? []);
    setPainLevel(match?.painLevel !== null && match?.painLevel !== undefined ? String(match.painLevel) : '');
    setEnergyLevel(match?.energyLevel !== null && match?.energyLevel !== undefined ? String(match.energyLevel) : '3');
    setSleepHours(match?.sleepHours !== null && match?.sleepHours !== undefined ? String(match.sleepHours) : '');
    setBasalTempC(match?.basalTempC !== null && match?.basalTempC !== undefined ? String(match.basalTempC) : '');
    setCervicalMucus(match?.cervicalMucus ?? '');
    setLogNotes(match?.notes ?? '');
  }, [logDate, data.dailyLogs]);

  const openNewCycle = () => {
    setEditingCycle(null);
    setCycleStart(todayISODate());
    setCycleEnd('');
    setCycleNotes('');
    setCycleDialogOpen(true);
  };

  const openEditCycle = (cycle: MenstrualCycle) => {
    setEditingCycle(cycle);
    setCycleStart(cycle.startDate);
    setCycleEnd(cycle.endDate ?? '');
    setCycleNotes(cycle.notes ?? '');
    setCycleDialogOpen(true);
  };

  const handleCycleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cycleEnd && cycleEnd < cycleStart) {
      toast.error('End date cannot be earlier than start date.');
      return;
    }
    setSavingCycle(true);
    try {
      await onSaveCycle(
        {
          startDate: cycleStart,
          endDate: cycleEnd || undefined,
          notes: cycleNotes.trim() || undefined,
        },
        editingCycle?.id,
      );
      toast.success(editingCycle ? 'Cycle updated.' : 'Period start date logged.');
      setCycleDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save cycle.');
    } finally {
      setSavingCycle(false);
    }
  };

  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLog(true);
    try {
      await onSaveDailyLog({
        logDate,
        module: 'menstrual',
        flowLevel,
        symptoms,
        moods,
        painLevel: painLevel === '' ? null : Number(painLevel),
        energyLevel: energyLevel === '' ? null : Number(energyLevel),
        sleepHours: sleepHours === '' ? null : Number(sleepHours),
        basalTempC: basalTempC === '' ? null : Number(basalTempC),
        cervicalMucus: cervicalMucus || null,
        notes: logNotes.trim() || null,
      });
      toast.success(`Daily log saved for ${formatReadableDate(logDate, 'MMM d')}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save daily log.');
    } finally {
      setSavingLog(false);
    }
  };

  const toggleItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const chartData = useMemo(
    () =>
      [...data.cycles]
        .filter((c) => c.cycleLengthDays && c.cycleLengthDays >= 18 && c.cycleLengthDays <= 60)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .slice(-8)
        .map((c) => ({
          label: formatReadableDate(c.startDate, 'MMM d'),
          days: c.cycleLengthDays as number,
        })),
    [data.cycles],
  );

  const cycleProgress = prediction.currentCycleDay
    ? Math.min(100, Math.round((prediction.currentCycleDay / Math.max(1, prediction.averageCycleLength)) * 100))
    : 0;

  return (
    <div className="space-y-7">
      {/* Signature Rose & Blush Hero Card with Botanical Illustration */}
      <section className="relative overflow-hidden rounded-[2rem] bg-rose-hero border border-[#F3CBD7] shadow-wellness p-6 sm:p-8 lg:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 h-56 w-56 rounded-full bg-white/45 blur-2xl"
        />
        <div className="relative grid grid-cols-1 md:grid-cols-12 gap-7 items-center">
          <div className="md:col-span-7 space-y-4">
            <p className="text-xs font-semibold tracking-wide text-[#B83257]">
              Menstrual cycle · Pattern forecast
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#35252B] tracking-tight tabular-nums leading-[1.06]">
              {prediction.hasData ? `Cycle day ${prediction.currentCycleDay}` : 'Begin your cycle rhythm'}
            </h1>
            <p className="text-sm sm:text-base text-[#6A4E58] max-w-xl leading-relaxed">
              <strong className="font-semibold text-[#35252B]">{prediction.currentPhaseLabel}</strong>{' '}
              — {prediction.currentPhaseNote}
            </p>

            {/* Soft Phase Progress Bar */}
            {prediction.hasData && (
              <div className="pt-1 max-w-md">
                <div className="flex justify-between text-[11px] font-medium text-[#886874] mb-1.5 tabular-nums">
                  <span>Day 1</span>
                  <span>
                    {prediction.daysUntilNextPeriod !== null && prediction.daysUntilNextPeriod > 0
                      ? `${prediction.daysUntilNextPeriod} days until est. period`
                      : `Avg ${prediction.averageCycleLength}-day cycle`}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/80 overflow-hidden border border-[#F2CFD9]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#E87A98] to-[#D94B70] transition-all duration-500"
                    style={{ width: `${cycleProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-wrap gap-3">
              <Button variant="primary" onClick={openNewCycle}>
                <Plus className="w-4 h-4" />
                <span>Log period</span>
              </Button>
              <a
                href="#daily-checkin"
                className="inline-flex min-h-[44px] items-center rounded-2xl bg-white/85 px-4 py-2 text-sm font-semibold text-[#B83257] border border-[#F2CFD9] hover:bg-white transition-colors whitespace-nowrap"
              >
                Today&apos;s check-in
              </a>
            </div>
          </div>

          <div className="md:col-span-5 flex justify-center md:justify-end">
            <div className="rounded-[2rem] border border-white bg-white/80 backdrop-blur-xs shadow-md p-4">
              <CyclePhaseWheel
                currentCycleDay={prediction.currentCycleDay}
                averageCycleLength={prediction.averageCycleLength}
                averagePeriodLength={prediction.averagePeriodLength}
                lutealPhaseLength={data.user.lutealPhaseLength}
                activePhaseKey={selectedPhaseKey}
                onSelectPhase={setSelectedPhaseKey}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Jewel-Tinted Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card interactive className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#88747D]">Next period est.</p>
            <TintedIconBox tone="rose" className="h-9 w-9 rounded-xl">
              <CalendarHeart className="w-4 h-4" />
            </TintedIconBox>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-medium text-[#35252B] tabular-nums">
              {prediction.nextPeriodStart ? formatReadableDate(prediction.nextPeriodStart, 'MMM d') : '—'}
            </p>
            <p className="mt-1 text-xs font-medium text-[#B83257] tabular-nums">
              {prediction.daysUntilNextPeriod === null
                ? 'Log a start date'
                : prediction.daysUntilNextPeriod > 0
                  ? `In ${prediction.daysUntilNextPeriod} days`
                  : prediction.daysUntilNextPeriod === 0
                    ? 'Estimated today'
                    : `${Math.abs(prediction.daysUntilNextPeriod)}d past estimate`}
            </p>
          </div>
        </Card>

        <Card interactive className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#88747D]">Est. ovulation</p>
            <TintedIconBox tone="sage" className="h-9 w-9 rounded-xl">
              <Flower2 className="w-4 h-4" />
            </TintedIconBox>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-medium text-[#35252B] tabular-nums">
              {prediction.ovulationEstimate ? formatReadableDate(prediction.ovulationEstimate, 'MMM d') : '—'}
            </p>
            <p className="mt-1 text-xs font-medium text-[#396142]">
              {prediction.fertileWindowStart && prediction.fertileWindowEnd
                ? `${formatReadableDate(prediction.fertileWindowStart, 'MMM d')} – ${formatReadableDate(prediction.fertileWindowEnd, 'MMM d')}`
                : 'Approximate window'}
            </p>
          </div>
        </Card>

        <Card interactive className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#88747D]">Average cycle</p>
            <TintedIconBox tone="lavender" className="h-9 w-9 rounded-xl">
              <Moon className="w-4 h-4" />
            </TintedIconBox>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-medium text-[#35252B] tabular-nums">
              {prediction.averageCycleLength}d
            </p>
            <p className="mt-1 text-xs text-[#88747D] tabular-nums">
              {prediction.shortestCycle && prediction.longestCycle
                ? `Range ${prediction.shortestCycle}–${prediction.longestCycle} days`
                : 'Using initial baseline'}
            </p>
          </div>
        </Card>

        <Card interactive className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#88747D]">Average period</p>
            <TintedIconBox tone="cream" className="h-9 w-9 rounded-xl">
              <Sparkles className="w-4 h-4" />
            </TintedIconBox>
          </div>
          <div>
            <p className="font-display text-2xl sm:text-3xl font-medium text-[#35252B] tabular-nums">
              {prediction.averagePeriodLength}d
            </p>
            <p className="mt-1 text-xs text-[#88747D] tabular-nums">
              {data.cycles.length} {data.cycles.length === 1 ? 'cycle' : 'cycles'} recorded
            </p>
          </div>
        </Card>
      </div>

      {/* Illustrated Cycle Phases Overview */}
      <Card className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#D94B70]">Your cycle rhythm</p>
            <h2 className="font-display text-2xl font-medium text-[#35252B] mt-0.5">
              Four phases of a typical cycle
            </h2>
            <p className="text-xs text-[#88747D] mt-0.5">
              Select a phase to highlight it on your wheel and read gentle care cues.
            </p>
          </div>
          <div className="w-28 h-20 rounded-2xl overflow-hidden border border-[#F2DFE6] bg-[#FFF9F6] shrink-0 hidden sm:block">
            <WellnessImage
              src="/src/assets/images/illust_menstrual_cycle_1798477709419.jpg"
              alt="Editorial botanical wreath representing menstrual phases"
              fallbackTone="rose"
            />
          </div>
        </div>
        <CyclePhaseCards
          phases={cyclePhases}
          currentPhaseKey={currentPhaseKey}
          selectedPhaseKey={selectedPhaseKey}
          onSelectPhase={setSelectedPhaseKey}
        />
      </Card>

      {/* Main Split: Daily Check-In + Trend/History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card id="daily-checkin" className="lg:col-span-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F5E7EC]">
            <div>
              <h2 className="font-display text-2xl font-medium text-[#35252B]">Daily check-in</h2>
              <p className="text-xs text-[#88747D] mt-0.5">
                How does your body feel today? Track flow, symptoms, and mood gently.
              </p>
            </div>
            <Input
              type="date"
              aria-label="Log date"
              max={todayISODate()}
              value={logDate}
              onChange={(e) => syncLogDate(e.target.value)}
              className="sm:w-44"
            />
          </div>

          <form onSubmit={(e) => void handleSaveLog(e)} className="mt-5 space-y-5">
            <div>
              <FieldLabel>Flow intensity</FieldLabel>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {FLOW_OPTIONS.map((opt) => {
                  const selected = flowLevel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFlowLevel(opt.value)}
                      className={`min-h-[44px] px-3 rounded-2xl text-xs font-semibold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        selected
                          ? 'border-[#D94B70] bg-gradient-to-b from-[#FFF1F4] to-[#FCE4EB] text-[#B83257] shadow-xs'
                          : 'border-[#F2DFE6] bg-[#FFFDFC] text-[#6D5A63] hover:bg-[#FFF1F4]'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${opt.swatch}`} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <FieldLabel>Physical symptoms</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {COMMON_SYMPTOMS.map((s) => {
                  const active = symptoms.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleItem(symptoms, s, setSymptoms)}
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-2xl text-xs font-medium border transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#D94B70] bg-[#D94B70] text-white shadow-xs'
                          : 'border-[#F2DFE6] bg-[#FFF9F6] text-[#6D5A63] hover:bg-[#FCE4EB]/70 hover:border-[#EFC1D0]'
                      }`}
                    >
                      <span className={active ? 'text-white' : 'text-[#D94B70]'}>
                        {getSymptomIcon(s)}
                      </span>
                      <span>{s}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <FieldLabel>Moods &amp; feelings</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {COMMON_MOODS.map((m) => {
                  const active = moods.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleItem(moods, m, setMoods)}
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-2xl text-xs font-medium border transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#7A5FA6] bg-[#EAE3F8] text-[#4C366E] shadow-xs'
                          : 'border-[#EFE9F7] bg-[#FAF8FE] text-[#6D5A63] hover:bg-[#EAE3F8]/70'
                      }`}
                    >
                      <span className={active ? 'text-[#5E4686]' : 'text-[#7A5FA6]'}>
                        {getMoodIcon(m)}
                      </span>
                      <span>{m}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <FieldLabel htmlFor="pain-level" hint="0–10">
                  Pain
                </FieldLabel>
                <Input
                  id="pain-level"
                  type="number"
                  min={0}
                  max={10}
                  value={painLevel}
                  onChange={(e) => setPainLevel(e.target.value)}
                  placeholder="—"
                />
              </div>
              <div>
                <FieldLabel htmlFor="energy-level" hint="1–5">
                  Energy
                </FieldLabel>
                <Select
                  id="energy-level"
                  value={energyLevel}
                  onChange={(e) => setEnergyLevel(e.target.value)}
                >
                  <option value="">—</option>
                  <option value="1">1 · Very low</option>
                  <option value="2">2 · Low</option>
                  <option value="3">3 · Steady</option>
                  <option value="4">4 · Good</option>
                  <option value="5">5 · Radiant</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="sleep-hours" hint="hrs">
                  Sleep
                </FieldLabel>
                <Input
                  id="sleep-hours"
                  type="number"
                  step="0.5"
                  min={0}
                  max={24}
                  value={sleepHours}
                  onChange={(e) => setSleepHours(e.target.value)}
                  placeholder="7.5"
                />
              </div>
              <div>
                <FieldLabel htmlFor="basal-temp" hint="°C">
                  BBT
                </FieldLabel>
                <Input
                  id="basal-temp"
                  type="number"
                  step="0.01"
                  min={34}
                  max={41}
                  value={basalTempC}
                  onChange={(e) => setBasalTempC(e.target.value)}
                  placeholder="36.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="cervical-mucus" hint="optional">
                  Cervical mucus
                </FieldLabel>
                <Select
                  id="cervical-mucus"
                  value={cervicalMucus}
                  onChange={(e) => setCervicalMucus(e.target.value)}
                >
                  <option value="">Not logged</option>
                  <option value="dry">Dry</option>
                  <option value="sticky">Sticky</option>
                  <option value="creamy">Creamy</option>
                  <option value="watery">Watery</option>
                  <option value="egg_white">Egg-white / stretchy</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="daily-notes" hint="optional">
                  Brief note
                </FieldLabel>
                <Input
                  id="daily-notes"
                  value={logNotes}
                  onChange={(e) => setLogNotes(e.target.value)}
                  placeholder="Stress, travel, cravings..."
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <span className="text-xs text-[#88747D]">
                {existingLog
                  ? 'Updating your saved check-in for this date.'
                  : 'Save today’s cues to spot gentle cycle patterns.'}
              </span>
              <Button type="submit" variant="primary" disabled={savingLog}>
                {savingLog ? 'Saving...' : 'Save check-in'}
              </Button>
            </div>
          </form>
        </Card>

        <div className="lg:col-span-5 space-y-6">
          <Card>
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-display text-2xl font-medium text-[#35252B]">Cycle rhythm</h2>
              <span className="text-xs font-medium text-[#D94B70] tabular-nums">
                Avg {prediction.averageCycleLength}d
              </span>
            </div>
            <p className="text-xs text-[#88747D] mb-4">
              Days between consecutive logged period start dates.
            </p>
            {chartData.length >= 2 ? (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 8, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="cycleBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#D94B70" stopOpacity={0.95} />
                        <stop offset="100%" stopColor="#F4B2C4" stopOpacity={0.85} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F4E3E9" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#88747D' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[18, 42]} tick={{ fontSize: 11, fill: '#88747D' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: '#FFF1F4' }}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #F2DFE6',
                        borderRadius: '16px',
                        boxShadow: '0 10px 24px -10px rgba(184, 50, 87, 0.2)',
                        fontSize: '12px',
                        color: '#35252B',
                      }}
                      formatter={(value) => [`${value} days`, 'Cycle length']}
                    />
                    <ReferenceLine
                      y={prediction.averageCycleLength}
                      stroke="#B83257"
                      strokeDasharray="4 4"
                    />
                    <Bar dataKey="days" radius={[10, 10, 4, 4]} maxBarSize={38}>
                      {chartData.map((entry, idx) => (
                        <Cell
                          key={entry.label}
                          fill={idx === chartData.length - 1 ? '#D94B70' : 'url(#cycleBarGrad)'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                spotKind="trend"
                title="Building your trend"
                description="Log at least three period start dates to reveal your cycle rhythm chart."
              />
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-medium text-[#35252B]">Cycle history</h2>
              <span className="text-xs font-medium text-[#88747D] tabular-nums">
                {data.cycles.length} logged
              </span>
            </div>
            {data.cycles.length === 0 ? (
              <EmptyState
                spotKind="cycles"
                title="No periods logged yet"
                description="Start by recording the first day of your most recent period."
                action={
                  <Button variant="primary" size="sm" onClick={openNewCycle}>
                    Log first period
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {data.cycles.slice(0, 8).map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#F4E3E9] bg-[#FFF9F6] px-4 py-3 hover:bg-[#FFF1F4] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => openEditCycle(c)}
                      className="text-left min-w-0 flex-1 cursor-pointer group flex items-center gap-3"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FCE4EB] text-[#D94B70]">
                        <Droplets className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#35252B] group-hover:text-[#B83257] transition-colors tabular-nums truncate">
                          {formatReadableDate(c.startDate, 'MMM d, yyyy')}
                          {c.endDate ? ` – ${formatReadableDate(c.endDate, 'MMM d')}` : ''}
                        </p>
                        <p className="text-xs text-[#88747D] mt-0.5 tabular-nums">
                          {c.cycleLengthDays ? `${c.cycleLengthDays}-day cycle` : 'Current cycle'}
                          {c.periodLengthDays ? ` · ${c.periodLengthDays}-day period` : ''}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={deletingCycleId === c.id}
                      aria-label={`Delete cycle starting ${c.startDate}`}
                      onClick={() => {
                        setDeletingCycleId(c.id);
                        void onDeleteCycle(c.id)
                          .then(() => toast.success('Cycle deleted.'))
                          .catch((err) =>
                            toast.error(err instanceof Error ? err.message : 'Unable to delete cycle.'),
                          )
                          .finally(() => setDeletingCycleId(null));
                      }}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#A8929B] hover:text-[#B83257] hover:bg-[#FCE4EB] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <MedicalNote>
        Cycle, ovulation, and fertile window predictions are statistical estimates based on your logged
        start dates and typical luteal phase length. They are not medical diagnoses and must not be
        relied upon for contraception.
      </MedicalNote>

      <Dialog
        open={cycleDialogOpen}
        onClose={() => setCycleDialogOpen(false)}
        title={editingCycle ? 'Edit period record' : 'Log a period'}
        description="Period lengths and cycle averages recalculate automatically."
      >
        <form onSubmit={(e) => void handleCycleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="cycle-start">Start date</FieldLabel>
              <Input
                id="cycle-start"
                type="date"
                required
                value={cycleStart}
                onChange={(e) => setCycleStart(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="cycle-end" hint="optional">
                End date
              </FieldLabel>
              <Input
                id="cycle-end"
                type="date"
                min={cycleStart}
                value={cycleEnd}
                onChange={(e) => setCycleEnd(e.target.value)}
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="cycle-notes" hint="optional">
              Notes
            </FieldLabel>
            <Textarea
              id="cycle-notes"
              value={cycleNotes}
              onChange={(e) => setCycleNotes(e.target.value)}
              placeholder="Flow changes, discomfort, or anything to remember..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setCycleDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingCycle}>
              {savingCycle ? 'Saving...' : editingCycle ? 'Update cycle' : 'Save period'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
