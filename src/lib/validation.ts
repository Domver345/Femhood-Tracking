import { z } from 'zod';

function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isNotFutureDate(value: string): boolean {
  // Allow +1 day buffer so users in UTC+ timezones can log their local "today"
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return value <= tomorrow;
}

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format.')
  .refine(isValidCalendarDate, 'Please enter a valid calendar date.');

const timeOfDay = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a valid 24-hour HH:MM time.');

const optionalNullableNumber = (schema: z.ZodType<number>) =>
  z.preprocess((val) => {
    if (val === '' || val === null || val === undefined) return null;
    if (typeof val === 'number' && Number.isNaN(val)) return null;
    return val;
  }, schema.nullable().optional());

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const weekdaySchema = z.enum(WEEKDAYS);

export const healthModuleSchema = z.enum(['menstrual', 'pregnancy', 'postpartum']);

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1, 'Name cannot be empty.').max(80).optional(),
  activeModule: healthModuleSchema.optional(),
  onboardingCompleted: z.boolean().optional(),
  averageCycleLength: z.coerce.number().int().min(20).max(45).optional(),
  averagePeriodLength: z.coerce.number().int().min(1).max(12).optional(),
  lutealPhaseLength: z.coerce.number().int().min(10).max(16).optional(),
  timezone: z.string().trim().min(1).max(60).optional(),
});

export const onboardingSchema = z
  .object({
    displayName: z.string().trim().min(1, 'Please enter your name').max(80),
    activeModule: healthModuleSchema,
    averageCycleLength: z.coerce.number().int().min(20).max(45).default(28),
    averagePeriodLength: z.coerce.number().int().min(1).max(12).default(5),
    lastPeriodStart: isoDate.optional().or(z.literal('')),
    pregnancyDatingMethod: z.enum(['lmp', 'edd', 'conception']).optional(),
    pregnancyDate: isoDate.optional().or(z.literal('')),
    babyNickname: z.string().trim().max(60).optional(),
    deliveryDate: isoDate.optional().or(z.literal('')),
    deliveryType: z.enum(['vaginal', 'cesarean', 'assisted']).optional(),
    babyName: z.string().trim().max(60).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.lastPeriodStart && !isNotFutureDate(data.lastPeriodStart)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lastPeriodStart'],
        message: 'Last period start date cannot be in the future.',
      });
    }
    if (data.deliveryDate && !isNotFutureDate(data.deliveryDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['deliveryDate'],
        message: 'Delivery date cannot be in the future.',
      });
    }
  });

export const cycleSchema = z.object({
  startDate: isoDate,
  endDate: isoDate.nullable().optional().or(z.literal('')),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const dailyLogSchema = z.object({
  logDate: isoDate,
  module: z.enum(['menstrual', 'pregnancy', 'postpartum', 'general']).default('menstrual'),
  flowLevel: z.enum(['none', 'spotting', 'light', 'medium', 'heavy']).default('none'),
  symptoms: z.array(z.string().trim().min(1).max(50)).max(25).default([]),
  moods: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  painLevel: optionalNullableNumber(z.coerce.number().int().min(0).max(10)),
  energyLevel: optionalNullableNumber(z.coerce.number().int().min(1).max(5)),
  sleepHours: optionalNullableNumber(z.coerce.number().min(0).max(24)),
  basalTempC: optionalNullableNumber(z.coerce.number().min(34).max(41)),
  cervicalMucus: z.string().trim().max(40).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

const pregnancyBaseObject = z.object({
  datingMethod: z.enum(['lmp', 'edd', 'conception']),
  lmpDate: isoDate.nullable().optional().or(z.literal('')),
  conceptionDate: isoDate.nullable().optional().or(z.literal('')),
  estimatedDueDate: isoDate.nullable().optional().or(z.literal('')),
  babyNickname: z.string().trim().max(60).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(['active', 'completed', 'ended']).optional(),
});

export const pregnancySchema = pregnancyBaseObject.superRefine((data, ctx) => {
  if (data.datingMethod === 'lmp' && !data.lmpDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['lmpDate'],
      message: 'Please provide your last menstrual period date.',
    });
  }
  if (data.datingMethod === 'edd' && !data.estimatedDueDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['estimatedDueDate'],
      message: 'Please provide your estimated due date.',
    });
  }
  if (data.datingMethod === 'conception' && !data.conceptionDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['conceptionDate'],
      message: 'Please provide the conception date.',
    });
  }
});

export const pregnancyPatchSchema = pregnancyBaseObject.partial();

export const pregnancyMilestoneSchema = z.object({
  pregnancyId: z.coerce.number().int().positive(),
  title: z.string().trim().min(1, 'Please enter a milestone title.').max(120),
  milestoneDate: isoDate,
  weekNumber: optionalNullableNumber(z.coerce.number().int().min(1).max(44)),
  category: z.string().trim().min(1).max(40).default('personal'),
  notes: z.string().trim().max(1000).nullable().optional(),
  completed: z.boolean().optional(),
});

export const kickCountSchema = z.object({
  pregnancyId: z.coerce.number().int().positive(),
  sessionDate: isoDate,
  startTime: timeOfDay,
  durationMinutes: z.coerce.number().int().min(1).max(240),
  kickCount: z.coerce.number().int().min(0).max(200),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const postpartumProfileSchema = z.object({
  deliveryDate: isoDate.refine(isNotFutureDate, 'Delivery date cannot be in the future.'),
  deliveryType: z.enum(['vaginal', 'cesarean', 'assisted']).default('vaginal'),
  babyName: z.string().trim().max(60).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(['active', 'archived']).optional(),
});

export const feedingLogSchema = z.object({
  postpartumId: z.coerce.number().int().positive(),
  logDate: isoDate,
  loggedAt: z.string().datetime().optional(),
  feedingType: z.enum([
    'breast_left',
    'breast_right',
    'breast_both',
    'bottle_formula',
    'bottle_expressed',
    'solids',
  ]),
  durationMinutes: optionalNullableNumber(z.coerce.number().int().min(0).max(180)),
  amountMl: optionalNullableNumber(z.coerce.number().int().min(0).max(1000)),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const postpartumRecoverySchema = z.object({
  postpartumId: z.coerce.number().int().positive(),
  logDate: isoDate,
  bleedingLevel: z.string().trim().max(40).nullable().optional(),
  painLevel: optionalNullableNumber(z.coerce.number().int().min(0).max(10)),
  moodRating: optionalNullableNumber(z.coerce.number().int().min(1).max(5)),
  energyLevel: optionalNullableNumber(z.coerce.number().int().min(1).max(5)),
  sleepHours: optionalNullableNumber(z.coerce.number().min(0).max(24)),
  physicalSymptoms: z.array(z.string().trim().min(1).max(50)).max(25).default([]),
  emotionalNotes: z.string().trim().max(2000).nullable().optional(),
  milestoneNote: z.string().trim().max(500).nullable().optional(),
});

export const appointmentSchema = z.object({
  module: z.enum(['menstrual', 'pregnancy', 'postpartum', 'general']).default('general'),
  title: z.string().trim().min(1, 'Please enter an appointment title.').max(120),
  providerName: z.string().trim().max(100).nullable().optional(),
  location: z.string().trim().max(160).nullable().optional(),
  appointmentDate: isoDate,
  appointmentTime: timeOfDay.nullable().optional().or(z.literal('')),
  notes: z.string().trim().max(1000).nullable().optional(),
  completed: z.boolean().optional(),
});

export const reminderSchema = z.object({
  module: z.enum(['menstrual', 'pregnancy', 'postpartum', 'general']).default('general'),
  title: z.string().trim().min(1, 'Please enter a reminder title.').max(120),
  reminderType: z.string().trim().min(1).max(40).default('custom'),
  timeOfDay,
  daysOfWeek: z
    .array(weekdaySchema)
    .min(1, 'Select at least one day of the week.')
    .max(7)
    .default([...WEEKDAYS]),
  enabled: z.boolean().default(true),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const journalEntrySchema = z.object({
  module: z.enum(['menstrual', 'pregnancy', 'postpartum', 'general']).default('general'),
  entryDate: isoDate,
  title: z.string().trim().min(1, 'Please enter a title.').max(140),
  content: z.string().trim().min(1, 'Please write your reflection.').max(10000),
  mood: z.string().trim().max(40).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(12).default([]),
});

