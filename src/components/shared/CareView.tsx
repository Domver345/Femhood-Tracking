import React, { useState } from 'react';
import { Bell, BellRing, CalendarCheck, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatReadableDate, todayISODate } from '../../lib/health-calculations.ts';
import type { Appointment, BootstrapPayload, Reminder } from '../../lib/types.ts';
import {
  Button,
  Card,
  Dialog,
  EmptyState,
  FieldLabel,
  Input,
  Select,
  Textarea,
  TintedIconBox,
} from '../ui/primitives.tsx';

interface CareViewProps {
  data: BootstrapPayload;
  onSaveAppointment: (
    payload: {
      module: string;
      title: string;
      providerName?: string;
      location?: string;
      appointmentDate: string;
      appointmentTime?: string;
      notes?: string;
    },
    id?: number,
  ) => Promise<void>;
  onToggleAppointment: (id: number, completed: boolean) => Promise<void>;
  onDeleteAppointment: (id: number) => Promise<void>;
  onSaveReminder: (
    payload: {
      module: string;
      title: string;
      timeOfDay: string;
      daysOfWeek: string[];
      enabled: boolean;
      notes?: string;
    },
    id?: number,
  ) => Promise<void>;
  onToggleReminder: (id: number, enabled: boolean) => Promise<void>;
  onDeleteReminder: (id: number) => Promise<void>;
}

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const CareView: React.FC<CareViewProps> = ({
  data,
  onSaveAppointment,
  onToggleAppointment,
  onDeleteAppointment,
  onSaveReminder,
  onToggleReminder,
  onDeleteReminder,
}) => {
  const [apptOpen, setApptOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState<Appointment | null>(null);
  const [apptTitle, setApptTitle] = useState('');
  const [provider, setProvider] = useState('');
  const [location, setLocation] = useState('');
  const [apptDate, setApptDate] = useState(todayISODate());
  const [apptTime, setApptTime] = useState('09:30');
  const [apptModule, setApptModule] = useState<string>(data.user.activeModule);
  const [apptNotes, setApptNotes] = useState('');
  const [savingAppt, setSavingAppt] = useState(false);
  const [busyApptId, setBusyApptId] = useState<number | null>(null);

  const [remOpen, setRemOpen] = useState(false);
  const [editingRem, setEditingRem] = useState<Reminder | null>(null);
  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('20:00');
  const [remModule, setRemModule] = useState<string>(data.user.activeModule);
  const [remDays, setRemDays] = useState<string[]>(ALL_DAYS);
  const [remNotes, setRemNotes] = useState('');
  const [savingRem, setSavingRem] = useState(false);
  const [busyRemId, setBusyRemId] = useState<number | null>(null);

  const supportsNotifications = typeof window !== 'undefined' && 'Notification' in window;
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    supportsNotifications ? Notification.permission : 'unsupported',
  );

  const openNewAppointment = () => {
    setEditingAppt(null);
    setApptTitle('');
    setProvider('');
    setLocation('');
    setApptDate(todayISODate());
    setApptTime('09:30');
    setApptModule(data.user.activeModule);
    setApptNotes('');
    setApptOpen(true);
  };

  const openEditAppointment = (appt: Appointment) => {
    setEditingAppt(appt);
    setApptTitle(appt.title);
    setProvider(appt.providerName ?? '');
    setLocation(appt.location ?? '');
    setApptDate(appt.appointmentDate);
    setApptTime(appt.appointmentTime ?? '');
    setApptModule(appt.module);
    setApptNotes(appt.notes ?? '');
    setApptOpen(true);
  };

  const openNewReminder = () => {
    setEditingRem(null);
    setRemTitle('');
    setRemTime('20:00');
    setRemModule(data.user.activeModule);
    setRemDays(ALL_DAYS);
    setRemNotes('');
    setRemOpen(true);
  };

  const openEditReminder = (rem: Reminder) => {
    setEditingRem(rem);
    setRemTitle(rem.title);
    setRemTime(rem.timeOfDay);
    setRemModule(rem.module);
    setRemDays(rem.daysOfWeek.length ? rem.daysOfWeek : ALL_DAYS);
    setRemNotes(rem.notes ?? '');
    setRemOpen(true);
  };

  const handleRequestNotifications = async () => {
    if (!supportsNotifications) return;
    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
      if (result === 'granted') {
        toast.success('Browser reminder alerts enabled while this app is open.');
      } else if (result === 'denied') {
        toast.error('Notifications are blocked in your browser settings. In-app alerts still work.');
      }
    } catch {
      toast.error('Unable to request notification permission.');
    }
  };

  return (
    <div className="space-y-7">
      <div className="rounded-[2rem] bg-gradient-to-r from-[#FFF1F4] via-[#FFF9F6] to-[#EAE3F8]/70 border border-[#F2DFE6] p-6 sm:p-8 shadow-wellness flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-semibold text-[#D94B70] mb-1">Care coordination · Visits &amp; routines</p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#35252B] tracking-tight">
            Appointments &amp; reminders
          </h1>
          <p className="mt-1.5 text-sm text-[#6D5A63] max-w-xl">
            Keep checkups, ultrasounds, postpartum visits, and daily wellness prompts effortlessly organized.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Button variant="secondary" onClick={openNewReminder}>
            <Bell className="w-4 h-4" />
            <span>Add reminder</span>
          </Button>
          <Button variant="primary" onClick={openNewAppointment}>
            <Plus className="w-4 h-4" />
            <span>Add appointment</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <TintedIconBox tone="rose" className="h-10 w-10 rounded-xl">
                <CalendarCheck className="w-5 h-5" />
              </TintedIconBox>
              <div>
                <h2 className="font-display text-2xl font-medium text-[#35252B]">Appointments</h2>
                <p className="text-xs text-[#88747D] tabular-nums">{data.appointments.length} scheduled</p>
              </div>
            </div>
          </div>

          {data.appointments.length === 0 ? (
            <EmptyState
              spotKind="appointments"
              title="No appointments scheduled"
              description="Track upcoming checkups, ultrasounds, lab work, and postpartum follow-up visits."
              action={
                <Button variant="primary" size="sm" onClick={openNewAppointment}>
                  Schedule first visit
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {data.appointments.map((a) => (
                <div
                  key={a.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[#F2DFE6] bg-[#FFF9F6] p-4 hover:bg-[#FFF1F4]/70 transition-colors"
                >
                  <button
                    type="button"
                    disabled={busyApptId === a.id}
                    onClick={() => {
                      setBusyApptId(a.id);
                      void onToggleAppointment(a.id, !a.completed)
                        .catch((err) =>
                          toast.error(err instanceof Error ? err.message : 'Unable to update appointment.'),
                        )
                        .finally(() => setBusyApptId(null));
                    }}
                    className="flex items-start gap-3.5 text-left min-w-0 flex-1 cursor-pointer disabled:opacity-60"
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        a.completed
                          ? 'border-[#396142] bg-[#4E7A58] text-white'
                          : 'border-[#DCC8D0] bg-white'
                      }`}
                    >
                      {a.completed && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold ${a.completed ? 'line-through text-[#A38E97]' : 'text-[#35252B]'}`}>
                        {a.title}
                      </p>
                      <p className="text-xs font-medium text-[#B83257] mt-0.5 capitalize tabular-nums">
                        {formatReadableDate(a.appointmentDate, 'MMM d, yyyy')}
                        {a.appointmentTime ? ` · ${a.appointmentTime}` : ''} · {a.module}
                      </p>
                      {(a.providerName || a.location) && (
                        <p className="text-xs text-[#88747D] mt-0.5">
                          {[a.providerName, a.location].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {a.notes && <p className="text-xs text-[#6D5A63] mt-1 line-clamp-2">{a.notes}</p>}
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Edit ${a.title}`}
                      onClick={() => openEditAppointment(a)}
                      className="p-2 rounded-xl text-[#88747D] hover:text-[#35252B] hover:bg-[#FCE4EB]/70 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busyApptId === a.id}
                      aria-label={`Delete ${a.title}`}
                      onClick={() => {
                        setBusyApptId(a.id);
                        void onDeleteAppointment(a.id)
                          .then(() => toast.success('Appointment removed.'))
                          .catch((err) =>
                            toast.error(err instanceof Error ? err.message : 'Unable to delete appointment.'),
                          )
                          .finally(() => setBusyApptId(null));
                      }}
                      className="p-2 rounded-xl text-[#A8929B] hover:text-[#B83257] hover:bg-[#FCE4EB] cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 space-y-5">
          <div className="flex items-center gap-3">
            <TintedIconBox tone="lavender" className="h-10 w-10 rounded-xl">
              <Bell className="w-5 h-5" />
            </TintedIconBox>
            <div>
              <h2 className="font-display text-2xl font-medium text-[#35252B]">Reminders</h2>
              <p className="text-xs text-[#88747D] tabular-nums">{data.reminders.length} active routines</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5DAF3] bg-[#F7F3FC] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#4C366E] flex items-center gap-1.5">
                <BellRing className="w-3.5 h-3.5" />
                <span>
                  {notifPermission === 'granted'
                    ? 'Browser alerts enabled'
                    : notifPermission === 'denied'
                      ? 'Browser alerts blocked'
                      : notifPermission === 'unsupported'
                        ? 'In-app alerts active'
                        : 'Optional browser alerts'}
                </span>
              </p>
              <p className="text-[11px] text-[#6E5D8A] mt-0.5 leading-relaxed">
                Reminders trigger as alerts while this app is open. Background push notifications are not configured.
              </p>
            </div>
            {notifPermission === 'default' && (
              <Button variant="lavender" size="sm" onClick={() => void handleRequestNotifications()}>
                Enable
              </Button>
            )}
          </div>

          {data.reminders.length === 0 ? (
            <EmptyState
              spotKind="reminders"
              title="No reminders yet"
              description="Add gentle daily check-in, prenatal vitamin, or feeding schedule reminders."
            />
          ) : (
            <div className="space-y-3">
              {data.reminders.map((r) => (
                <div
                  key={r.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[#EFE6F7] bg-[#FAF8FE] p-4"
                >
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold ${r.enabled ? 'text-[#35252B]' : 'text-[#A38E97]'}`}>
                      {r.title}
                    </p>
                    <p className="text-xs text-[#7D6C94] mt-0.5 capitalize tabular-nums">
                      {r.timeOfDay} · {r.module} · {r.daysOfWeek.length === 7 ? 'Daily' : r.daysOfWeek.join(', ')}
                    </p>
                    {r.notes && <p className="text-xs text-[#6E5D8A] mt-1 line-clamp-2">{r.notes}</p>}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyRemId === r.id}
                      onClick={() => {
                        setBusyRemId(r.id);
                        void onToggleReminder(r.id, !r.enabled)
                          .catch((err) =>
                            toast.error(err instanceof Error ? err.message : 'Unable to update reminder.'),
                          )
                          .finally(() => setBusyRemId(null));
                      }}
                      className={`h-8 px-2.5 rounded-xl text-xs font-semibold border cursor-pointer transition-all disabled:opacity-50 ${
                        r.enabled
                          ? 'border-[#C6DFC6] bg-[#DDEBDD] text-[#2D5035]'
                          : 'border-[#E6DAE0] bg-white text-[#A38E97]'
                      }`}
                    >
                      {r.enabled ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit ${r.title}`}
                      onClick={() => openEditReminder(r)}
                      className="p-1.5 rounded-xl text-[#88747D] hover:text-[#35252B] hover:bg-[#EAE3F8] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busyRemId === r.id}
                      aria-label={`Delete ${r.title}`}
                      onClick={() => {
                        setBusyRemId(r.id);
                        void onDeleteReminder(r.id)
                          .then(() => toast.success('Reminder removed.'))
                          .catch((err) =>
                            toast.error(err instanceof Error ? err.message : 'Unable to delete reminder.'),
                          )
                          .finally(() => setBusyRemId(null));
                      }}
                      className="p-1.5 rounded-xl text-[#A8929B] hover:text-[#B83257] hover:bg-[#FCE4EB] cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Dialog
        open={apptOpen}
        onClose={() => setApptOpen(false)}
        title={editingAppt ? 'Edit appointment' : 'Add appointment'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!apptTitle.trim()) {
              toast.error('Please enter an appointment title.');
              return;
            }
            setSavingAppt(true);
            void onSaveAppointment(
              {
                module: apptModule,
                title: apptTitle.trim(),
                providerName: provider.trim() || undefined,
                location: location.trim() || undefined,
                appointmentDate: apptDate,
                appointmentTime: apptTime || undefined,
                notes: apptNotes.trim() || undefined,
              },
              editingAppt?.id,
            )
              .then(() => {
                toast.success(editingAppt ? 'Appointment updated.' : 'Appointment saved.');
                setApptOpen(false);
                setEditingAppt(null);
              })
              .catch((err) =>
                toast.error(err instanceof Error ? err.message : 'Unable to save appointment.'),
              )
              .finally(() => setSavingAppt(false));
          }}
          className="space-y-4"
        >
          <div>
            <FieldLabel htmlFor="ap-title">Appointment title</FieldLabel>
            <Input
              id="ap-title"
              required
              value={apptTitle}
              onChange={(e) => setApptTitle(e.target.value)}
              placeholder="e.g., 6-week postpartum visit"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="ap-date">Date</FieldLabel>
              <Input id="ap-date" type="date" required value={apptDate} onChange={(e) => setApptDate(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="ap-time">Time</FieldLabel>
              <Input id="ap-time" type="time" value={apptTime} onChange={(e) => setApptTime(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="ap-mod">Module</FieldLabel>
              <Select id="ap-mod" value={apptModule} onChange={(e) => setApptModule(e.target.value)}>
                <option value="menstrual">Menstrual</option>
                <option value="pregnancy">Pregnancy</option>
                <option value="postpartum">Postpartum</option>
                <option value="general">General</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="ap-prov" hint="optional">
                Clinician
              </FieldLabel>
              <Input id="ap-prov" value={provider} onChange={(e) => setProvider(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="ap-loc" hint="optional">
                Location / Clinic
              </FieldLabel>
              <Input id="ap-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="ap-notes" hint="optional">
              Questions or notes
            </FieldLabel>
            <Textarea id="ap-notes" value={apptNotes} onChange={(e) => setApptNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setApptOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingAppt}>
              {savingAppt ? 'Saving...' : editingAppt ? 'Update appointment' : 'Save appointment'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={remOpen}
        onClose={() => setRemOpen(false)}
        title={editingRem ? 'Edit reminder' : 'Add reminder'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!remTitle.trim()) {
              toast.error('Please enter a reminder label.');
              return;
            }
            if (remDays.length === 0) {
              toast.error('Select at least one day of the week.');
              return;
            }
            setSavingRem(true);
            void onSaveReminder(
              {
                module: remModule,
                title: remTitle.trim(),
                timeOfDay: remTime,
                daysOfWeek: remDays,
                enabled: editingRem ? editingRem.enabled : true,
                notes: remNotes.trim() || undefined,
              },
              editingRem?.id,
            )
              .then(() => {
                toast.success(editingRem ? 'Reminder updated.' : 'Reminder saved.');
                setRemOpen(false);
                setEditingRem(null);
              })
              .catch((err) =>
                toast.error(err instanceof Error ? err.message : 'Unable to save reminder.'),
              )
              .finally(() => setSavingRem(false));
          }}
          className="space-y-4"
        >
          <div>
            <FieldLabel htmlFor="rem-title">Reminder label</FieldLabel>
            <Input
              id="rem-title"
              required
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="e.g., Daily prenatal vitamin"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="rem-time">Time</FieldLabel>
              <Input id="rem-time" type="time" required value={remTime} onChange={(e) => setRemTime(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="rem-mod">Module</FieldLabel>
              <Select id="rem-mod" value={remModule} onChange={(e) => setRemModule(e.target.value)}>
                <option value="menstrual">Menstrual</option>
                <option value="pregnancy">Pregnancy</option>
                <option value="postpartum">Postpartum</option>
                <option value="general">General</option>
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel>Days</FieldLabel>
            <div className="flex flex-wrap gap-1.5">
              {ALL_DAYS.map((d) => {
                const active = remDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setRemDays((prev) =>
                        prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d],
                      )
                    }
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                      active
                        ? 'border-[#D94B70] bg-[#D94B70] text-white'
                        : 'border-[#F2DFE6] bg-white text-[#6D5A63]'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="rem-notes" hint="optional">
              Notes
            </FieldLabel>
            <Textarea
              id="rem-notes"
              value={remNotes}
              onChange={(e) => setRemNotes(e.target.value)}
              placeholder="Dosage, hydration cue, or brief prompt..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setRemOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingRem}>
              {savingRem ? 'Saving...' : editingRem ? 'Update reminder' : 'Save reminder'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};

