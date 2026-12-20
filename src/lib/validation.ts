import { z } from 'zod';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format.');

const timeOfDay = z
  .string()
  .regex(/^\d{2}:\d{2}$/, 'Use HH:MM time format.');

export const healthModuleSchema = z.enum(['menstrual', 'pregnancy', 'postpartum']);

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  activeModule: healthModuleSchema.optional(),
  onboardingCompleted: z.boolean().optional(),
  averageCycleLength: z.coerce.number().int().min(20).max(45).optional(),
  averagePeriodLength: z.coerce.number().int().min(1).max(12).optional(),
  lutealPhaseLength: z.coerce.number().int().min(10).max(16).optional(),
  timezone: z.string().trim().min(1).max(60).optional(),
});

export const onboardingSchema = z.object({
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
  symptoms: z.array(z.string().trim().max(50)).max(25).default([]),
  moods: z.array(z.string().trim().max(40)).max(15).default([]),
  painLevel: z.coerce.number().int().min(0).max(10).nullable().optional(),
  energyLevel: z.coerce.number().int().min(1).max(5).nullable().optional(),
  sleepHours: z.coerce.number().min(0).max(24).nullable().optional(),
  basalTempC: z.coerce.number().min(34).max(41).nullable().optional(),
  cervicalMucus: z.string().trim().max(40).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const pregnancySchema = z.object({
  datingMethod: z.enum(['lmp', 'edd', 'conception']),
  lmpDate: isoDate.nullable().optional().or(z.literal('')),
  conceptionDate: isoDate.nullable().optional().or(z.literal('')),
  estimatedDueDate: isoDate.nullable().optional().or(z.literal('')),
  babyNickname: z.string().trim().max(60).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(['active', 'completed', 'ended']).optional(),
});

export const pregnancyMilestoneSchema = z.object({
  pregnancyId: z.coerce.number().int().positive(),
  title: z.string().trim().min(1).max(120),
  milestoneDate: isoDate,
  weekNumber: z.coerce.number().int().min(1).max(44).nullable().optional(),
  category: z.string().trim().max(40).default('personal'),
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
  deliveryDate: isoDate,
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
  durationMinutes: z.coerce.number().int().min(0).max(180).nullable().optional(),
  amountMl: z.coerce.number().int().min(0).max(1000).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const postpartumRecoverySchema = z.object({
  postpartumId: z.coerce.number().int().positive(),
  logDate: isoDate,
  bleedingLevel: z.string().trim().max(40).nullable().optional(),
  painLevel: z.coerce.number().int().min(0).max(10).nullable().optional(),
  moodRating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  energyLevel: z.coerce.number().int().min(1).max(5).nullable().optional(),
  sleepHours: z.coerce.number().min(0).max(24).nullable().optional(),
  physicalSymptoms: z.array(z.string().trim().max(50)).max(25).default([]),
  emotionalNotes: z.string().trim().max(2000).nullable().optional(),
  milestoneNote: z.string().trim().max(500).nullable().optional(),
});

export const appointmentSchema = z.object({
  module: z.enum(['menstrual', 'pregnancy', 'postpartum', 'general']).default('general'),
  title: z.string().trim().min(1).max(120),
  providerName: z.string().trim().max(100).nullable().optional(),
  location: z.string().trim().max(160).nullable().optional(),
  appointmentDate: isoDate,
  appointmentTime: timeOfDay.nullable().optional().or(z.literal('')),
  notes: z.string().trim().max(1000).nullable().optional(),
  completed: z.boolean().optional(),
});

export const reminderSchema = z.object({
  module: z.enum(['menstrual', 'pregnancy', 'postpartum', 'general']).default('general'),
  title: z.string().trim().min(1).max(120),
  reminderType: z.string().trim().max(40).default('custom'),
  timeOfDay,
  daysOfWeek: z.array(z.string().trim().max(12)).max(7).default(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
  enabled: z.boolean().default(true),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const journalEntrySchema = z.object({
  module: z.enum(['menstrual', 'pregnancy', 'postpartum', 'general']).default('general'),
  entryDate: isoDate,
  title: z.string().trim().min(1).max(140),
  content: z.string().trim().min(1).max(10000),
  mood: z.string().trim().max(40).nullable().optional(),
  tags: z.array(z.string().trim().max(30)).max(12).default([]),
});
