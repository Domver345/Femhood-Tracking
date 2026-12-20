import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
  subDays,
} from 'date-fns';

export type HealthModule = 'menstrual' | 'pregnancy' | 'postpartum';

export interface CycleRecordInput {
  id: number;
  startDate: string;
  endDate: string | null;
  cycleLengthDays: number | null;
  periodLengthDays: number | null;
}

export interface CyclePrediction {
  hasData: boolean;
  lastPeriodStart: string | null;
  currentCycleDay: number | null;
  currentPhase: 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | 'unknown';
  currentPhaseLabel: string;
  currentPhaseNote: string;
  averageCycleLength: number;
  averagePeriodLength: number;
  cycleVariabilityDays: number;
  shortestCycle: number | null;
  longestCycle: number | null;
  nextPeriodStart: string | null;
  nextPeriodEnd: string | null;
  daysUntilNextPeriod: number | null;
  ovulationEstimate: string | null;
  fertileWindowStart: string | null;
  fertileWindowEnd: string | null;
  predictedPeriods: Array<{ start: string; end: string }>;
  predictedOvulations: string[];
  predictedFertileWindows: Array<{ start: string; end: string }>;
}

export interface PregnancySummary {
  estimatedDueDate: string;
  lmpDate: string;
  conceptionEstimate: string;
  gestationalDays: number;
  weeks: number;
  days: number;
  displayLabel: string;
  trimester: 1 | 2 | 3;
  trimesterLabel: string;
  daysRemaining: number;
  progressPercent: number;
  isPastDue: boolean;
}

export interface PostpartumSummary {
  deliveryDate: string;
  daysPostpartum: number;
  weeksPostpartum: number;
  monthsPostpartum: number;
  stageLabel: string;
  recoveryNote: string;
}

export function safeParseDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const d = parseISO(dateStr);
  return isValid(d) ? d : null;
}

export function toISODate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function todayISODate(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function formatReadableDate(dateStr: string | null | undefined, pattern = 'MMM d, yyyy'): string {
  const d = safeParseDate(dateStr);
  return d ? format(d, pattern) : '—';
}

export function calculateCyclePrediction(
  cycles: CycleRecordInput[],
  fallbackCycleLength = 28,
  fallbackPeriodLength = 5,
  lutealPhaseLength = 14,
  todayStr = todayISODate(),
): CyclePrediction {
  const sorted = [...cycles]
    .filter((c) => safeParseDate(c.startDate) !== null)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  if (sorted.length === 0) {
    return {
      hasData: false,
      lastPeriodStart: null,
      currentCycleDay: null,
      currentPhase: 'unknown',
      currentPhaseLabel: 'No cycle logged yet',
      currentPhaseNote: 'Log your most recent period start date to generate estimated forecasts.',
      averageCycleLength: fallbackCycleLength,
      averagePeriodLength: fallbackPeriodLength,
      cycleVariabilityDays: 0,
      shortestCycle: null,
      longestCycle: null,
      nextPeriodStart: null,
      nextPeriodEnd: null,
      daysUntilNextPeriod: null,
      ovulationEstimate: null,
      fertileWindowStart: null,
      fertileWindowEnd: null,
      predictedPeriods: [],
      predictedOvulations: [],
      predictedFertileWindows: [],
    };
  }

  // Compute observed cycle lengths from consecutive start dates
  const observedLengths: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const prev = safeParseDate(sorted[i - 1].startDate)!;
    const curr = safeParseDate(sorted[i].startDate)!;
    const diff = differenceInCalendarDays(curr, prev);
    if (diff >= 18 && diff <= 60) {
      observedLengths.push(diff);
    }
  }

  // Compute observed period lengths
  const observedPeriodLengths: number[] = [];
  for (const c of sorted) {
    if (c.periodLengthDays && c.periodLengthDays >= 1 && c.periodLengthDays <= 14) {
      observedPeriodLengths.push(c.periodLengthDays);
    } else if (c.endDate) {
      const start = safeParseDate(c.startDate);
      const end = safeParseDate(c.endDate);
      if (start && end) {
        const days = differenceInCalendarDays(end, start) + 1;
        if (days >= 1 && days <= 14) observedPeriodLengths.push(days);
      }
    }
  }

  const avgCycle =
    observedLengths.length > 0
      ? Math.round(observedLengths.reduce((a, b) => a + b, 0) / observedLengths.length)
      : Math.max(21, Math.min(45, fallbackCycleLength));

  const avgPeriod =
    observedPeriodLengths.length > 0
      ? Math.round(observedPeriodLengths.reduce((a, b) => a + b, 0) / observedPeriodLengths.length)
      : Math.max(2, Math.min(10, fallbackPeriodLength));

  const shortestCycle = observedLengths.length > 0 ? Math.min(...observedLengths) : null;
  const longestCycle = observedLengths.length > 0 ? Math.max(...observedLengths) : null;
  const variability =
    shortestCycle !== null && longestCycle !== null ? longestCycle - shortestCycle : 0;

  const latestStart = safeParseDate(sorted[sorted.length - 1].startDate)!;
  const today = safeParseDate(todayStr) ?? new Date();
  const rawCycleDay = differenceInCalendarDays(today, latestStart) + 1;
  const currentCycleDay = rawCycleDay >= 1 ? rawCycleDay : 1;

  // Next 3 estimated cycles
  const safeLuteal = Math.max(10, Math.min(16, lutealPhaseLength));
  const predictedPeriods: Array<{ start: string; end: string }> = [];
  const predictedOvulations: string[] = [];
  const predictedFertileWindows: Array<{ start: string; end: string }> = [];

  for (let n = 1; n <= 3; n++) {
    const pStart = addDays(latestStart, avgCycle * n);
    const pEnd = addDays(pStart, avgPeriod - 1);
    const ovu = subDays(pStart, safeLuteal);
    const fStart = subDays(ovu, 5);
    const fEnd = addDays(ovu, 1);

    predictedPeriods.push({ start: toISODate(pStart), end: toISODate(pEnd) });
    predictedOvulations.push(toISODate(ovu));
    predictedFertileWindows.push({ start: toISODate(fStart), end: toISODate(fEnd) });
  }

  // Also include the current cycle's estimated ovulation if applicable
  const currentCycleOvu = addDays(latestStart, avgCycle - safeLuteal);
  const currentFertileStart = subDays(currentCycleOvu, 5);
  const currentFertileEnd = addDays(currentCycleOvu, 1);

  const useCurrentOvu = differenceInCalendarDays(currentFertileEnd, today) >= -1;
  const ovulationEstimate = useCurrentOvu
    ? toISODate(currentCycleOvu)
    : predictedOvulations[0];
  const fertileWindowStart = useCurrentOvu
    ? toISODate(currentFertileStart)
    : predictedFertileWindows[0].start;
  const fertileWindowEnd = useCurrentOvu
    ? toISODate(currentFertileEnd)
    : predictedFertileWindows[0].end;

  if (useCurrentOvu) {
    predictedOvulations.unshift(toISODate(currentCycleOvu));
    predictedFertileWindows.unshift({
      start: toISODate(currentFertileStart),
      end: toISODate(currentFertileEnd),
    });
  }

  const nextPeriodStartDate = safeParseDate(predictedPeriods[0].start)!;
  const daysUntilNextPeriod = differenceInCalendarDays(nextPeriodStartDate, today);

  // Determine current phase estimate
  const estOvDay = Math.max(avgPeriod + 2, avgCycle - safeLuteal);
  let currentPhase: CyclePrediction['currentPhase'] = 'follicular';
  let currentPhaseLabel = 'Follicular phase';
  let currentPhaseNote = 'Energy often builds gradually as estrogen rises toward ovulation.';

  if (currentCycleDay <= avgPeriod) {
    currentPhase = 'menstrual';
    currentPhaseLabel = 'Menstrual phase';
    currentPhaseNote = 'Prioritize rest, gentle movement, hydration, and iron-rich meals as needed.';
  } else if (currentCycleDay >= estOvDay - 2 && currentCycleDay <= estOvDay + 1) {
    currentPhase = 'ovulation';
    currentPhaseLabel = 'Estimated fertile / ovulation window';
    currentPhaseNote = 'This estimate reflects typical cycle timing, not a confirmed ovulation event.';
  } else if (currentCycleDay > estOvDay + 1) {
    currentPhase = 'luteal';
    currentPhaseLabel = 'Luteal phase';
    currentPhaseNote = 'Progesterone typically peaks mid-phase; fatigue or mood shifts can be common.';
  }

  return {
    hasData: true,
    lastPeriodStart: sorted[sorted.length - 1].startDate,
    currentCycleDay,
    currentPhase,
    currentPhaseLabel,
    currentPhaseNote,
    averageCycleLength: avgCycle,
    averagePeriodLength: avgPeriod,
    cycleVariabilityDays: variability,
    shortestCycle,
    longestCycle,
    nextPeriodStart: predictedPeriods[0].start,
    nextPeriodEnd: predictedPeriods[0].end,
    daysUntilNextPeriod,
    ovulationEstimate,
    fertileWindowStart,
    fertileWindowEnd,
    predictedPeriods,
    predictedOvulations,
    predictedFertileWindows,
  };
}

export function derivePregnancyDates(params: {
  datingMethod: 'lmp' | 'edd' | 'conception';
  lmpDate?: string | null;
  estimatedDueDate?: string | null;
  conceptionDate?: string | null;
}): { lmpDate: string; estimatedDueDate: string; conceptionDate: string } {
  const today = new Date();
  if (params.datingMethod === 'edd' && params.estimatedDueDate) {
    const edd = safeParseDate(params.estimatedDueDate) ?? addDays(today, 180);
    const lmp = subDays(edd, 280);
    const conc = addDays(lmp, 14);
    return {
      lmpDate: toISODate(lmp),
      estimatedDueDate: toISODate(edd),
      conceptionDate: toISODate(conc),
    };
  }
  if (params.datingMethod === 'conception' && params.conceptionDate) {
    const conc = safeParseDate(params.conceptionDate) ?? today;
    const lmp = subDays(conc, 14);
    const edd = addDays(conc, 266);
    return {
      lmpDate: toISODate(lmp),
      estimatedDueDate: toISODate(edd),
      conceptionDate: toISODate(conc),
    };
  }
  // Default: LMP (Naegele's rule: +280 days)
  const lmp = safeParseDate(params.lmpDate) ?? subDays(today, 56);
  const edd = addDays(lmp, 280);
  const conc = addDays(lmp, 14);
  return {
    lmpDate: toISODate(lmp),
    estimatedDueDate: toISODate(edd),
    conceptionDate: toISODate(conc),
  };
}

export function calculatePregnancySummary(
  estimatedDueDate: string,
  lmpDate?: string | null,
  todayStr = todayISODate(),
): PregnancySummary {
  const today = safeParseDate(todayStr) ?? new Date();
  const edd = safeParseDate(estimatedDueDate) ?? addDays(today, 200);
  const lmp = safeParseDate(lmpDate) ?? subDays(edd, 280);
  const conception = addDays(lmp, 14);

  const rawDays = differenceInCalendarDays(today, lmp);
  const gestationalDays = Math.max(0, rawDays);
  const weeks = Math.floor(gestationalDays / 7);
  const days = gestationalDays % 7;
  const daysRemaining = differenceInCalendarDays(edd, today);
  const progressPercent = Math.max(0, Math.min(100, Math.round((gestationalDays / 280) * 100)));

  let trimester: 1 | 2 | 3 = 1;
  let trimesterLabel = 'First trimester';
  if (weeks >= 28) {
    trimester = 3;
    trimesterLabel = 'Third trimester';
  } else if (weeks >= 14) {
    trimester = 2;
    trimesterLabel = 'Second trimester';
  }

  return {
    estimatedDueDate: toISODate(edd),
    lmpDate: toISODate(lmp),
    conceptionEstimate: toISODate(conception),
    gestationalDays,
    weeks,
    days,
    displayLabel: `${weeks}w ${days}d`,
    trimester,
    trimesterLabel,
    daysRemaining,
    progressPercent,
    isPastDue: daysRemaining < 0,
  };
}

export function calculatePostpartumSummary(
  deliveryDate: string,
  todayStr = todayISODate(),
): PostpartumSummary {
  const today = safeParseDate(todayStr) ?? new Date();
  const delivered = safeParseDate(deliveryDate) ?? today;
  const daysPostpartum = Math.max(0, differenceInCalendarDays(today, delivered));
  const weeksPostpartum = Math.floor(daysPostpartum / 7);
  const monthsPostpartum = Math.floor(daysPostpartum / 30.4375);

  let stageLabel = 'Early recovery (Days 1–14)';
  let recoveryNote = 'Focus on gentle rest, hydration, bleeding monitoring, and support at home.';
  if (weeksPostpartum >= 24) {
    stageLabel = 'Extended postpartum (6+ months)';
    recoveryNote = 'Many parents continue navigating sleep shifts, pelvic health, and emotional well-being.';
  } else if (weeksPostpartum >= 6) {
    stageLabel = 'Ongoing recovery (6 weeks–6 months)';
    recoveryNote = 'Discuss gradually resuming exercise, pelvic floor rehab, and mood check-ins with your clinician.';
  } else if (daysPostpartum >= 14) {
    stageLabel = 'Fourth trimester healing (Weeks 2–6)';
    recoveryNote = 'Prepare questions for your standard 6-week postpartum visit and track persistent pain or sadness.';
  }

  return {
    deliveryDate: toISODate(delivered),
    daysPostpartum,
    weeksPostpartum,
    monthsPostpartum,
    stageLabel,
    recoveryNote,
  };
}
