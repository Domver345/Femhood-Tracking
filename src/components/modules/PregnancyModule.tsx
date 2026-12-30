import React, { useEffect, useMemo, useState } from 'react';
import { format, subDays } from 'date-fns';
import { Baby, Check, Flower2, Heart, Pause, Play, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getWeeklyGuide, PREGNANCY_WEEKLY_GUIDES } from '../../lib/education-content.ts';
import {
  calculatePregnancySummary,
  derivePregnancyDates,
  formatReadableDate,
  todayISODate,
  toISODate,
} from '../../lib/health-calculations.ts';
import type { BootstrapPayload } from '../../lib/types.ts';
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
  BotanicalSizeMedallion,
  PregnancyMilestoneTimeline,
  PregnancyProgressGauge,
} from '../visuals/PregnancyVisuals.tsx';
import { WellnessImage } from '../visuals/WellnessImage.tsx';

interface PregnancyModuleProps {
  data: BootstrapPayload;
  onSavePregnancy: (
    payload: {
      datingMethod: 'lmp' | 'edd' | 'conception';
      lmpDate?: string;
      estimatedDueDate?: string;
      conceptionDate?: string;
      babyNickname?: string;
      notes?: string;
    },
    id?: number,
  ) => Promise<void>;
  onAddMilestone: (payload: {
    pregnancyId: number;
    title: string;
    milestoneDate: string;
    weekNumber?: number | null;
    notes?: string;
  }) => Promise<void>;
  onToggleMilestone: (id: number, completed: boolean) => Promise<void>;
  onDeleteMilestone: (id: number) => Promise<void>;
  onSaveKickSession: (payload: {
    pregnancyId: number;
    sessionDate: string;
    startTime: string;
    durationMinutes: number;
    kickCount: number;
    notes?: string;
  }) => Promise<void>;
  onDeleteKickSession: (id: number) => Promise<void>;
}

export const PregnancyModule: React.FC<PregnancyModuleProps> = ({
  data,
  onSavePregnancy,
  onAddMilestone,
  onToggleMilestone,
  onDeleteMilestone,
  onSaveKickSession,
  onDeleteKickSession,
}) => {
  const activePregnancy = useMemo(
    () => data.pregnancies.find((p) => p.status === 'active') ?? null,
    [data.pregnancies],
  );

  const summary = useMemo(
    () =>
      activePregnancy
        ? calculatePregnancySummary(activePregnancy.estimatedDueDate, activePregnancy.lmpDate)
        : null,
    [activePregnancy],
  );

  const [selectedGuideWeek, setSelectedGuideWeek] = useState<number>(summary?.weeks ?? 12);
  useEffect(() => {
    if (summary) setSelectedGuideWeek(Math.max(4, Math.min(40, summary.weeks)));
  }, [summary?.weeks]);

  const weeklyGuide = useMemo(() => getWeeklyGuide(selectedGuideWeek), [selectedGuideWeek]);

  // Setup pregnancy dialog
  const [setupOpen, setSetupOpen] = useState(false);
  const [datingMethod, setDatingMethod] = useState<'lmp' | 'edd' | 'conception'>('lmp');
  const [dateInput, setDateInput] = useState(toISODate(subDays(new Date(), 84)));
  const [babyNickname, setBabyNickname] = useState('');
  const [pregNotes, setPregNotes] = useState('');
  const [savingPreg, setSavingPreg] = useState(false);

  // Milestone dialog
  const [milestoneOpen, setMilestoneOpen] = useState(false);
  const [msTitle, setMsTitle] = useState('');
  const [msDate, setMsDate] = useState(todayISODate());
  const [msNotes, setMsNotes] = useState('');
  const [savingMilestone, setSavingMilestone] = useState(false);
  const [busyMilestoneId, setBusyMilestoneId] = useState<number | null>(null);

  // Kick counter timer
  const [running, setRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [kickCount, setKickCount] = useState(0);
  const [kickStartedAt, setKickStartedAt] = useState<string | null>(null);
  const [savingKick, setSavingKick] = useState(false);
  const [deletingKickId, setDeletingKickId] = useState<number | null>(null);

  const dueDatePreview = useMemo(() => {
    if (!dateInput) return null;
    try {
      const derived = derivePregnancyDates({
        datingMethod,
        lmpDate: datingMethod === 'lmp' ? dateInput : undefined,
        estimatedDueDate: datingMethod === 'edd' ? dateInput : undefined,
        conceptionDate: datingMethod === 'conception' ? dateInput : undefined,
      });
      return calculatePregnancySummary(derived.estimatedDueDate, derived.lmpDate);
    } catch {
      return null;
    }
  }, [datingMethod, dateInput]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleSaveKick = async () => {
    if (!activePregnancy || savingKick) return;
    const durationMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    setSavingKick(true);
    try {
      await onSaveKickSession({
        pregnancyId: activePregnancy.id,
        sessionDate: todayISODate(),
        startTime: kickStartedAt ?? format(new Date(), 'HH:mm'),
        durationMinutes,
        kickCount,
      });
      toast.success('Movement session saved.');
      setRunning(false);
      setElapsedSeconds(0);
      setKickCount(0);
      setKickStartedAt(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save session.');
    } finally {
      setSavingKick(false);
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateInput) {
      toast.error('Please select a date.');
      return;
    }
    setSavingPreg(true);
    try {
      await onSavePregnancy(
        {
          datingMethod,
          lmpDate: datingMethod === 'lmp' ? dateInput : undefined,
          estimatedDueDate: datingMethod === 'edd' ? dateInput : undefined,
          conceptionDate: datingMethod === 'conception' ? dateInput : undefined,
          babyNickname: babyNickname.trim() || undefined,
          notes: pregNotes.trim() || undefined,
        },
        activePregnancy?.id,
      );
      toast.success(activePregnancy ? 'Pregnancy dating updated.' : 'Pregnancy profile saved.');
      setSetupOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save pregnancy profile.');
    } finally {
      setSavingPreg(false);
    }
  };

  const milestones = useMemo(
    () =>
      activePregnancy
        ? data.pregnancyMilestones.filter((m) => m.pregnancyId === activePregnancy.id)
        : [],
    [data.pregnancyMilestones, activePregnancy],
  );

  const kicks = useMemo(
    () =>
      activePregnancy
        ? data.kickCountSessions.filter((k) => k.pregnancyId === activePregnancy.id)
        : [],
    [data.kickCountSessions, activePregnancy],
  );

  if (!activePregnancy || !summary) {
    return (
      <div className="space-y-7">
        <div className="rounded-[2rem] bg-lavender-hero border border-[#DCD0F0] p-7 sm:p-10 shadow-wellness">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-4">
              <p className="text-xs font-semibold text-[#5E4686]">Pregnancy companion</p>
              <h1 className="font-display text-4xl font-medium text-[#35252B] tracking-tight">
                Nurture every blooming week.
              </h1>
              <p className="text-sm sm:text-base text-[#5E4F73] leading-relaxed max-w-lg">
                Enter your last menstrual period, clinician due date, or estimated conception date
                to unlock week-by-week fetal guides, milestones, and movement tracking. All cycle
                records stay safely saved.
              </p>
              <div className="pt-1">
                <Button variant="lavender" onClick={() => setSetupOpen(true)}>
                  <Plus className="w-4 h-4" />
                  <span>Start pregnancy tracker</span>
                </Button>
              </div>
            </div>
            <div className="md:col-span-5 flex justify-center md:justify-end">
              <div className="w-full max-w-[280px] aspect-[4/3] overflow-hidden rounded-[1.75rem] border border-white bg-[#FFF9F6] shadow-md">
                <WellnessImage
                  src="/src/assets/images/illust_pregnancy_bloom_1798477710133.jpg"
                  alt="Editorial illustration of an expectant mother framed by lavender and blush petals"
                  fallbackTone="lavender"
                />
              </div>
            </div>
          </div>
        </div>

        <Dialog
          open={setupOpen}
          onClose={() => setSetupOpen(false)}
          title="Set up pregnancy dating"
          description="Due date calculations use standard 280-day gestational dating."
        >
          <form onSubmit={(e) => void handleSetupSubmit(e)} className="space-y-4">
            <div>
              <FieldLabel htmlFor="preg-method">Dating method</FieldLabel>
              <Select
                id="preg-method"
                value={datingMethod}
                onChange={(e) => setDatingMethod(e.target.value as 'lmp' | 'edd' | 'conception')}
              >
                <option value="lmp">First day of last menstrual period (LMP)</option>
                <option value="edd">Estimated due date (ultrasound / clinician)</option>
                <option value="conception">Estimated conception date</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="preg-date">
                {datingMethod === 'lmp'
                  ? 'LMP start date'
                  : datingMethod === 'edd'
                    ? 'Estimated due date'
                    : 'Conception date'}
              </FieldLabel>
              <Input
                id="preg-date"
                type="date"
                required
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
              />
            </div>
            {dueDatePreview && (
              <div className="rounded-2xl border border-[#E5DAF3] bg-[#F6F2FD] px-4 py-3 text-xs text-[#453957] tabular-nums">
                Estimated due date:{' '}
                <strong className="font-semibold">
                  {formatReadableDate(dueDatePreview.estimatedDueDate, 'MMM d, yyyy')}
                </strong>{' '}
                · Week {dueDatePreview.weeks}, day {dueDatePreview.days} ({dueDatePreview.trimesterLabel})
              </div>
            )}
            <div>
              <FieldLabel htmlFor="preg-nick" hint="optional">
                Baby nickname
              </FieldLabel>
              <Input
                id="preg-nick"
                value={babyNickname}
                onChange={(e) => setBabyNickname(e.target.value)}
                placeholder="e.g., Little Rosebud"
              />
            </div>
            <div>
              <FieldLabel htmlFor="preg-notes" hint="optional">
                Notes
              </FieldLabel>
              <Textarea
                id="preg-notes"
                value={pregNotes}
                onChange={(e) => setPregNotes(e.target.value)}
                placeholder="Clinician notes, ultrasound date, or personal details..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setSetupOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="lavender" disabled={savingPreg}>
                {savingPreg ? 'Saving...' : 'Save pregnancy'}
              </Button>
            </div>
          </form>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Signature Lavender & Blush Pregnancy Hero */}
      <section className="relative overflow-hidden rounded-[2rem] bg-lavender-hero border border-[#DCD0F0] shadow-wellness p-6 sm:p-8 lg:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-12 h-56 w-56 rounded-full bg-[#FCE4EB]/55 blur-2xl"
        />
        <div className="relative grid grid-cols-1 md:grid-cols-12 gap-7 items-center">
          <div className="md:col-span-7 space-y-4">
            <p className="text-xs font-semibold tracking-wide text-[#5E4686]">
              {summary.trimesterLabel}
              {activePregnancy.babyNickname ? ` · ${activePregnancy.babyNickname}` : ''}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#35252B] tracking-tight tabular-nums leading-[1.06]">
              Week {summary.weeks}, day {summary.days}
            </h1>
            <p className="text-sm sm:text-base text-[#5E4F73]">
              Estimated due date{' '}
              <strong className="font-semibold text-[#35252B]">
                {formatReadableDate(summary.estimatedDueDate, 'MMMM d, yyyy')}
              </strong>{' '}
              ·{' '}
              {summary.isPastDue
                ? `${Math.abs(summary.daysRemaining)} days past estimate`
                : `${summary.daysRemaining} days to go`}
            </p>

            {/* Elegant Trimester Bar */}
            <div className="pt-1 max-w-md space-y-1.5">
              <div className="flex justify-between text-[11px] font-medium text-[#6D5B8A] tabular-nums">
                <span>{summary.progressPercent}% of 40 weeks</span>
                <span>Size ~ {weeklyGuide.sizeComparison}</span>
              </div>
              <div className="h-3 w-full rounded-full bg-white/85 overflow-hidden border border-[#DCD0F0]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#A48AD0] via-[#7A5FA6] to-[#D94B70] transition-all duration-500"
                  style={{ width: `${summary.progressPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-[#7D6C94]">
                <span>1st trim · Wk 1–13</span>
                <span>2nd trim · Wk 14–27</span>
                <span>3rd trim · Wk 28–40</span>
              </div>
            </div>

            <div className="pt-2">
              <Button
                variant="outline"
                size="sm"
                className="bg-white/90"
                onClick={() => {
                  setDatingMethod(activePregnancy.datingMethod);
                  setDateInput(
                    activePregnancy.datingMethod === 'edd'
                      ? activePregnancy.estimatedDueDate
                      : activePregnancy.datingMethod === 'conception'
                        ? activePregnancy.conceptionDate ?? activePregnancy.lmpDate ?? todayISODate()
                        : activePregnancy.lmpDate ?? todayISODate(),
                  );
                  setBabyNickname(activePregnancy.babyNickname ?? '');
                  setPregNotes(activePregnancy.notes ?? '');
                  setSetupOpen(true);
                }}
              >
                Update dating
              </Button>
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col sm:flex-row md:flex-col lg:flex-row items-center justify-center md:justify-end gap-4">
            <div className="rounded-[1.75rem] bg-white/85 border border-white shadow-md px-3 py-2 flex items-center justify-center">
              <PregnancyProgressGauge
                weeks={summary.weeks}
                days={summary.days}
                progressPercent={summary.progressPercent}
                compact
              />
            </div>
            <div className="w-40 h-32 sm:w-44 sm:h-36 overflow-hidden rounded-[1.5rem] border border-white bg-[#FFF9F6] shadow-md shrink-0">
              <WellnessImage
                src="/src/assets/images/illust_pregnancy_bloom_1798477710133.jpg"
                alt="Editorial illustration of an expectant mother cradling her bump surrounded by lavender sprigs"
                fallbackTone="lavender"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F2E9F7]">
            <div>
              <h2 className="font-display text-2xl font-medium text-[#35252B]">
                Week-by-week bloom guide
              </h2>
              <p className="text-xs text-[#88747D] mt-0.5">
                Approximate size comparison:{' '}
                <strong className="font-semibold text-[#5E4686]">{weeklyGuide.sizeComparison}</strong>
              </p>
            </div>
            <Select
              aria-label="Select pregnancy week"
              value={weeklyGuide.week}
              onChange={(e) => setSelectedGuideWeek(Number(e.target.value))}
              className="sm:w-36"
            >
              {PREGNANCY_WEEKLY_GUIDES.map((g) => (
                <option key={g.week} value={g.week}>
                  Week {g.week}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-4">
              <BotanicalSizeMedallion
                week={weeklyGuide.week}
                sizeComparison={weeklyGuide.sizeComparison}
                trimester={weeklyGuide.trimester}
              />
            </div>
            <div className="sm:col-span-8 space-y-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium text-[#7D6C94] mb-1.5 tabular-nums">
                  <span>Browse weeks</span>
                  <span>Week {weeklyGuide.week} · Trimester {weeklyGuide.trimester}</span>
                </div>
                <input
                  type="range"
                  aria-label="Browse pregnancy week"
                  min={4}
                  max={40}
                  step={2}
                  value={weeklyGuide.week}
                  onChange={(e) => setSelectedGuideWeek(Number(e.target.value))}
                  className="w-full accent-[#7A5FA6] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[#9A89B0] tabular-nums">
                  <span>Wk 4</span>
                  <span>Wk 12</span>
                  <span>Wk 20</span>
                  <span>Wk 28</span>
                  <span>Wk 40</span>
                </div>
              </div>
              <div className="rounded-2xl bg-[#F6F2FD] border border-[#E6DCF5] p-3.5 flex gap-3 items-start text-sm">
                <TintedIconBox tone="lavender" className="h-8 w-8 rounded-xl bg-white">
                  <Baby className="w-4 h-4" />
                </TintedIconBox>
                <div>
                  <p className="text-xs font-semibold text-[#5E4686] mb-0.5">Fetal development</p>
                  <p className="text-[#453957] leading-relaxed">{weeklyGuide.babyDevelopment}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm leading-relaxed">
            <div className="rounded-2xl bg-[#FFF1F4] border border-[#F4D5DF] p-4 flex gap-3.5 items-start">
              <TintedIconBox tone="rose" className="h-9 w-9 rounded-xl bg-white">
                <Heart className="w-4 h-4" />
              </TintedIconBox>
              <div>
                <p className="text-xs font-semibold text-[#B83257] mb-1">Common body changes</p>
                <p className="text-[#5C3F48]">{weeklyGuide.bodyChanges}</p>
              </div>
            </div>
            <div className="rounded-2xl bg-[#F2F8F2] border border-[#D4E4D4] p-4 flex gap-3.5 items-start">
              <TintedIconBox tone="sage" className="h-9 w-9 rounded-xl bg-white">
                <Flower2 className="w-4 h-4" />
              </TintedIconBox>
              <div>
                <p className="text-xs font-semibold text-[#396142] mb-1">Care focus</p>
                <p className="text-[#3C5040]">{weeklyGuide.careTips}</p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#F5E7EC] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl font-medium text-[#35252B]">
                  Trimester &amp; milestone timeline
                </h3>
                <p className="text-xs text-[#88747D]">
                  Follow key gestational checkpoints alongside your personal moments.
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setMilestoneOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add milestone</span>
              </Button>
            </div>
            <PregnancyMilestoneTimeline
              currentWeek={summary.weeks}
              personalMilestones={milestones}
              onToggleMilestone={(id, completed) => {
                setBusyMilestoneId(id);
                void onToggleMilestone(id, completed)
                  .catch((err) =>
                    toast.error(err instanceof Error ? err.message : 'Unable to update milestone.'),
                  )
                  .finally(() => setBusyMilestoneId(null));
              }}
            />
          </div>

          <div className="pt-2">
            {milestones.length === 0 ? (
              <p className="text-xs text-[#88747D]">
                Add upcoming scans, anatomy checkups, or treasured personal moments to keep in one place.
              </p>
            ) : (
              <div className="space-y-2.5">
                {milestones.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#F2DFE6] bg-[#FFF9F6] px-4 py-3"
                  >
                    <button
                      type="button"
                      disabled={busyMilestoneId === m.id}
                      onClick={() => {
                        setBusyMilestoneId(m.id);
                        void onToggleMilestone(m.id, !m.completed)
                          .catch((err) =>
                            toast.error(err instanceof Error ? err.message : 'Unable to update milestone.'),
                          )
                          .finally(() => setBusyMilestoneId(null));
                      }}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer disabled:opacity-60"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                          m.completed
                            ? 'border-[#396142] bg-[#4E7A58] text-white'
                            : 'border-[#DCC8D0] bg-white'
                        }`}
                      >
                        {m.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm font-medium ${m.completed ? 'line-through text-[#A38E97]' : 'text-[#35252B]'}`}>
                          {m.title}
                        </p>
                        <p className="text-xs text-[#88747D] tabular-nums">
                          {formatReadableDate(m.milestoneDate, 'MMM d, yyyy')}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={busyMilestoneId === m.id}
                      aria-label={`Delete ${m.title}`}
                      onClick={() => {
                        setBusyMilestoneId(m.id);
                        void onDeleteMilestone(m.id)
                          .then(() => toast.success('Milestone deleted.'))
                          .catch((err) =>
                            toast.error(err instanceof Error ? err.message : 'Unable to delete milestone.'),
                          )
                          .finally(() => setBusyMilestoneId(null));
                      }}
                      className="p-2 text-[#A8929B] hover:text-[#B83257] cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Kick Counter */}
        <Card className="lg:col-span-5 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-medium text-[#35252B]">
                Fetal movement counter
              </h2>
              <p className="text-xs text-[#88747D] mt-0.5 leading-relaxed">
                Optional personal log for noting kicks or rolls, typically used in the third trimester.
              </p>
            </div>
            <TintedIconBox tone="lavender" className="h-10 w-10 rounded-xl">
              <Sparkles className="w-4 h-4" />
            </TintedIconBox>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#F7F3FC] via-[#FFF9F6] to-[#FFF1F4] border border-[#E5DAF3] p-6 text-center">
            <p className="text-xs font-semibold text-[#6D5B8A] tabular-nums">
              Elapsed {formatTimer(elapsedSeconds)}
            </p>
            <p className="mt-2 font-display text-6xl font-medium text-[#35252B] tabular-nums">
              {kickCount}
            </p>
            <p className="text-xs text-[#88747D] mt-1">movements logged</p>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button
                variant="lavender"
                onClick={() => {
                  if (!running && elapsedSeconds === 0) {
                    setKickStartedAt(format(new Date(), 'HH:mm'));
                    setRunning(true);
                  }
                  setKickCount((k) => k + 1);
                }}
              >
                +1 Movement
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="bg-white"
                aria-label={running ? 'Pause timer' : 'Start timer'}
                onClick={() => {
                  if (!running && !kickStartedAt) setKickStartedAt(format(new Date(), 'HH:mm'));
                  setRunning((r) => !r);
                }}
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Reset counter"
                onClick={() => {
                  setRunning(false);
                  setElapsedSeconds(0);
                  setKickCount(0);
                  setKickStartedAt(null);
                }}
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>

            {kickCount > 0 && (
              <div className="mt-4">
                <Button variant="primary" size="sm" disabled={savingKick} onClick={() => void handleSaveKick()}>
                  {savingKick ? 'Saving...' : 'Save session'}
                </Button>
              </div>
            )}
          </div>

          {kicks.length === 0 ? (
            <EmptyState
              spotKind="kicks"
              title="No sessions recorded yet"
              description="Tap +1 Movement during quiet rest to begin a timed session."
            />
          ) : (
            <div className="space-y-2">
              {kicks.slice(0, 5).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-2xl border border-[#EFE6F7] bg-[#FAF8FE] px-4 py-2.5 text-sm"
                >
                  <div className="tabular-nums">
                    <span className="font-semibold text-[#35252B]">{s.kickCount} movements</span>
                    <span className="text-xs text-[#88747D] ml-2">
                      {formatReadableDate(s.sessionDate, 'MMM d')} · {s.startTime} · {s.durationMinutes} min
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={deletingKickId === s.id}
                    aria-label="Delete session"
                    onClick={() => {
                      setDeletingKickId(s.id);
                      void onDeleteKickSession(s.id)
                        .then(() => toast.success('Movement session deleted.'))
                        .catch((err) =>
                          toast.error(err instanceof Error ? err.message : 'Unable to delete session.'),
                        )
                        .finally(() => setDeletingKickId(null));
                    }}
                    className="p-1.5 text-[#A8929B] hover:text-[#B83257] cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <MedicalNote>
        Gestational age and due dates are estimates; early ultrasound dating from your clinician is
        typically more precise. Contact your maternity provider promptly if you notice reduced fetal
        movement, bleeding, fever, severe headache, vision changes, or sudden swelling.
      </MedicalNote>

      <Dialog
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        title="Update pregnancy dating"
        description="Saving a new dating method recalculates your gestational age and due date."
      >
        <form onSubmit={(e) => void handleSetupSubmit(e)} className="space-y-4">
          <div>
            <FieldLabel htmlFor="upd-method">Dating method</FieldLabel>
            <Select
              id="upd-method"
              value={datingMethod}
              onChange={(e) => setDatingMethod(e.target.value as 'lmp' | 'edd' | 'conception')}
            >
              <option value="lmp">First day of last menstrual period (LMP)</option>
              <option value="edd">Estimated due date (ultrasound / clinician)</option>
              <option value="conception">Estimated conception date</option>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="upd-date">Date</FieldLabel>
            <Input
              id="upd-date"
              type="date"
              required
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
            />
          </div>
          {dueDatePreview && (
            <div className="rounded-2xl border border-[#E5DAF3] bg-[#F6F2FD] px-4 py-3 text-xs text-[#453957] tabular-nums">
              Estimated due date:{' '}
              <strong className="font-semibold">
                {formatReadableDate(dueDatePreview.estimatedDueDate, 'MMM d, yyyy')}
              </strong>{' '}
              · Week {dueDatePreview.weeks}, day {dueDatePreview.days} ({dueDatePreview.trimesterLabel})
            </div>
          )}
          <div>
            <FieldLabel htmlFor="upd-nick" hint="optional">
              Baby nickname
            </FieldLabel>
            <Input
              id="upd-nick"
              value={babyNickname}
              onChange={(e) => setBabyNickname(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="upd-notes" hint="optional">
              Notes
            </FieldLabel>
            <Textarea
              id="upd-notes"
              value={pregNotes}
              onChange={(e) => setPregNotes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setSetupOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="lavender" disabled={savingPreg}>
              {savingPreg ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={milestoneOpen}
        onClose={() => setMilestoneOpen(false)}
        title="Add pregnancy milestone"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!msTitle.trim()) {
              toast.error('Please enter a milestone title.');
              return;
            }
            setSavingMilestone(true);
            void onAddMilestone({
              pregnancyId: activePregnancy.id,
              title: msTitle.trim(),
              milestoneDate: msDate,
              weekNumber: summary.weeks,
              notes: msNotes.trim() || undefined,
            })
              .then(() => {
                toast.success('Milestone added.');
                setMsTitle('');
                setMsNotes('');
                setMilestoneOpen(false);
              })
              .catch((err) =>
                toast.error(err instanceof Error ? err.message : 'Unable to add milestone.'),
              )
              .finally(() => setSavingMilestone(false));
          }}
          className="space-y-4"
        >
          <div>
            <FieldLabel htmlFor="ms-title">Title</FieldLabel>
            <Input
              id="ms-title"
              required
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              placeholder="e.g., 20-week anatomy scan"
            />
          </div>
          <div>
            <FieldLabel htmlFor="ms-date">Date</FieldLabel>
            <Input
              id="ms-date"
              type="date"
              required
              value={msDate}
              onChange={(e) => setMsDate(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="ms-notes" hint="optional">
              Notes
            </FieldLabel>
            <Textarea id="ms-notes" value={msNotes} onChange={(e) => setMsNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setMilestoneOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="lavender" disabled={savingMilestone}>
              {savingMilestone ? 'Saving...' : 'Save milestone'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
