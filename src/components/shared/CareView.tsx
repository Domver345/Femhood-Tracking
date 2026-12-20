import React, { useState } from 'react';
import { Bell, CalendarCheck, Check, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatReadableDate, todayISODate } from '../../lib/health-calculations.ts';
import type { BootstrapPayload } from '../../lib/types.ts';
import {
  Button,
  Card,
  Dialog,
  EmptyState,
  FieldLabel,
  Input,
  Select,
  Textarea,
} from '../ui/primitives.tsx';

interface CareViewProps {
  data: BootstrapPayload;
  onSaveAppointment: (payload: {
    module: string;
    title: string;
    providerName?: string;
    location?: string;
    appointmentDate: string;
    appointmentTime?: string;
    notes?: string;
  }) => Promise<void>;
  onToggleAppointment: (id: number, completed: boolean) => Promise<void>;
  onDeleteAppointment: (id: number) => Promise<void>;
  onSaveReminder: (payload: {
    module: string;
    title: string;
    timeOfDay: string;
    daysOfWeek: string[];
    enabled: boolean;
    notes?: string;
  }) => Promise<void>;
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
  const [apptTitle, setApptTitle] = useState('');
  const [provider, setProvider] = useState('');
  const [location, setLocation] = useState('');
  const [apptDate, setApptDate] = useState(todayISODate());
  const [apptTime, setApptTime] = useState('09:30');
  const [apptModule, setApptModule] = useState<string>(data.user.activeModule);
  const [apptNotes, setApptNotes] = useState('');

  const [remOpen, setRemOpen] = useState(false);
  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('20:00');
  const [remModule, setRemModule] = useState<string>(data.user.activeModule);
  const [remDays, setRemDays] = useState<string[]>(ALL_DAYS);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#B86F4C] mb-1">Care coordination · Appointments &amp; routines</p>
          <h1 className="font-display text-3xl font-medium text-[#262321] tracking-tight">
            Appointments &amp; reminders
          </h1>
          <p className="mt-1 text-sm text-[#68625C]">
            Organize gynecology, prenatal, pediatric, and postpartum visits alongside daily care prompts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setRemOpen(true)}>
            <Bell className="w-4 h-4" />
            <span>Add reminder</span>
          </Button>
          <Button variant="primary" onClick={() => setApptOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>Add appointment</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-medium text-[#262321]">Appointments</h2>
            <span className="text-xs text-[#68625C] tabular-nums">{data.appointments.length} total</span>
          </div>

          {data.appointments.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="w-5 h-5" />}
              title="No appointments scheduled"
              description="Track upcoming checkups, ultrasounds, lab work, and postpartum follow-up visits."
              action={
                <Button variant="primary" size="sm" onClick={() => setApptOpen(true)}>
                  Schedule first visit
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-[#EFEAE4]">
              {data.appointments.map((a) => (
                <div key={a.id} className="flex items-start justify-between gap-3 py-3.5">
                  <button
                    type="button"
                    onClick={() => void onToggleAppointment(a.id, !a.completed)}
                    className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        a.completed
                          ? 'border-[#4E7261] bg-[#4E7261] text-white'
                          : 'border-[#CFC7BD] bg-white'
                      }`}
                    >
                      {a.completed && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${a.completed ? 'line-through text-[#8C847C]' : 'text-[#262321]'}`}>
                        {a.title}
                      </p>
                      <p className="text-xs text-[#68625C] mt-0.5 capitalize tabular-nums">
                        {formatReadableDate(a.appointmentDate, 'MMM d, yyyy')}
                        {a.appointmentTime ? ` · ${a.appointmentTime}` : ''} · {a.module}
                      </p>
                      {(a.providerName || a.location) && (
                        <p className="text-xs text-[#8C847C] mt-0.5">
                          {[a.providerName, a.location].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label="Delete appointment"
                    onClick={() => void onDeleteAppointment(a.id).then(() => toast.success('Appointment removed.'))}
                    className="p-2 text-[#8C847C] hover:text-[#B43D44] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-medium text-[#262321]">Reminders</h2>
            <span className="text-xs text-[#68625C] tabular-nums">{data.reminders.length} saved</span>
          </div>

          {data.reminders.length === 0 ? (
            <EmptyState
              icon={<Bell className="w-5 h-5" />}
              title="No reminders yet"
              description="Add gentle daily check-in, prenatal vitamin, or feeding schedule reminders."
            />
          ) : (
            <div className="divide-y divide-[#EFEAE4]">
              {data.reminders.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <p className={`text-sm font-medium ${r.enabled ? 'text-[#262321]' : 'text-[#8C847C]'}`}>
                      {r.title}
                    </p>
                    <p className="text-xs text-[#68625C] mt-0.5 capitalize tabular-nums">
                      {r.timeOfDay} · {r.module} · {r.daysOfWeek.length === 7 ? 'Daily' : r.daysOfWeek.join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void onToggleReminder(r.id, !r.enabled)}
                      className={`h-7 px-2.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                        r.enabled
                          ? 'border-[#4E7261] bg-[#EBF2EE] text-[#2F4D3F]'
                          : 'border-[#E8E1D9] bg-[#FAF8F5] text-[#8C847C]'
                      }`}
                    >
                      {r.enabled ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      aria-label="Delete reminder"
                      onClick={() => void onDeleteReminder(r.id).then(() => toast.success('Reminder removed.'))}
                      className="p-1.5 text-[#8C847C] hover:text-[#B43D44] cursor-pointer"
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

      {/* Add Appointment Dialog */}
      <Dialog open={apptOpen} onClose={() => setApptOpen(false)} title="Add appointment">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!apptTitle.trim()) return;
            void onSaveAppointment({
              module: apptModule,
              title: apptTitle.trim(),
              providerName: provider.trim() || undefined,
              location: location.trim() || undefined,
              appointmentDate: apptDate,
              appointmentTime: apptTime || undefined,
              notes: apptNotes.trim() || undefined,
            }).then(() => {
              toast.success('Appointment saved.');
              setApptTitle('');
              setProvider('');
              setLocation('');
              setApptNotes('');
              setApptOpen(false);
            });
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
            <Button type="submit" variant="primary">
              Save appointment
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Add Reminder Dialog */}
      <Dialog open={remOpen} onClose={() => setRemOpen(false)} title="Add reminder">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!remTitle.trim()) return;
            void onSaveReminder({
              module: remModule,
              title: remTitle.trim(),
              timeOfDay: remTime,
              daysOfWeek: remDays.length ? remDays : ALL_DAYS,
              enabled: true,
            }).then(() => {
              toast.success('Reminder saved.');
              setRemTitle('');
              setRemOpen(false);
            });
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
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                      active
                        ? 'border-[#262321] bg-[#262321] text-white'
                        : 'border-[#E8E1D9] bg-white text-[#5A544E]'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setRemOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save reminder
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
