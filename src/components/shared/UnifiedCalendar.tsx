import React, { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  calculateCyclePrediction,
  formatReadableDate,
  todayISODate,
} from '../../lib/health-calculations.ts';
import type { BootstrapPayload } from '../../lib/types.ts';
import { Button, Card, MedicalNote } from '../ui/primitives.tsx';

interface UnifiedCalendarProps {
  data: BootstrapPayload;
  onJumpToCare: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const UnifiedCalendar: React.FC<UnifiedCalendarProps> = ({ data, onJumpToCare }) => {
  const [monthCursor, setMonthCursor] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(todayISODate());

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

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthCursor));
    const end = endOfWeek(endOfMonth(monthCursor));
    return eachDayOfInterval({ start, end });
  }, [monthCursor]);

  const getDateMarkers = (iso: string) => {
    const isLoggedPeriod = data.cycles.some((c) => {
      if (c.endDate) return iso >= c.startDate && iso <= c.endDate;
      return iso === c.startDate;
    });
    const isPredictedPeriod = prediction.predictedPeriods.some(
      (p) => iso >= p.start && iso <= p.end,
    );
    const isFertile = prediction.predictedFertileWindows.some(
      (f) => iso >= f.start && iso <= f.end,
    );
    const isOvulation = prediction.predictedOvulations.includes(iso);
    const hasAppointment = data.appointments.some((a) => a.appointmentDate === iso);
    const hasJournal = data.journalEntries.some((j) => j.entryDate === iso);
    const hasDailyLog = data.dailyLogs.some((l) => l.logDate === iso);
    const isDueDate = data.pregnancies.some((p) => p.estimatedDueDate === iso && p.status === 'active');
    const hasMilestone = data.pregnancyMilestones.some((m) => m.milestoneDate === iso);
    const hasRecovery = data.postpartumRecoveryLogs.some((r) => r.logDate === iso);

    return {
      isLoggedPeriod,
      isPredictedPeriod,
      isFertile,
      isOvulation,
      hasAppointment,
      hasJournal,
      hasDailyLog,
      isDueDate,
      hasMilestone,
      hasRecovery,
    };
  };

  const selectedDetails = useMemo(() => {
    const markers = getDateMarkers(selectedDate);
    const dayLog = data.dailyLogs.find((l) => l.logDate === selectedDate);
    const dayAppointments = data.appointments.filter((a) => a.appointmentDate === selectedDate);
    const dayJournal = data.journalEntries.filter((j) => j.entryDate === selectedDate);
    const dayMilestones = data.pregnancyMilestones.filter((m) => m.milestoneDate === selectedDate);
    const dayFeeds = data.feedingLogs.filter((f) => f.logDate === selectedDate);
    const dayRecovery = data.postpartumRecoveryLogs.find((r) => r.logDate === selectedDate);
    return { markers, dayLog, dayAppointments, dayJournal, dayMilestones, dayFeeds, dayRecovery };
  }, [selectedDate, data, prediction]);

  const today = todayISODate();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#68625C] mb-1">Unified timeline · All modules</p>
          <h1 className="font-display text-3xl font-medium text-[#262321] tracking-tight">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-[#68625C]">
            View logged cycles, estimated fertile windows, appointments, milestones, and journal notes together.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => setMonthCursor(subMonths(monthCursor, 1))}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="min-w-[140px] text-center font-display text-base font-medium text-[#262321]">
            {format(monthCursor, 'MMMM yyyy')}
          </span>
          <Button variant="outline" size="icon" aria-label="Next month" onClick={() => setMonthCursor(addMonths(monthCursor, 1))}>
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setMonthCursor(new Date());
              setSelectedDate(today);
            }}
          >
            Today
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-8 p-4 sm:p-6">
          <div className="grid grid-cols-7 mb-2 text-center text-xs font-medium text-[#8C847C]">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-2">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {days.map((day) => {
              const iso = format(day, 'yyyy-MM-dd');
              const inMonth = isSameMonth(day, monthCursor);
              const isSelected = iso === selectedDate;
              const isToday = iso === today;
              const m = getDateMarkers(iso);

              let bg = 'bg-white hover:bg-[#FAF8F5]';
              if (m.isLoggedPeriod) bg = 'bg-[#F7ECEE]';
              else if (m.isPredictedPeriod) bg = 'bg-[#FAF2F3] border-dashed border-[#DDB6BC]';
              else if (m.isFertile) bg = 'bg-[#EBF2EE]';
              if (!inMonth) bg = 'bg-transparent opacity-45';

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`min-h-[52px] sm:min-h-[68px] rounded-xl border p-1.5 sm:p-2 flex flex-col items-start justify-between transition-colors cursor-pointer ${bg} ${
                    isSelected
                      ? 'border-[#262321] ring-1 ring-[#262321]'
                      : isToday
                        ? 'border-[#A85862]'
                        : 'border-[#EFEAE4]'
                  }`}
                >
                  <span
                    className={`text-xs font-medium tabular-nums ${
                      isToday ? 'text-[#A85862] font-semibold' : 'text-[#262321]'
                    }`}
                  >
                    {format(day, 'd')}
                  </span>
                  <div className="flex flex-wrap gap-1 w-full">
                    {m.isOvulation && <span className="h-1.5 w-1.5 rounded-full bg-[#6D5B8A]" title="Est. ovulation" />}
                    {m.hasAppointment && <span className="h-1.5 w-1.5 rounded-full bg-[#B86F4C]" title="Appointment" />}
                    {(m.hasJournal || m.hasDailyLog || m.hasRecovery) && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#262321]" title="Entry logged" />
                    )}
                    {(m.isDueDate || m.hasMilestone) && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#6D5B8A]" title="Pregnancy milestone" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-[#EFEAE4] flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#68625C]">
            <span>Rose fill · Period</span>
            <span>Dashed rose · Est. period</span>
            <span>Sage fill · Est. fertile window</span>
            <span>Lavender mark · Ovulation / Due date</span>
            <span>Peach mark · Appointment</span>
          </div>
        </Card>

        <Card className="lg:col-span-4 space-y-4">
          <div className="border-b border-[#EFEAE4] pb-3">
            <p className="text-xs text-[#68625C]">Selected date</p>
            <h2 className="font-display text-xl font-medium text-[#262321] tabular-nums">
              {formatReadableDate(selectedDate, 'EEEE, MMM d, yyyy')}
            </h2>
          </div>

          <div className="space-y-4 text-sm">
            {selectedDetails.markers.isLoggedPeriod && (
              <p className="text-[#7D363F] font-medium">Logged period day</p>
            )}
            {!selectedDetails.markers.isLoggedPeriod && selectedDetails.markers.isPredictedPeriod && (
              <p className="text-[#A85862]">Estimated period window</p>
            )}
            {selectedDetails.markers.isOvulation && (
              <p className="text-[#6D5B8A]">Estimated ovulation day</p>
            )}
            {selectedDetails.markers.isFertile && !selectedDetails.markers.isOvulation && (
              <p className="text-[#4E7261]">Estimated fertile window</p>
            )}
            {selectedDetails.markers.isDueDate && (
              <p className="text-[#6D5B8A] font-medium">Estimated pregnancy due date</p>
            )}

            {selectedDetails.dayLog && (
              <div className="pt-2 border-t border-[#EFEAE4]">
                <p className="text-xs text-[#68625C] mb-1">Daily check-in</p>
                <p className="text-[#262321]">Flow: {selectedDetails.dayLog.flowLevel}</p>
                {selectedDetails.dayLog.symptoms.length > 0 && (
                  <p className="text-xs text-[#5A544E] mt-1">
                    Symptoms: {selectedDetails.dayLog.symptoms.join(', ')}
                  </p>
                )}
                {selectedDetails.dayLog.moods.length > 0 && (
                  <p className="text-xs text-[#5A544E] mt-1">
                    Moods: {selectedDetails.dayLog.moods.join(', ')}
                  </p>
                )}
              </div>
            )}

            {selectedDetails.dayRecovery && (
              <div className="pt-2 border-t border-[#EFEAE4]">
                <p className="text-xs text-[#4E7261] mb-1">Postpartum recovery</p>
                <p className="text-xs text-[#5A544E]">
                  Mood {selectedDetails.dayRecovery.moodRating ?? '—'}/5 · Sleep{' '}
                  {selectedDetails.dayRecovery.sleepHours ?? '—'} hrs
                </p>
                {selectedDetails.dayRecovery.milestoneNote && (
                  <p className="text-xs text-[#262321] mt-1">
                    {selectedDetails.dayRecovery.milestoneNote}
                  </p>
                )}
              </div>
            )}

            {selectedDetails.dayFeeds.length > 0 && (
              <div className="pt-2 border-t border-[#EFEAE4]">
                <p className="text-xs text-[#68625C] tabular-nums">
                  {selectedDetails.dayFeeds.length} feeding session(s) logged
                </p>
              </div>
            )}

            {selectedDetails.dayMilestones.map((ms) => (
              <div key={ms.id} className="pt-2 border-t border-[#EFEAE4]">
                <p className="text-xs text-[#6D5B8A]">Milestone</p>
                <p className="font-medium text-[#262321]">{ms.title}</p>
              </div>
            ))}

            {selectedDetails.dayAppointments.map((appt) => (
              <div key={appt.id} className="pt-2 border-t border-[#EFEAE4]">
                <p className="text-xs text-[#B86F4C]">
                  Appointment {appt.appointmentTime ? `· ${appt.appointmentTime}` : ''}
                </p>
                <p className="font-medium text-[#262321]">{appt.title}</p>
                {appt.providerName && (
                  <p className="text-xs text-[#68625C]">{appt.providerName}</p>
                )}
              </div>
            ))}

            {selectedDetails.dayJournal.map((j) => (
              <div key={j.id} className="pt-2 border-t border-[#EFEAE4]">
                <p className="text-xs text-[#68625C]">Journal entry</p>
                <p className="font-medium text-[#262321]">{j.title}</p>
              </div>
            ))}

            {!selectedDetails.dayLog &&
              !selectedDetails.dayRecovery &&
              selectedDetails.dayAppointments.length === 0 &&
              selectedDetails.dayJournal.length === 0 &&
              selectedDetails.dayMilestones.length === 0 &&
              selectedDetails.dayFeeds.length === 0 &&
              !selectedDetails.markers.isLoggedPeriod && (
                <p className="text-xs text-[#7E766E]">No personal records logged on this date.</p>
              )}
          </div>

          <div className="pt-3 border-t border-[#EFEAE4]">
            <Button variant="secondary" size="sm" className="w-full" onClick={onJumpToCare}>
              Manage appointments &amp; reminders
            </Button>
          </div>
        </Card>
      </div>

      <MedicalNote>
        Estimated period and fertile windows appear as gentle forecasts for planning only.
      </MedicalNote>
    </div>
  );
};
