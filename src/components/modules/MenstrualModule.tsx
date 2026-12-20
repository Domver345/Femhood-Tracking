import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarDays, Droplets, Plus, Trash2 } from 'lucide-react';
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
} from '../ui/primitives.tsx';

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

const FLOW_OPTIONS: Array<{ value: 'none' | 'spotting' | 'light' | 'medium' | 'heavy'; label: string }> = [
  { value: 'none', label: 'None' },
  { value: 'spotting', label: 'Spotting' },
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'heavy', label: 'Heavy' },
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

  // Cycle modal state
  const [cycleDialogOpen, setCycleDialogOpen] = useState(false);
  const [editingCycle, setEditingCycle] = useState<MenstrualCycle | null>(null);
  const [cycleStart, setCycleStart] = useState(todayISODate());
  const [cycleEnd, setCycleEnd] = useState('');
  const [cycleNotes, setCycleNotes] = useState('');
  const [savingCycle, setSavingCycle] = useState(false);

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
    const match = data.dailyLogs.find((l) => l.logDate === nextDate);
    setFlowLevel(match?.flowLevel ?? 'none');
    setSymptoms(match?.symptoms ?? []);
    setMoods(match?.moods ?? []);
    setPainLevel(match?.painLevel !== null && match?.painLevel !== undefined ? String(match.painLevel) : '');
    setEnergyLevel(match?.energyLevel !== null && match?.energyLevel !== undefined ? String(match.energyLevel) : '3');
    setSleepHours(match?.sleepHours !== null && match?.sleepHours !== undefined ? String(match.sleepHours) : '');
    setBasalTempC(match?.basalTempC !== null && match?.basalTempC !== undefined ? String(match.basalTempC) : '');
    setCervicalMucus(match?.cervicalMucus ?? '');
    setLogNotes(match?.notes ?? '');
  };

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

  return (
    <div className="space-y-8">
      {/* Module Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#A85862] mb-1">Menstrual tracker · Pattern estimates</p>
          <h1 className="font-display text-3xl font-medium text-[#262321] tracking-tight">
            {prediction.hasData ? `Cycle day ${prediction.currentCycleDay}` : 'Your cycle overview'}
          </h1>
          <p className="mt-1.5 text-sm text-[#68625C] max-w-2xl">
            {prediction.currentPhaseLabel} · {prediction.currentPhaseNote}
          </p>
        </div>
        <Button variant="primary" onClick={openNewCycle}>
          <Plus className="w-4 h-4" />
          <span>Log period</span>
        </Button>
      </div>

      {/* Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs text-[#68625C]">Next period estimate</p>
          <p className="mt-2 font-display text-2xl font-medium text-[#262321] tabular-nums">
            {prediction.nextPeriodStart ? formatReadableDate(prediction.nextPeriodStart, 'MMM d') : '—'}
          </p>
          <p className="mt-1 text-xs text-[#A85862] tabular-nums">
            {prediction.daysUntilNextPeriod === null
              ? 'Log a start date'
              : prediction.daysUntilNextPeriod > 0
                ? `In ${prediction.daysUntilNextPeriod} days`
                : prediction.daysUntilNextPeriod === 0
                  ? 'Estimated today'
                  : `${Math.abs(prediction.daysUntilNextPeriod)}d past estimate`}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#68625C]">Est. ovulation</p>
          <p className="mt-2 font-display text-2xl font-medium text-[#262321] tabular-nums">
            {prediction.ovulationEstimate ? formatReadableDate(prediction.ovulationEstimate, 'MMM d') : '—'}
          </p>
          <p className="mt-1 text-xs text-[#4E7261]">
            {prediction.fertileWindowStart && prediction.fertileWindowEnd
              ? `${formatReadableDate(prediction.fertileWindowStart, 'MMM d')} – ${formatReadableDate(prediction.fertileWindowEnd, 'MMM d')}`
              : 'Approximate window'}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#68625C]">Average cycle</p>
          <p className="mt-2 font-display text-2xl font-medium text-[#262321] tabular-nums">
            {prediction.averageCycleLength} days
          </p>
          <p className="mt-1 text-xs text-[#68625C] tabular-nums">
            {prediction.shortestCycle && prediction.longestCycle
              ? `Range ${prediction.shortestCycle}–${prediction.longestCycle} days`
              : 'Using initial baseline'}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#68625C]">Average period</p>
          <p className="mt-2 font-display text-2xl font-medium text-[#262321] tabular-nums">
            {prediction.averagePeriodLength} days
          </p>
          <p className="mt-1 text-xs text-[#68625C] tabular-nums">
            {data.cycles.length} {data.cycles.length === 1 ? 'cycle' : 'cycles'} recorded
          </p>
        </Card>
      </div>

      {/* Main Split: Daily Check-In + History/Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFEAE4]">
            <div>
              <h2 className="font-display text-xl font-medium text-[#262321]">Daily check-in</h2>
              <p className="text-xs text-[#68625C] mt-0.5">Record flow, symptoms, mood, and body cues.</p>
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
              <div className="flex flex-wrap gap-2">
                {FLOW_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFlowLevel(opt.value)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      flowLevel === opt.value
                        ? 'border-[#A85862] bg-[#F7ECEE] text-[#7D363F]'
                        : 'border-[#E8E1D9] bg-white text-[#5A544E] hover:bg-[#FAF8F5]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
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
                      className={`min-h-[36px] px-3 rounded-xl text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#262321] bg-[#262321] text-white'
                          : 'border-[#E8E1D9] bg-[#FAF8F5] text-[#5A544E] hover:bg-[#F3EFEA]'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <FieldLabel>Moods</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {COMMON_MOODS.map((m) => {
                  const active = moods.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleItem(moods, m, setMoods)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#6D5B8A] bg-[#F1EEF6] text-[#4C3D63]'
                          : 'border-[#E8E1D9] bg-[#FAF8F5] text-[#5A544E] hover:bg-[#F3EFEA]'
                      }`}
                    >
                      {m}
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
                  <option value="5">5 · High</option>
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
                  placeholder="Stress, travel, medication..."
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2">
              <span className="text-xs text-[#7E766E]">
                {existingLog ? 'Updating saved entry for this date.' : 'No check-in saved for this date yet.'}
              </span>
              <Button type="submit" variant="primary" disabled={savingLog}>
                {savingLog ? 'Saving...' : 'Save check-in'}
              </Button>
            </div>
          </form>
        </Card>

        <div className="lg:col-span-5 space-y-6">
          <Card>
            <h2 className="font-display text-xl font-medium text-[#262321]">Cycle length trend</h2>
            <p className="text-xs text-[#68625C] mt-0.5 mb-4">
              Days between consecutive logged period starts.
            </p>
            {chartData.length >= 2 ? (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE4" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#7E766E' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[18, 42]} tick={{ fontSize: 11, fill: '#7E766E' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E8E1D9',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [`${value} days`, 'Cycle length']}
                    />
                    <ReferenceLine y={prediction.averageCycleLength} stroke="#A85862" strokeDasharray="4 4" />
                    <Bar dataKey="days" fill="#C99299" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                icon={<CalendarDays className="w-5 h-5" />}
                title="More history needed"
                description="Log at least three period start dates to chart observed cycle length trends."
              />
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-medium text-[#262321]">Cycle history</h2>
              <span className="text-xs text-[#7E766E] tabular-nums">{data.cycles.length} logged</span>
            </div>
            {data.cycles.length === 0 ? (
              <EmptyState
                icon={<Droplets className="w-5 h-5" />}
                title="No periods logged yet"
                description="Start by logging the first day of your most recent period."
                action={
                  <Button variant="primary" size="sm" onClick={openNewCycle}>
                    Log first period
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-[#EFEAE4]">
                {data.cycles.slice(0, 8).map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-3 py-3">
                    <button
                      type="button"
                      onClick={() => openEditCycle(c)}
                      className="text-left min-w-0 flex-1 cursor-pointer group"
                    >
                      <p className="text-sm font-medium text-[#262321] group-hover:text-[#A85862] transition-colors tabular-nums">
                        {formatReadableDate(c.startDate, 'MMM d, yyyy')}
                        {c.endDate ? ` – ${formatReadableDate(c.endDate, 'MMM d')}` : ''}
                      </p>
                      <p className="text-xs text-[#68625C] mt-0.5 tabular-nums">
                        {c.cycleLengthDays ? `${c.cycleLengthDays}-day cycle` : 'Current cycle'}
                        {c.periodLengthDays ? ` · ${c.periodLengthDays}-day period` : ''}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete cycle starting ${c.startDate}`}
                      onClick={() => {
                        void onDeleteCycle(c.id).then(() => toast.success('Cycle deleted.'));
                      }}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#8C847C] hover:text-[#B43D44] hover:bg-[#F7ECEE] transition-colors cursor-pointer"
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
              placeholder="Flow changes, clots, discomfort, or anything to remember..."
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
