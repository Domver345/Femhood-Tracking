import React, { useMemo, useState } from 'react';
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
import { HeartHandshake, Plus, Trash2 } from 'lucide-react';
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
} from '../ui/primitives.tsx';

interface PostpartumModuleProps {
  data: BootstrapPayload;
  onSaveProfile: (payload: {
    deliveryDate: string;
    deliveryType: 'vaginal' | 'cesarean' | 'assisted';
    babyName?: string;
    notes?: string;
  }) => Promise<void>;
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

  // Feeding log state
  const [feedingType, setFeedingType] = useState<FeedingLog['feedingType']>('breast_both');
  const [durationMin, setDurationMin] = useState('15');
  const [amountMl, setAmountMl] = useState('');
  const [feedingNotes, setFeedingNotes] = useState('');
  const [savingFeed, setSavingFeed] = useState(false);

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
    const match = activeProfile
      ? data.postpartumRecoveryLogs.find((r) => r.postpartumId === activeProfile.id && r.logDate === next)
      : undefined;
    setBleedingLevel(match?.bleedingLevel ?? '');
    setPainLevel(match?.painLevel?.toString() ?? '');
    setMoodRating(match?.moodRating?.toString() ?? '3');
    setEnergyLevel(match?.energyLevel?.toString() ?? '3');
    setSleepHours(match?.sleepHours?.toString() ?? '');
    setPhysSymptoms(match?.physicalSymptoms ?? []);
    setEmotionalNotes(match?.emotionalNotes ?? '');
    setMilestoneNote(match?.milestoneNote ?? '');
  };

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

  if (!activeProfile || !summary) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs text-[#4E7261] mb-1">Postpartum tracker</p>
          <h1 className="font-display text-3xl font-medium text-[#262321] tracking-tight">
            Fourth-trimester recovery
          </h1>
          <p className="mt-1.5 text-sm text-[#68625C]">
            Track physical healing, emotional well-being, feeding sessions, and milestones at your own pace.
          </p>
        </div>

        <EmptyState
          icon={<HeartHandshake className="w-5 h-5" />}
          title="No postpartum profile started yet"
          description="Set your delivery date whenever you are ready to transition into postpartum recovery tracking."
          action={
            <Button variant="sage" onClick={() => setSetupOpen(true)}>
              <Plus className="w-4 h-4" />
              <span>Start postpartum tracker</span>
            </Button>
          }
        />

        <Dialog
          open={setupOpen}
          onClose={() => setSetupOpen(false)}
          title="Start postpartum recovery profile"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void onSaveProfile({
                deliveryDate,
                deliveryType,
                babyName: babyName.trim() || undefined,
                notes: profileNotes.trim() || undefined,
              }).then(() => {
                toast.success('Postpartum profile created.');
                setSetupOpen(false);
              });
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
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setSetupOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="sage">
                Save profile
              </Button>
            </div>
          </form>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#4E7261] mb-1">
            {summary.stageLabel}
            {activeProfile.babyName ? ` · ${activeProfile.babyName}` : ''}
          </p>
          <h1 className="font-display text-3xl font-medium text-[#262321] tracking-tight tabular-nums">
            {summary.weeksPostpartum < 12
              ? `Week ${summary.weeksPostpartum}, day ${summary.daysPostpartum}`
              : `${summary.monthsPostpartum} months postpartum`}
          </h1>
          <p className="mt-1.5 text-sm text-[#68625C] max-w-2xl">{summary.recoveryNote}</p>
        </div>
        <Button
          variant="outline"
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

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFEAE4]">
            <div>
              <h2 className="font-display text-xl font-medium text-[#262321]">Recovery journal</h2>
              <p className="text-xs text-[#68625C] mt-0.5">Physical healing, rest, mood, and milestones.</p>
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
                .finally(() => setSavingRec(false));
            }}
            className="mt-5 space-y-5"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
                      className={`min-h-[36px] px-3 rounded-xl text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#4E7261] bg-[#EBF2EE] text-[#2F4D3F]'
                          : 'border-[#E8E1D9] bg-[#FAF8F5] text-[#5A544E] hover:bg-[#F3EFEA]'
                      }`}
                    >
                      {sym}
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
                placeholder="How are you really feeling today? What support would help most?"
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
                placeholder="e.g., First walk around the block, baby's first smile..."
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
              <h2 className="font-display text-xl font-medium text-[#262321]">Feeding log</h2>
              <span className="text-xs text-[#4E7261] tabular-nums">{todayFeeds.length} today</span>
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
                    max={500}
                    value={amountMl}
                    onChange={(e) => setAmountMl(e.target.value)}
                    placeholder="60"
                  />
                </div>
              </div>
              <Button type="submit" variant="primary" className="w-full" disabled={savingFeed}>
                <Plus className="w-4 h-4" />
                <span>{savingFeed ? 'Logging...' : 'Log feeding session'}</span>
              </Button>
            </form>

            {recentFeeds.length > 0 && (
              <div className="divide-y divide-[#EFEAE4] pt-2">
                {recentFeeds.map((f) => (
                  <div key={f.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-[#262321]">{FEEDING_LABELS[f.feedingType]}</p>
                      <p className="text-xs text-[#68625C] tabular-nums">
                        {format(new Date(f.loggedAt), 'MMM d, h:mm a')}
                        {f.durationMinutes ? ` · ${f.durationMinutes} min` : ''}
                        {f.amountMl ? ` · ${f.amountMl} ml` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete feeding"
                      onClick={() => void onDeleteFeeding(f.id)}
                      className="p-1.5 text-[#8C847C] hover:text-[#B43D44] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {chartData.length >= 2 && (
            <Card>
              <h3 className="font-display text-lg font-medium text-[#262321]">Mood &amp; sleep trends</h3>
              <p className="text-xs text-[#68625C] mt-0.5 mb-3">Recent logged nights and mood ratings (1–5).</p>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE4" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#7E766E' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#7E766E' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E8E1D9',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Line type="monotone" dataKey="sleep" name="Sleep (hrs)" stroke="#4E7261" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="mood" name="Mood (1–5)" stroke="#6D5B8A" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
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
            void onSaveProfile({
              deliveryDate,
              deliveryType,
              babyName: babyName.trim() || undefined,
              notes: profileNotes.trim() || undefined,
            }).then(() => {
              toast.success('Postpartum details updated.');
              setSetupOpen(false);
            });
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
            <Button type="submit" variant="sage">
              Save changes
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
