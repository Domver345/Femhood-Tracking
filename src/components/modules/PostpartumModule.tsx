import React, { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format } from 'date-fns';
import { Baby, HeartHandshake, Moon, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { POSTPARTUM_SYMPTOMS } from '../../lib/education-content.ts';
import {
  calculatePostpartumSummary,
  formatReadableDate,
  todayISODate,
} from '../../lib/health-calculations.ts';
import type { BootstrapPayload, FeedingLog } from '../../lib/types.ts';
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
  PostpartumRecoveryTimeline,
  PostpartumWellnessRings,
} from '../visuals/PostpartumVisuals.tsx';
import { getSymptomIcon } from '../visuals/MenstrualVisuals.tsx';
import { WellnessImage } from '../visuals/WellnessImage.tsx';

interface PostpartumModuleProps {
  data: BootstrapPayload;
  onSaveProfile: (
    payload: {
      deliveryDate: string;
      deliveryType: 'vaginal' | 'cesarean' | 'assisted';
      babyName?: string;
      notes?: string;
    },
    id?: number,
  ) => Promise<void>;
  onAddFeeding: (payload: {
    postpartumId: number;
    logDate: string;
    feedingType: FeedingLog['feedingType'];
    durationMinutes?: number | null;
    amountMl?: number | null;
    notes?: string;
  }) => Promise<void>;
  onDeleteFeeding: (id: number) => Promise<void>;
  onSaveRecovery: (payload: {
    postpartumId: number;
    logDate: string;
    bleedingLevel: string | null;
    painLevel: number | null;
    moodRating: number | null;
    energyLevel: number | null;
    sleepHours: number | null;
    physicalSymptoms: string[];
    emotionalNotes: string | null;
    milestoneNote: string | null;
  }) => Promise<void>;
}

const FEEDING_LABELS: Record<FeedingLog['feedingType'], string> = {
  breast_left: 'Nursing · Left',
  breast_right: 'Nursing · Right',
  breast_both: 'Nursing · Both sides',
  bottle_expressed: 'Bottle · Expressed',
  bottle_formula: 'Bottle · Formula',
  solids: 'Solids',
};

export const PostpartumModule: React.FC<PostpartumModuleProps> = ({
  data,
  onSaveProfile,
  onAddFeeding,
  onDeleteFeeding,
  onSaveRecovery,
}) => {
  const activeProfile = useMemo(
    () => data.postpartumProfiles.find((p) => p.status === 'active') ?? null,
    [data.postpartumProfiles],
  );

  const summary = useMemo(
    () => (activeProfile ? calculatePostpartumSummary(activeProfile.deliveryDate) : null),
    [activeProfile],
  );

  // Setup profile dialog
  const [setupOpen, setSetupOpen] = useState(false);
  const [deliveryDate, setDeliveryDate] = useState(todayISODate());
  const [deliveryType, setDeliveryType] = useState<'vaginal' | 'cesarean' | 'assisted'>('vaginal');
  const [babyName, setBabyName] = useState('');
  const [profileNotes, setProfileNotes] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Feeding log state
  const [feedingType, setFeedingType] = useState<FeedingLog['feedingType']>('breast_both');
  const [durationMin, setDurationMin] = useState('15');
  const [amountMl, setAmountMl] = useState('');
  const [feedingNotes, setFeedingNotes] = useState('');
  const [savingFeed, setSavingFeed] = useState(false);
  const [deletingFeedId, setDeletingFeedId] = useState<number | null>(null);

  // Recovery log state
  const [recDate, setRecDate] = useState(todayISODate());
  const existingRec = useMemo(
    () =>
      activeProfile
        ? data.postpartumRecoveryLogs.find(
            (r) => r.postpartumId === activeProfile.id && r.logDate === recDate,
          )
        : undefined,
    [activeProfile, data.postpartumRecoveryLogs, recDate],
  );

  const [bleedingLevel, setBleedingLevel] = useState(existingRec?.bleedingLevel ?? '');
  const [painLevel, setPainLevel] = useState(existingRec?.painLevel?.toString() ?? '');
  const [moodRating, setMoodRating] = useState(existingRec?.moodRating?.toString() ?? '3');
  const [energyLevel, setEnergyLevel] = useState(existingRec?.energyLevel?.toString() ?? '3');
  const [sleepHours, setSleepHours] = useState(existingRec?.sleepHours?.toString() ?? '');
  const [physSymptoms, setPhysSymptoms] = useState<string[]>(existingRec?.physicalSymptoms ?? []);
  const [emotionalNotes, setEmotionalNotes] = useState(existingRec?.emotionalNotes ?? '');
  const [milestoneNote, setMilestoneNote] = useState(existingRec?.milestoneNote ?? '');
  const [savingRec, setSavingRec] = useState(false);

  const syncRecDate = (next: string) => {
    setRecDate(next);
  };

  useEffect(() => {
    const match = activeProfile
      ? data.postpartumRecoveryLogs.find((r) => r.postpartumId === activeProfile.id && r.logDate === recDate)
      : undefined;
    setBleedingLevel(match?.bleedingLevel ?? '');
    setPainLevel(match?.painLevel?.toString() ?? '');
    setMoodRating(match?.moodRating?.toString() ?? '3');
    setEnergyLevel(match?.energyLevel?.toString() ?? '3');
    setSleepHours(match?.sleepHours?.toString() ?? '');
    setPhysSymptoms(match?.physicalSymptoms ?? []);
    setEmotionalNotes(match?.emotionalNotes ?? '');
    setMilestoneNote(match?.milestoneNote ?? '');
  }, [activeProfile, data.postpartumRecoveryLogs, recDate]);

  const todayFeeds = useMemo(() => {
    if (!activeProfile) return [];
    const today = todayISODate();
    return data.feedingLogs.filter((f) => f.postpartumId === activeProfile.id && f.logDate === today);
  }, [activeProfile, data.feedingLogs]);

  const recentFeeds = useMemo(
    () =>
      activeProfile
        ? data.feedingLogs.filter((f) => f.postpartumId === activeProfile.id).slice(0, 8)
        : [],
    [activeProfile, data.feedingLogs],
  );

  const chartData = useMemo(() => {
    if (!activeProfile) return [];
    return [...data.postpartumRecoveryLogs]
      .filter((r) => r.postpartumId === activeProfile.id)
      .sort((a, b) => a.logDate.localeCompare(b.logDate))
      .slice(-10)
      .map((r) => ({
        label: formatReadableDate(r.logDate, 'MMM d'),
        sleep: r.sleepHours ?? null,
        mood: r.moodRating ?? null,
      }));
  }, [activeProfile, data.postpartumRecoveryLogs]);

  const wellnessAverages = useMemo(() => {
    if (!activeProfile) return { avgSleep: null, avgMood: null, avgComfort: null };
    const recent = [...data.postpartumRecoveryLogs]
      .filter((r) => r.postpartumId === activeProfile.id)
      .sort((a, b) => b.logDate.localeCompare(a.logDate))
      .slice(0, 7);
    const sleepVals = recent.map((r) => r.sleepHours).filter((v): v is number => v !== null && v !== undefined);
    const moodVals = recent.map((r) => r.moodRating).filter((v): v is number => v !== null && v !== undefined);
    const painVals = recent.map((r) => r.painLevel).filter((v): v is number => v !== null && v !== undefined);
    return {
      avgSleep: sleepVals.length ? sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length : null,
      avgMood: moodVals.length ? moodVals.reduce((a, b) => a + b, 0) / moodVals.length : null,
      avgComfort: painVals.length
        ? Math.max(0, Math.min(100, ((10 - painVals.reduce((a, b) => a + b, 0) / painVals.length) / 10) * 100))
        : null,
    };
  }, [activeProfile, data.postpartumRecoveryLogs]);

  if (!activeProfile || !summary) {
    return (
      <div className="space-y-7">
        <div className="rounded-[2rem] bg-sage-hero border border-[#CCE0CC] p-7 sm:p-10 shadow-wellness">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-4">
              <p className="text-xs font-semibold text-[#396142]">Postpartum companion</p>
              <h1 className="font-display text-4xl font-medium text-[#35252B] tracking-tight">
                Gentle care for the fourth trimester.
              </h1>
              <p className="text-sm sm:text-base text-[#465C4B] leading-relaxed max-w-lg">
                Track physical healing, emotional well-being, feeding sessions, sleep, and tiny
                milestones at your own peaceful pace.
              </p>
              <div className="pt-1">
                <Button variant="sage" onClick={() => setSetupOpen(true)}>
                  <Plus className="w-4 h-4" />
                  <span>Start postpartum tracker</span>
                </Button>
              </div>
            </div>
            <div className="md:col-span-5 flex justify-center md:justify-end">
              <div className="w-full max-w-[280px] aspect-[4/3] overflow-hidden rounded-[1.75rem] border border-white bg-[#FFF9F6] shadow-md">
                <WellnessImage
                  src="/src/assets/images/illust_postpartum_embrace_1798477711964.jpg"
                  alt="Editorial illustration of a mother holding her sleeping newborn framed by sage eucalyptus and blush blooms"
                  fallbackTone="sage"
                />
              </div>
            </div>
          </div>
        </div>

        <Dialog
          open={setupOpen}
          onClose={() => setSetupOpen(false)}
          title="Start postpartum recovery profile"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSavingProfile(true);
              void onSaveProfile({
                deliveryDate,
                deliveryType,
                babyName: babyName.trim() || undefined,
                notes: profileNotes.trim() || undefined,
              })
                .then(() => {
                  toast.success('Postpartum profile created.');
                  setSetupOpen(false);
                })
                .catch((err) =>
                  toast.error(err instanceof Error ? err.message : 'Unable to create profile.'),
                )
                .finally(() => setSavingProfile(false));
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="pp-date">Delivery date</FieldLabel>
                <Input
                  id="pp-date"
                  type="date"
                  max={todayISODate()}
                  required
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="pp-type">Birth type</FieldLabel>
                <Select
                  id="pp-type"
                  value={deliveryType}
                  onChange={(e) => setDeliveryType(e.target.value as 'vaginal' | 'cesarean' | 'assisted')}
                >
                  <option value="vaginal">Vaginal birth</option>
                  <option value="cesarean">Cesarean birth</option>
                  <option value="assisted">Assisted vaginal birth</option>
                </Select>
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="pp-baby" hint="optional">
                Baby&apos;s name
              </FieldLabel>
              <Input
                id="pp-baby"
                value={babyName}
                onChange={(e) => setBabyName(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="pp-notes" hint="optional">
                Notes
              </FieldLabel>
              <Textarea
                id="pp-notes"
                value={profileNotes}
                onChange={(e) => setProfileNotes(e.target.value)}
                placeholder="Birth reflections, recovery reminders, or support details..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setSetupOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="sage" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save profile'}
              </Button>
            </div>
          </form>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Signature Sage & Cream Postpartum Hero */}
      <section className="relative overflow-hidden rounded-[2rem] bg-sage-hero border border-[#CCE0CC] shadow-wellness p-6 sm:p-8 lg:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 right-1/3 h-48 w-48 rounded-full bg-[#FFF1F4]/60 blur-2xl"
        />
        <div className="relative grid grid-cols-1 md:grid-cols-12 gap-7 items-center">
          <div className="md:col-span-7 space-y-4">
            <p className="text-xs font-semibold tracking-wide text-[#396142]">
              {summary.stageLabel}
              {activeProfile.babyName ? ` · ${activeProfile.babyName}` : ''}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#35252B] tracking-tight tabular-nums leading-[1.06]">
              {summary.weeksPostpartum < 12
                ? `Week ${summary.weeksPostpartum}, day ${summary.daysPostpartum}`
                : `${summary.monthsPostpartum} months postpartum`}
            </h1>
            <p className="text-sm sm:text-base text-[#465C4B] max-w-xl leading-relaxed">
              {summary.recoveryNote}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button
                variant="outline"
                size="sm"
                className="bg-white/90"
                onClick={() => {
                  setDeliveryDate(activeProfile.deliveryDate);
                  setDeliveryType(activeProfile.deliveryType);
                  setBabyName(activeProfile.babyName ?? '');
                  setProfileNotes(activeProfile.notes ?? '');
                  setSetupOpen(true);
                }}
              >
                Update details
              </Button>
            </div>
          </div>
          <div className="md:col-span-5 flex justify-center md:justify-end">
            <div className="w-full max-w-[290px] aspect-[4/3] overflow-hidden rounded-[1.75rem] border border-white bg-[#FFF9F6] shadow-md">
              <WellnessImage
                src="/src/assets/images/illust_postpartum_embrace_1798477711964.jpg"
                alt="Editorial illustration of mother cradling newborn baby surrounded by sage eucalyptus"
                fallbackTone="sage"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Gentle Wellness Progress Rings */}
      <PostpartumWellnessRings
        avgSleep={wellnessAverages.avgSleep}
        avgMood={wellnessAverages.avgMood}
        avgComfort={wellnessAverages.avgComfort}
        todayFeedCount={todayFeeds.length}
      />

      {/* Fourth-Trimester Visual Recovery Timeline */}
      <Card className="space-y-4">
        <div>
          <p className="text-xs font-semibold text-[#396142]">Fourth-trimester journey</p>
          <h2 className="font-display text-2xl font-medium text-[#35252B] mt-0.5">
            Recovery timeline
          </h2>
          <p className="text-xs text-[#7D8A80] mt-0.5">
            Healing unfolds gently in chapters—every pace is valid.
          </p>
        </div>
        <PostpartumRecoveryTimeline daysPostpartum={summary.daysPostpartum} />
      </Card>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E7EFE7]">
            <div>
              <h2 className="font-display text-2xl font-medium text-[#35252B]">Recovery journal</h2>
              <p className="text-xs text-[#88747D] mt-0.5">
                Physical healing, rest, emotional wellness, and sweet milestones.
              </p>
            </div>
            <Input
              type="date"
              aria-label="Recovery date"
              max={todayISODate()}
              value={recDate}
              onChange={(e) => syncRecDate(e.target.value)}
              className="sm:w-44"
            />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSavingRec(true);
              void onSaveRecovery({
                postpartumId: activeProfile.id,
                logDate: recDate,
                bleedingLevel: bleedingLevel || null,
                painLevel: painLevel === '' ? null : Number(painLevel),
                moodRating: moodRating === '' ? null : Number(moodRating),
                energyLevel: energyLevel === '' ? null : Number(energyLevel),
                sleepHours: sleepHours === '' ? null : Number(sleepHours),
                physicalSymptoms: physSymptoms,
                emotionalNotes: emotionalNotes.trim() || null,
                milestoneNote: milestoneNote.trim() || null,
              })
                .then(() => toast.success('Recovery entry saved.'))
                .catch((err) =>
                  toast.error(err instanceof Error ? err.message : 'Unable to save recovery entry.'),
                )
                .finally(() => setSavingRec(false));
            }}
            className="mt-5 space-y-5"
          >
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <FieldLabel htmlFor="rec-bleed">Bleeding</FieldLabel>
                <Select
                  id="rec-bleed"
                  value={bleedingLevel}
                  onChange={(e) => setBleedingLevel(e.target.value)}
                >
                  <option value="">Not logged</option>
                  <option value="none">None</option>
                  <option value="spotting">Spotting</option>
                  <option value="light">Light / pink</option>
                  <option value="moderate">Moderate</option>
                  <option value="heavy">Heavy</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="rec-pain" hint="0–10">
                  Pain
                </FieldLabel>
                <Input
                  id="rec-pain"
                  type="number"
                  min={0}
                  max={10}
                  value={painLevel}
                  onChange={(e) => setPainLevel(e.target.value)}
                  placeholder="—"
                />
              </div>
              <div>
                <FieldLabel htmlFor="rec-mood" hint="1–5">
                  Mood
                </FieldLabel>
                <Select
                  id="rec-mood"
                  value={moodRating}
                  onChange={(e) => setMoodRating(e.target.value)}
                >
                  <option value="1">1 · Struggling</option>
                  <option value="2">2 · Low</option>
                  <option value="3">3 · Steady</option>
                  <option value="4">4 · Good</option>
                  <option value="5">5 · Thriving</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="rec-energy" hint="1–5">
                  Energy
                </FieldLabel>
                <Select
                  id="rec-energy"
                  value={energyLevel}
                  onChange={(e) => setEnergyLevel(e.target.value)}
                >
                  <option value="1">1 · Very low</option>
                  <option value="2">2 · Low</option>
                  <option value="3">3 · Steady</option>
                  <option value="4">4 · Good</option>
                  <option value="5">5 · Rested</option>
                </Select>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <FieldLabel htmlFor="rec-sleep" hint="hrs">
                  Sleep
                </FieldLabel>
                <Input
                  id="rec-sleep"
                  type="number"
                  step="0.5"
                  min={0}
                  max={24}
                  value={sleepHours}
                  onChange={(e) => setSleepHours(e.target.value)}
                  placeholder="5.5"
                />
              </div>
            </div>

            <div>
              <FieldLabel>Physical recovery notes</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {POSTPARTUM_SYMPTOMS.map((sym) => {
                  const active = physSymptoms.includes(sym);
                  return (
                    <button
                      key={sym}
                      type="button"
                      onClick={() =>
                        setPhysSymptoms((prev) =>
                          prev.includes(sym) ? prev.filter((x) => x !== sym) : [...prev, sym],
                        )
                      }
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-2xl text-xs font-medium border transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#4E7A58] bg-[#DDEBDD] text-[#2B4E33] shadow-xs'
                          : 'border-[#E6EFE6] bg-[#F8FBF8] text-[#56665A] hover:bg-[#DDEBDD]/60'
                      }`}
                    >
                      <span className={active ? 'text-[#2B4E33]' : 'text-[#4E7A58]'}>
                        {getSymptomIcon(sym)}
                      </span>
                      <span>{sym}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="rec-emo" hint="private reflection">
                Emotional wellness check-in
              </FieldLabel>
              <Textarea
                id="rec-emo"
                value={emotionalNotes}
                onChange={(e) => setEmotionalNotes(e.target.value)}
                placeholder="How are you really feeling today? What support would bring you ease?"
              />
            </div>

            <div>
              <FieldLabel htmlFor="rec-ms" hint="optional">
                Milestone or moment
              </FieldLabel>
              <Input
                id="rec-ms"
                value={milestoneNote}
                onChange={(e) => setMilestoneNote(e.target.value)}
                placeholder="e.g., First slow walk outside, baby's first smile..."
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="sage" disabled={savingRec}>
                {savingRec ? 'Saving...' : 'Save recovery log'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Feeding Log & Chart */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TintedIconBox tone="rose" className="h-10 w-10 rounded-xl">
                  <Baby className="w-4 h-4" />
                </TintedIconBox>
                <div>
                  <h2 className="font-display text-xl font-medium text-[#35252B]">Feeding log</h2>
                  <p className="text-xs font-medium text-[#D94B70] tabular-nums">
                    {todayFeeds.length} {todayFeeds.length === 1 ? 'session' : 'sessions'} today
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSavingFeed(true);
                void onAddFeeding({
                  postpartumId: activeProfile.id,
                  logDate: todayISODate(),
                  feedingType,
                  durationMinutes: durationMin === '' ? null : Number(durationMin),
                  amountMl: amountMl === '' ? null : Number(amountMl),
                  notes: feedingNotes.trim() || undefined,
                })
                  .then(() => {
                    toast.success('Feeding logged.');
                    setFeedingNotes('');
                  })
                  .catch((err) =>
                    toast.error(err instanceof Error ? err.message : 'Unable to log feeding.'),
                  )
                  .finally(() => setSavingFeed(false));
              }}
              className="space-y-3"
            >
              <div>
                <FieldLabel htmlFor="feed-type">Type</FieldLabel>
                <Select
                  id="feed-type"
                  value={feedingType}
                  onChange={(e) => setFeedingType(e.target.value as FeedingLog['feedingType'])}
                >
                  {Object.entries(FEEDING_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel htmlFor="feed-dur" hint="min">
                    Duration
                  </FieldLabel>
                  <Input
                    id="feed-dur"
                    type="number"
                    min={0}
                    max={180}
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    placeholder="15"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="feed-ml" hint="ml">
                    Volume
                  </FieldLabel>
                  <Input
                    id="feed-ml"
                    type="number"
                    min={0}
                    max={1000}
                    value={amountMl}
                    onChange={(e) => setAmountMl(e.target.value)}
                    placeholder="60"
                  />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="feed-notes" hint="optional">
                  Notes
                </FieldLabel>
                <Input
                  id="feed-notes"
                  value={feedingNotes}
                  onChange={(e) => setFeedingNotes(e.target.value)}
                  placeholder="Latch, side, or comfort notes..."
                />
              </div>
              <Button type="submit" variant="primary" className="w-full" disabled={savingFeed}>
                <Plus className="w-4 h-4" />
                <span>{savingFeed ? 'Logging...' : 'Log feeding session'}</span>
              </Button>
            </form>

            {recentFeeds.length === 0 ? (
              <p className="text-xs text-[#88747D] text-center py-2">
                No feeding sessions recorded yet.
              </p>
            ) : (
              <div className="space-y-2 pt-2">
                {recentFeeds.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-2xl border border-[#F3DFE6] bg-[#FFF9F6] px-4 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#35252B]">{FEEDING_LABELS[f.feedingType]}</p>
                      <p className="text-xs text-[#88747D] tabular-nums">
                        {format(new Date(f.loggedAt), 'MMM d, h:mm a')}
                        {f.durationMinutes ? ` · ${f.durationMinutes} min` : ''}
                        {f.amountMl ? ` · ${f.amountMl} ml` : ''}
                      </p>
                      {f.notes && <p className="text-xs text-[#6E5C64] mt-0.5 truncate">{f.notes}</p>}
                    </div>
                    <button
                      type="button"
                      disabled={deletingFeedId === f.id}
                      aria-label="Delete feeding"
                      onClick={() => {
                        setDeletingFeedId(f.id);
                        void onDeleteFeeding(f.id)
                          .then(() => toast.success('Feeding log deleted.'))
                          .catch((err) =>
                            toast.error(err instanceof Error ? err.message : 'Unable to delete feeding log.'),
                          )
                          .finally(() => setDeletingFeedId(null));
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

          <Card>
            <div className="flex items-center gap-3 mb-3">
              <TintedIconBox tone="sage" className="h-9 w-9 rounded-xl">
                <Moon className="w-4 h-4" />
              </TintedIconBox>
              <div>
                <h3 className="font-display text-xl font-medium text-[#35252B]">
                  Mood &amp; sleep trends
                </h3>
                <p className="text-xs text-[#88747D]">Recent nights and mood ratings (1–5).</p>
              </div>
            </div>
            {chartData.length >= 2 ? (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7EFE7" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#88747D' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#88747D' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E3EDE3',
                        borderRadius: '16px',
                        boxShadow: '0 10px 24px -10px rgba(57, 97, 66, 0.18)',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="sleep"
                      name="Sleep (hrs)"
                      stroke="#4E7A58"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#4E7A58' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="mood"
                      name="Mood (1–5)"
                      stroke="#7A5FA6"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#7A5FA6' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                spotKind="trend"
                title="Building your rest & mood chart"
                description="Save two or more recovery check-ins to visualize sleep and emotional trends."
              />
            )}
          </Card>
        </div>
      </div>

      <MedicalNote>
        Seek urgent medical care for heavy bleeding (soaking a pad an hour), fever above 38°C / 100.4°F,
        worsening incision pain, calf swelling, chest pain, or shortness of breath. If low mood or anxiety
        lasts longer than two weeks or feels overwhelming, please reach out to your clinician or a local support line.
      </MedicalNote>

      <Dialog open={setupOpen} onClose={() => setSetupOpen(false)} title="Update postpartum profile">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSavingProfile(true);
            void onSaveProfile(
              {
                deliveryDate,
                deliveryType,
                babyName: babyName.trim() || undefined,
                notes: profileNotes.trim() || undefined,
              },
              activeProfile.id,
            )
              .then(() => {
                toast.success('Postpartum details updated.');
                setSetupOpen(false);
              })
              .catch((err) =>
                toast.error(err instanceof Error ? err.message : 'Unable to update details.'),
              )
              .finally(() => setSavingProfile(false));
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="pp-upd-date">Delivery date</FieldLabel>
              <Input
                id="pp-upd-date"
                type="date"
                max={todayISODate()}
                required
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="pp-upd-type">Birth type</FieldLabel>
              <Select
                id="pp-upd-type"
                value={deliveryType}
                onChange={(e) => setDeliveryType(e.target.value as 'vaginal' | 'cesarean' | 'assisted')}
              >
                <option value="vaginal">Vaginal birth</option>
                <option value="cesarean">Cesarean birth</option>
                <option value="assisted">Assisted vaginal birth</option>
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="pp-upd-baby">Baby&apos;s name</FieldLabel>
            <Input id="pp-upd-baby" value={babyName} onChange={(e) => setBabyName(e.target.value)} />
          </div>
          <div>
            <FieldLabel htmlFor="pp-upd-notes">Notes</FieldLabel>
            <Textarea id="pp-upd-notes" value={profileNotes} onChange={(e) => setProfileNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setSetupOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="sage" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
