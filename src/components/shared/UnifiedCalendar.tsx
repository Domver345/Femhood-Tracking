import React, { useCallback, useMemo, useState } from 'react';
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
import { Baby, CalendarCheck, ChevronLeft, ChevronRight, Droplets, Flower2, Sparkles } from 'lucide-react';
import {
  calculateCyclePrediction,
  formatReadableDate,
  todayISODate,
} from '../../lib/health-calculations.ts';
import type { BootstrapPayload } from '../../lib/types.ts';
import { Button, Card, MedicalNote, TintedIconBox } from '../ui/primitives.tsx';
import { EmptyStateSpot } from '../visuals/EmptyStateSpots.tsx';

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

  const getDateMarkers = useCallback(
    (iso: string) => {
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
    },
    [data, prediction],
  );

  const selectedDetails = useMemo(() => {
    const markers = getDateMarkers(selectedDate);
    const dayLog = data.dailyLogs.find((l) => l.logDate === selectedDate);
    const dayAppointments = data.appointments.filter((a) => a.appointmentDate === selectedDate);
    const dayJournal = data.journalEntries.filter((j) => j.entryDate === selectedDate);
    const dayMilestones = data.pregnancyMilestones.filter((m) => m.milestoneDate === selectedDate);
    const dayFeeds = data.feedingLogs.filter((f) => f.logDate === selectedDate);
    const dayRecovery = data.postpartumRecoveryLogs.find((r) => r.logDate === selectedDate);
    return { markers, dayLog, dayAppointments, dayJournal, dayMilestones, dayFeeds, dayRecovery };
  }, [selectedDate, data, getDateMarkers]);

  const today = todayISODate();

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 rounded-[2rem] bg-rose-hero border border-[#F3CBD7] p-6 sm:p-7 shadow-wellness">
        <div>
          <p className="text-xs font-semibold text-[#B83257] mb-1">Unified timeline · All chapters</p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#35252B] tracking-tight">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-[#6A4E58]">
            Logged periods, blush forecasts, fertile windows, appointments, and journal reflections together.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="icon"
            className="bg-white/90"
            aria-label="Previous month"
            onClick={() => setMonthCursor(subMonths(monthCursor, 1))}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="min-w-[146px] text-center font-display text-lg font-medium text-[#35252B]">
            {format(monthCursor, 'MMMM yyyy')}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="bg-white/90"
            aria-label="Next month"
            onClick={() => setMonthCursor(addMonths(monthCursor, 1))}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button
            variant="primary"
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
          <div className="grid grid-cols-7 mb-2 text-center text-xs font-semibold text-[#88747D]">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-2">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {days.map((day) => {
              const iso = format(day, 'yyyy-MM-dd');
              const inMonth = isSameMonth(day, monthCursor);
              const isSelected = iso === selectedDate;
              const isToday = iso === today;
              const m = getDateMarkers(iso);

              let bg = 'bg-[#FFFDFC] hover:bg-[#FFF1F4]';
              let numColor = 'text-[#35252B]';
              let borderStyle = 'border-[#F2E3E8]';

              if (m.isLoggedPeriod) {
                bg = 'bg-gradient-to-br from-[#D94B70] to-[#B83257]';
                numColor = 'text-white';
                borderStyle = 'border-[#B83257]';
              } else if (m.isPredictedPeriod) {
                bg = 'bg-[#FFF1F4]';
                numColor = 'text-[#B83257]';
                borderStyle = 'border-dashed border-[#E89EB4]';
              } else if (m.isFertile) {
                bg = 'bg-[#DDEBDD]/75';
                numColor = 'text-[#2D5035]';
                borderStyle = 'border-[#C6DFC6]';
              } else if (m.isOvulation || m.isDueDate) {
                bg = 'bg-[#EAE3F8]';
                numColor = 'text-[#4C366E]';
                borderStyle = 'border-[#D7CBEF]';
              }

              if (!inMonth) {
                bg = 'bg-transparent opacity-35';
                numColor = 'text-[#88747D]';
                borderStyle = 'border-transparent';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`min-h-[54px] sm:min-h-[70px] rounded-2xl border p-1.5 sm:p-2.5 flex flex-col items-start justify-between transition-all cursor-pointer ${bg} ${borderStyle} ${
                    isSelected
                      ? 'ring-2 ring-[#35252B] ring-offset-1'
                      : isToday && !m.isLoggedPeriod
                        ? 'ring-2 ring-[#D94B70]/65'
                        : ''
                  }`}
                >
                  <span className={`text-xs font-semibold tabular-nums ${numColor}`}>
                    {format(day, 'd')}
                  </span>
                  <div className="flex flex-wrap gap-1 w-full">
                    {m.isOvulation && (
                      <span
                        className={`h-2 w-2 rounded-full ${m.isLoggedPeriod ? 'bg-white' : 'bg-[#7A5FA6]'}`}
                        title="Est. ovulation"
                      />
                    )}
                    {m.hasAppointment && (
                      <span
                        className={`h-2 w-2 rounded-full ${m.isLoggedPeriod ? 'bg-[#FCE4EB]' : 'bg-[#D94B70]'}`}
                        title="Appointment"
                      />
                    )}
                    {(m.hasJournal || m.hasDailyLog || m.hasRecovery) && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${m.isLoggedPeriod ? 'bg-white/80' : 'bg-[#35252B]'}`}
                        title="Entry logged"
                      />
                    )}
                    {(m.isDueDate || m.hasMilestone) && (
                      <span className="h-2 w-2 rounded-full bg-[#5E4686]" title="Milestone" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-[#F4E3E9] flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#6D5A63]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-md bg-gradient-to-br from-[#D94B70] to-[#B83257]" />
              Logged period
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-md bg-[#FFF1F4] border border-dashed border-[#E89EB4]" />
              Est. period
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-md bg-[#DDEBDD]" />
              Est. fertile window
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#7A5FA6]" />
              Ovulation / Due date
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D94B70]" />
              Appointment
            </span>
          </div>
        </Card>

        <Card className="lg:col-span-4 space-y-5">
          <div className="border-b border-[#F4E3E9] pb-3.5">
            <p className="text-xs font-semibold text-[#D94B70]">Selected day</p>
            <h2 className="font-display text-2xl font-medium text-[#35252B] tabular-nums mt-0.5">
              {formatReadableDate(selectedDate, 'EEEE, MMM d')}
            </h2>
            <p className="text-xs text-[#88747D] tabular-nums">{formatReadableDate(selectedDate, 'yyyy')}</p>
          </div>

          <div className="space-y-3 text-sm">
            {selectedDetails.markers.isLoggedPeriod && (
              <div className="flex items-center gap-3 rounded-2xl bg-[#FCE4EB] px-3.5 py-2.5 text-[#B83257] font-semibold">
                <Droplets className="w-4 h-4 shrink-0" />
                <span>Logged period day</span>
              </div>
            )}
            {!selectedDetails.markers.isLoggedPeriod && selectedDetails.markers.isPredictedPeriod && (
              <div className="flex items-center gap-3 rounded-2xl bg-[#FFF1F4] border border-dashed border-[#E89EB4] px-3.5 py-2.5 text-[#B83257]">
                <Droplets className="w-4 h-4 shrink-0" />
                <span>Estimated period window</span>
              </div>
            )}
            {selectedDetails.markers.isOvulation && (
              <div className="flex items-center gap-3 rounded-2xl bg-[#EAE3F8] px-3.5 py-2.5 text-[#5E4686] font-medium">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Estimated ovulation day</span>
              </div>
            )}
            {selectedDetails.markers.isFertile && !selectedDetails.markers.isOvulation && (
              <div className="flex items-center gap-3 rounded-2xl bg-[#DDEBDD]/80 px-3.5 py-2.5 text-[#396142] font-medium">
                <Flower2 className="w-4 h-4 shrink-0" />
                <span>Estimated fertile window</span>
              </div>
            )}
            {selectedDetails.markers.isDueDate && (
              <div className="flex items-center gap-3 rounded-2xl bg-[#EAE3F8] px-3.5 py-2.5 text-[#5E4686] font-semibold">
                <Baby className="w-4 h-4 shrink-0" />
                <span>Estimated due date</span>
              </div>
            )}

            {selectedDetails.dayLog && (
              <div className="rounded-2xl border border-[#F2DFE6] bg-[#FFF9F6] p-3.5 space-y-1">
                <p className="text-xs font-semibold text-[#D94B70]">Daily check-in</p>
                <p className="text-[#35252B] font-medium capitalize">Flow: {selectedDetails.dayLog.flowLevel}</p>
                {selectedDetails.dayLog.symptoms.length > 0 && (
                  <p className="text-xs text-[#6D5A63]">
                    Symptoms: {selectedDetails.dayLog.symptoms.join(', ')}
                  </p>
                )}
                {selectedDetails.dayLog.moods.length > 0 && (
                  <p className="text-xs text-[#6D5A63]">
                    Moods: {selectedDetails.dayLog.moods.join(', ')}
                  </p>
                )}
                {(selectedDetails.dayLog.painLevel !== null ||
                  selectedDetails.dayLog.energyLevel !== null ||
                  selectedDetails.dayLog.sleepHours !== null ||
                  selectedDetails.dayLog.basalTempC !== null) && (
                  <p className="text-xs text-[#6D5A63] tabular-nums">
                    {[
                      selectedDetails.dayLog.painLevel !== null ? `Pain ${selectedDetails.dayLog.painLevel}/10` : null,
                      selectedDetails.dayLog.energyLevel !== null ? `Energy ${selectedDetails.dayLog.energyLevel}/5` : null,
                      selectedDetails.dayLog.sleepHours !== null ? `Sleep ${selectedDetails.dayLog.sleepHours}h` : null,
                      selectedDetails.dayLog.basalTempC !== null ? `BBT ${selectedDetails.dayLog.basalTempC}°C` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                {selectedDetails.dayLog.cervicalMucus && (
                  <p className="text-xs text-[#6D5A63] capitalize">
                    Mucus: {selectedDetails.dayLog.cervicalMucus.replace('_', ' ')}
                  </p>
                )}
                {selectedDetails.dayLog.notes && (
                  <p className="text-xs text-[#5E4952] pt-0.5">{selectedDetails.dayLog.notes}</p>
                )}
              </div>
            )}

            {selectedDetails.dayRecovery && (
              <div className="rounded-2xl border border-[#D4E4D4] bg-[#F4FAF4] p-3.5 space-y-1">
                <p className="text-xs font-semibold text-[#396142]">Postpartum recovery</p>
                <p className="text-xs text-[#465C4B] tabular-nums">
                  Mood {selectedDetails.dayRecovery.moodRating ?? '—'}/5 · Energy{' '}
                  {selectedDetails.dayRecovery.energyLevel ?? '—'}/5 · Sleep{' '}
                  {selectedDetails.dayRecovery.sleepHours ?? '—'} hrs
                </p>
                {(selectedDetails.dayRecovery.bleedingLevel || selectedDetails.dayRecovery.painLevel !== null) && (
                  <p className="text-xs text-[#465C4B] capitalize tabular-nums">
                    {[
                      selectedDetails.dayRecovery.bleedingLevel ? `Bleeding: ${selectedDetails.dayRecovery.bleedingLevel}` : null,
                      selectedDetails.dayRecovery.painLevel !== null ? `Pain ${selectedDetails.dayRecovery.painLevel}/10` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                {selectedDetails.dayRecovery.emotionalNotes && (
                  <p className="text-xs text-[#35252B] line-clamp-3">{selectedDetails.dayRecovery.emotionalNotes}</p>
                )}
                {selectedDetails.dayRecovery.milestoneNote && (
                  <p className="text-xs text-[#2D5035] font-medium">
                    {selectedDetails.dayRecovery.milestoneNote}
                  </p>
                )}
              </div>
            )}

            {selectedDetails.dayFeeds.length > 0 && (
              <div className="rounded-2xl border border-[#F2DFE6] bg-[#FFF9F6] p-3.5 text-xs text-[#6D5A63] tabular-nums">
                {selectedDetails.dayFeeds.length} feeding session(s) logged
              </div>
            )}

            {selectedDetails.dayMilestones.map((ms) => (
              <div key={ms.id} className="rounded-2xl border border-[#DFD5F2] bg-[#F7F3FC] p-3.5">
                <p className="text-xs font-semibold text-[#5E4686]">Milestone</p>
                <p className="font-semibold text-[#35252B]">{ms.title}</p>
                {ms.notes && <p className="text-xs text-[#5E4F73] mt-0.5">{ms.notes}</p>}
              </div>
            ))}

            {selectedDetails.dayAppointments.map((appt) => (
              <div key={appt.id} className="rounded-2xl border border-[#F3CBD7] bg-[#FFF1F4] p-3.5 flex gap-3 items-start">
                <TintedIconBox tone="rose" className="h-8 w-8 rounded-xl bg-white">
                  <CalendarCheck className="w-4 h-4" />
                </TintedIconBox>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#B83257]">
                    Appointment {appt.appointmentTime ? `· ${appt.appointmentTime}` : ''}
                  </p>
                  <p className="font-semibold text-[#35252B]">{appt.title}</p>
                  {(appt.providerName || appt.location) && (
                    <p className="text-xs text-[#88747D]">
                      {[appt.providerName, appt.location].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  {appt.notes && <p className="text-xs text-[#6D5A63] mt-0.5 line-clamp-2">{appt.notes}</p>}
                </div>
              </div>
            ))}

            {selectedDetails.dayJournal.map((j) => (
              <div key={j.id} className="rounded-2xl border border-[#F2DFE6] bg-[#FFF9F6] p-3.5">
                <p className="text-xs font-semibold text-[#88747D]">Journal entry</p>
                <p className="font-semibold text-[#35252B]">{j.title}</p>
                <p className="text-xs text-[#6D5A63] mt-0.5 line-clamp-2">{j.content}</p>
              </div>
            ))}

            {!selectedDetails.dayLog &&
              !selectedDetails.dayRecovery &&
              selectedDetails.dayAppointments.length === 0 &&
              selectedDetails.dayJournal.length === 0 &&
              selectedDetails.dayMilestones.length === 0 &&
              selectedDetails.dayFeeds.length === 0 &&
              !selectedDetails.markers.isLoggedPeriod && (
                <div className="flex flex-col items-center text-center py-4 px-2 rounded-2xl bg-[#FFF9F6] border border-[#F4E3E9]">
                  <EmptyStateSpot kind="calendar" className="h-20 w-28" />
                  <p className="text-xs font-medium text-[#35252B] mt-1">A quiet day</p>
                  <p className="text-[11px] text-[#88747D] mt-0.5 max-w-[220px]">
                    No personal records logged on this date yet.
                  </p>
                </div>
              )}
          </div>

          <Button variant="secondary" size="sm" className="w-full" onClick={onJumpToCare}>
            Manage appointments &amp; reminders
          </Button>
        </Card>
      </div>

      <MedicalNote>
        Estimated period and fertile windows appear in soft blush and sage tones for planning only.
      </MedicalNote>
    </div>
  );
};
