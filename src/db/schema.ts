import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    displayName: text('display_name'),
    activeModule: text('active_module').notNull().default('menstrual'),
    onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
    averageCycleLength: integer('average_cycle_length').notNull().default(28),
    averagePeriodLength: integer('average_period_length').notNull().default(5),
    lutealPhaseLength: integer('luteal_phase_length').notNull().default(14),
    timezone: text('timezone').notNull().default('UTC'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('users_uid_idx').on(table.uid)],
);

export const menstrualCycles = pgTable(
  'menstrual_cycles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    startDate: text('start_date').notNull(), // YYYY-MM-DD
    endDate: text('end_date'), // YYYY-MM-DD (end of period bleeding)
    cycleLengthDays: integer('cycle_length_days'),
    periodLengthDays: integer('period_length_days'),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('menstrual_cycles_user_start_idx').on(table.userId, table.startDate)],
);

export const dailyLogs = pgTable(
  'daily_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    logDate: text('log_date').notNull(), // YYYY-MM-DD
    module: text('module').notNull().default('menstrual'),
    flowLevel: text('flow_level').notNull().default('none'),
    symptoms: jsonb('symptoms').$type<string[]>().notNull().default([]),
    moods: jsonb('moods').$type<string[]>().notNull().default([]),
    painLevel: integer('pain_level'),
    energyLevel: integer('energy_level'),
    sleepHours: real('sleep_hours'),
    basalTempC: real('basal_temp_c'),
    cervicalMucus: text('cervical_mucus'),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('daily_logs_user_date_idx').on(table.userId, table.logDate)],
);

export const pregnancies = pgTable(
  'pregnancies',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    status: text('status').notNull().default('active'), // active | completed | ended
    datingMethod: text('dating_method').notNull().default('lmp'), // lmp | edd | conception
    lmpDate: text('lmp_date'),
    conceptionDate: text('conception_date'),
    estimatedDueDate: text('estimated_due_date').notNull(),
    babyNickname: text('baby_nickname'),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('pregnancies_user_status_idx').on(table.userId, table.status)],
);

export const pregnancyMilestones = pgTable(
  'pregnancy_milestones',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    pregnancyId: integer('pregnancy_id')
      .references(() => pregnancies.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    milestoneDate: text('milestone_date').notNull(),
    weekNumber: integer('week_number'),
    category: text('category').notNull().default('personal'),
    notes: text('notes'),
    completed: boolean('completed').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('pregnancy_milestones_user_preg_idx').on(table.userId, table.pregnancyId)],
);

export const kickCountSessions = pgTable(
  'kick_count_sessions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    pregnancyId: integer('pregnancy_id')
      .references(() => pregnancies.id, { onDelete: 'cascade' })
      .notNull(),
    sessionDate: text('session_date').notNull(),
    startTime: text('start_time').notNull(),
    durationMinutes: integer('duration_minutes').notNull(),
    kickCount: integer('kick_count').notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('kick_count_sessions_user_date_idx').on(table.userId, table.sessionDate)],
);

export const postpartumProfiles = pgTable(
  'postpartum_profiles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    deliveryDate: text('delivery_date').notNull(),
    deliveryType: text('delivery_type').notNull().default('vaginal'),
    babyName: text('baby_name'),
    status: text('status').notNull().default('active'),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('postpartum_profiles_user_status_idx').on(table.userId, table.status)],
);

export const feedingLogs = pgTable(
  'feeding_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    postpartumId: integer('postpartum_id')
      .references(() => postpartumProfiles.id, { onDelete: 'cascade' })
      .notNull(),
    loggedAt: timestamp('logged_at').defaultNow().notNull(),
    logDate: text('log_date').notNull(),
    feedingType: text('feeding_type').notNull(),
    durationMinutes: integer('duration_minutes'),
    amountMl: integer('amount_ml'),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('feeding_logs_user_date_idx').on(table.userId, table.logDate)],
);

export const postpartumRecoveryLogs = pgTable(
  'postpartum_recovery_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    postpartumId: integer('postpartum_id')
      .references(() => postpartumProfiles.id, { onDelete: 'cascade' })
      .notNull(),
    logDate: text('log_date').notNull(),
    bleedingLevel: text('bleeding_level'),
    painLevel: integer('pain_level'),
    moodRating: integer('mood_rating'),
    energyLevel: integer('energy_level'),
    sleepHours: real('sleep_hours'),
    physicalSymptoms: jsonb('physical_symptoms').$type<string[]>().notNull().default([]),
    emotionalNotes: text('emotional_notes'),
    milestoneNote: text('milestone_note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('postpartum_recovery_user_profile_date_idx').on(
      table.userId,
      table.postpartumId,
      table.logDate,
    ),
  ],
);

export const appointments = pgTable(
  'appointments',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    module: text('module').notNull().default('general'),
    title: text('title').notNull(),
    providerName: text('provider_name'),
    location: text('location'),
    appointmentDate: text('appointment_date').notNull(),
    appointmentTime: text('appointment_time'),
    notes: text('notes'),
    completed: boolean('completed').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('appointments_user_date_idx').on(table.userId, table.appointmentDate)],
);

export const reminders = pgTable(
  'reminders',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    module: text('module').notNull().default('general'),
    title: text('title').notNull(),
    reminderType: text('reminder_type').notNull().default('custom'),
    timeOfDay: text('time_of_day').notNull(), // HH:mm
    daysOfWeek: jsonb('days_of_week').$type<string[]>().notNull().default([]),
    enabled: boolean('enabled').notNull().default(true),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('reminders_user_idx').on(table.userId)],
);

export const journalEntries = pgTable(
  'journal_entries',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    module: text('module').notNull().default('general'),
    entryDate: text('entry_date').notNull(),
    title: text('title').notNull(),
    content: text('content').notNull(),
    mood: text('mood'),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('journal_entries_user_date_idx').on(table.userId, table.entryDate)],
);

export const usersRelations = relations(users, ({ many }) => ({
  menstrualCycles: many(menstrualCycles),
  dailyLogs: many(dailyLogs),
  pregnancies: many(pregnancies),
  postpartumProfiles: many(postpartumProfiles),
  appointments: many(appointments),
  reminders: many(reminders),
  journalEntries: many(journalEntries),
}));

export const pregnanciesRelations = relations(pregnancies, ({ one, many }) => ({
  user: one(users, { fields: [pregnancies.userId], references: [users.id] }),
  milestones: many(pregnancyMilestones),
  kickCountSessions: many(kickCountSessions),
}));

export const postpartumProfilesRelations = relations(postpartumProfiles, ({ one, many }) => ({
  user: one(users, { fields: [postpartumProfiles.userId], references: [users.id] }),
  feedingLogs: many(feedingLogs),
  recoveryLogs: many(postpartumRecoveryLogs),
}));
