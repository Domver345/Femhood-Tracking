import React, { useEffect, useMemo, useState } from 'react';
import { format, subDays } from 'date-fns';
import { Baby, Check, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getWeeklyGuide, PREGNANCY_WEEKLY_GUIDES } from '../../lib/education-content.ts';
import {
  calculatePregnancySummary,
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
} from '../ui/primitives.tsx';

interface PregnancyModuleProps {
  data: BootstrapPayload;
  onSavePregnancy: (payload: {
    datingMethod: 'lmp' | 'edd' | 'conception';
    lmpDate?: string;
    estimatedDueDate?: string;
    conceptionDate?: string;
    babyNickname?: string;
    notes?: string;
  }) => Promise<void>;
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

  // Kick counter timer
  const [running, setRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [kickCount, setKickCount] = useState(0);
  const [kickStartedAt, setKickStartedAt] = useState<string | null>(null);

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
    if (!activePregnancy) return;
    const durationMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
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
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPreg(true);
    try {
      await onSavePregnancy({
        datingMethod,
        lmpDate: datingMethod === 'lmp' ? dateInput : undefined,
        estimatedDueDate: datingMethod === 'edd' ? dateInput : undefined,
        conceptionDate: datingMethod === 'conception' ? dateInput : undefined,
        babyNickname: babyNickname.trim() || undefined,
        notes: pregNotes.trim() || undefined,
      });
      toast.success('Pregnancy profile saved.');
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
      <div className="space-y-6">
        <div>
          <p className="text-xs text-[#6D5B8A] mb-1">Pregnancy tracker</p>
          <h1 className="font-display text-3xl font-medium text-[#262321] tracking-tight">
            Pregnancy care workspace
          </h1>
          <p className="mt-1.5 text-sm text-[#68625C]">
            Start a pregnancy profile whenever you are ready. All cycle records stay safely preserved.
          </p>
        </div>

        <EmptyState
          icon={<Baby className="w-5 h-5" />}
          title="No active pregnancy profile"
          description="Enter your last menstrual period, clinician-provided due date, or estimated conception date to calculate gestational age and weekly guides."
          action={
            <Button variant="lavender" onClick={() => setSetupOpen(true)}>
              <Plus className="w-4 h-4" />
              <span>Start pregnancy tracker</span>
            </Button>
          }
        />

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
            <div>
              <FieldLabel htmlFor="preg-nick" hint="optional">
                Baby nickname
              </FieldLabel>
              <Input
                id="preg-nick"
                value={babyNickname}
                onChange={(e) => setBabyNickname(e.target.value)}
                placeholder="e.g., Little Bean"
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
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#6D5B8A] mb-1">
            {summary.trimesterLabel}
            {activePregnancy.babyNickname ? ` · ${activePregnancy.babyNickname}` : ''}
          </p>
          <h1 className="font-display text-3xl font-medium text-[#262321] tracking-tight tabular-nums">
            Week {summary.weeks}, day {summary.days}
          </h1>
          <p className="mt-1.5 text-sm text-[#68625C]">
            Estimated due date {formatReadableDate(summary.estimatedDueDate, 'MMMM d, yyyy')} ·{' '}
            {summary.isPastDue
              ? `${Math.abs(summary.daysRemaining)} days past estimate`
              : `${summary.daysRemaining} days remaining`}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            setDatingMethod(activePregnancy.datingMethod);
            setDateInput(
              activePregnancy.datingMethod === 'edd'
                ? activePregnancy.estimatedDueDate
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

      {/* Progress Bar */}
      <Card>
        <div className="flex items-center justify-between text-xs text-[#68625C] mb-2 tabular-nums">
          <span>LMP {formatReadableDate(summary.lmpDate, 'MMM d, yyyy')}</span>
          <span>{summary.progressPercent}% of 40 weeks</span>
          <span>EDD {formatReadableDate(summary.estimatedDueDate, 'MMM d, yyyy')}</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-[#F1EEF6] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#6D5B8A] transition-all duration-300"
            style={{ width: `${summary.progressPercent}%` }}
          />
        </div>
        <div className="mt-3 grid grid-cols-3 text-xs text-[#68625C]">
          <span>1st trimester · Wk 1–13</span>
          <span className="text-center">2nd trimester · Wk 14–27</span>
          <span className="text-right">3rd trimester · Wk 28–40</span>
        </div>
      </Card>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFEAE4]">
            <div>
              <h2 className="font-display text-xl font-medium text-[#262321]">
                Week-by-week guide
              </h2>
              <p className="text-xs text-[#68625C] mt-0.5">
                Approximate size comparison: {weeklyGuide.sizeComparison}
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

          <div className="space-y-4 text-sm text-[#49433E] leading-relaxed">
            <div>
              <p className="text-xs font-medium text-[#6D5B8A] mb-1">Fetal development</p>
              <p>{weeklyGuide.babyDevelopment}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#B86F4C] mb-1">Common body changes</p>
              <p>{weeklyGuide.bodyChanges}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#4E7261] mb-1">Care focus</p>
              <p>{weeklyGuide.careTips}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EFEAE4]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-lg font-medium text-[#262321]">Milestones</h3>
              <Button variant="secondary" size="sm" onClick={() => setMilestoneOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                <span>Add milestone</span>
              </Button>
            </div>
            {milestones.length === 0 ? (
              <p className="text-xs text-[#7E766E]">
                Add upcoming scans, anatomy checkups, or personal moments to keep in one place.
              </p>
            ) : (
              <div className="divide-y divide-[#EFEAE4]">
                {milestones.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => void onToggleMilestone(m.id, !m.completed)}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          m.completed
                            ? 'border-[#4E7261] bg-[#4E7261] text-white'
                            : 'border-[#CFC7BD] bg-white'
                        }`}
                      >
                        {m.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm ${m.completed ? 'line-through text-[#8C847C]' : 'text-[#262321]'}`}>
                          {m.title}
                        </p>
                        <p className="text-xs text-[#68625C] tabular-nums">
                          {formatReadableDate(m.milestoneDate, 'MMM d, yyyy')}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${m.title}`}
                      onClick={() => void onDeleteMilestone(m.id)}
                      className="p-2 text-[#8C847C] hover:text-[#B43D44] cursor-pointer"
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
          <div>
            <h2 className="font-display text-xl font-medium text-[#262321]">Fetal movement counter</h2>
            <p className="text-xs text-[#68625C] mt-0.5 leading-relaxed">
              Optional personal log for noting kicks or rolls, typically used in the third trimester.
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF8F5] border border-[#E8E1D9] p-5 text-center">
            <p className="text-xs text-[#68625C] tabular-nums">Elapsed {formatTimer(elapsedSeconds)}</p>
            <p className="mt-2 font-display text-5xl font-medium text-[#262321] tabular-nums">
              {kickCount}
            </p>
            <p className="text-xs text-[#68625C] mt-1">movements logged</p>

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
                variant="secondary"
                size="icon"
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
                <Button variant="dark" size="sm" onClick={() => void handleSaveKick()}>
                  Save session
                </Button>
              </div>
            )}
          </div>

          {kicks.length > 0 && (
            <div className="divide-y divide-[#EFEAE4]">
              {kicks.slice(0, 5).map((s) => (
                <div key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="tabular-nums">
                    <span className="font-medium text-[#262321]">{s.kickCount} movements</span>
                    <span className="text-xs text-[#68625C] ml-2">
                      {formatReadableDate(s.sessionDate, 'MMM d')} · {s.startTime} · {s.durationMinutes} min
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete session"
                    onClick={() => void onDeleteKickSession(s.id)}
                    className="p-1.5 text-[#8C847C] hover:text-[#B43D44] cursor-pointer"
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

      {/* Update Dating Dialog */}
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

      {/* Add Milestone Dialog */}
      <Dialog
        open={milestoneOpen}
        onClose={() => setMilestoneOpen(false)}
        title="Add pregnancy milestone"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!msTitle.trim()) return;
            void onAddMilestone({
              pregnancyId: activePregnancy.id,
              title: msTitle.trim(),
              milestoneDate: msDate,
              weekNumber: summary.weeks,
              notes: msNotes.trim() || undefined,
            }).then(() => {
              toast.success('Milestone added.');
              setMsTitle('');
              setMsNotes('');
              setMilestoneOpen(false);
            });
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
            <Button type="submit" variant="lavender">
              Save milestone
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
