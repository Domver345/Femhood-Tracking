import type { HealthModule } from './health-calculations.ts';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  activeModule: HealthModule;
  onboardingCompleted: boolean;
  averageCycleLength: number;
  averagePeriodLength: number;
  lutealPhaseLength: number;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface MenstrualCycle {
  id: number;
  userId: number;
  startDate: string;
  endDate: string | null;
  cycleLengthDays: number | null;
  periodLengthDays: number | null;
  notes: string | null;
  createdAt: string;
}

export interface DailyLog {
  id: number;
  userId: number;
  logDate: string;
  module: string;
  flowLevel: 'none' | 'spotting' | 'light' | 'medium' | 'heavy';
  symptoms: string[];
  moods: string[];
  painLevel: number | null;
  energyLevel: number | null;
  sleepHours: number | null;
  basalTempC: number | null;
  cervicalMucus: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PregnancyRecord {
  id: number;
  userId: number;
  status: 'active' | 'completed' | 'ended';
  datingMethod: 'lmp' | 'edd' | 'conception';
  lmpDate: string | null;
  conceptionDate: string | null;
  estimatedDueDate: string;
  babyNickname: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PregnancyMilestone {
  id: number;
  userId: number;
  pregnancyId: number;
  title: string;
  milestoneDate: string;
  weekNumber: number | null;
  category: string;
  notes: string | null;
  completed: boolean;
  createdAt: string;
}

export interface KickCountSession {
  id: number;
  userId: number;
  pregnancyId: number;
  sessionDate: string;
  startTime: string;
  durationMinutes: number;
  kickCount: number;
  notes: string | null;
  createdAt: string;
}

export interface PostpartumProfile {
  id: number;
  userId: number;
  deliveryDate: string;
  deliveryType: 'vaginal' | 'cesarean' | 'assisted';
  babyName: string | null;
  status: 'active' | 'archived';
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FeedingLog {
  id: number;
  userId: number;
  postpartumId: number;
  loggedAt: string;
  logDate: string;
  feedingType:
    | 'breast_left'
    | 'breast_right'
    | 'breast_both'
    | 'bottle_formula'
    | 'bottle_expressed'
    | 'solids';
  durationMinutes: number | null;
  amountMl: number | null;
  notes: string | null;
  createdAt: string;
}

export interface PostpartumRecoveryLog {
  id: number;
  userId: number;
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
  createdAt: string;
}

export interface Appointment {
  id: number;
  userId: number;
  module: string;
  title: string;
  providerName: string | null;
  location: string | null;
  appointmentDate: string;
  appointmentTime: string | null;
  notes: string | null;
  completed: boolean;
  createdAt: string;
}

export interface Reminder {
  id: number;
  userId: number;
  module: string;
  title: string;
  reminderType: string;
  timeOfDay: string;
  daysOfWeek: string[];
  enabled: boolean;
  notes: string | null;
  createdAt: string;
}

export interface JournalEntry {
  id: number;
  userId: number;
  module: string;
  entryDate: string;
  title: string;
  content: string;
  mood: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface BootstrapPayload {
  user: UserProfile;
  cycles: MenstrualCycle[];
  dailyLogs: DailyLog[];
  pregnancies: PregnancyRecord[];
  pregnancyMilestones: PregnancyMilestone[];
  kickCountSessions: KickCountSession[];
  postpartumProfiles: PostpartumProfile[];
  feedingLogs: FeedingLog[];
  postpartumRecoveryLogs: PostpartumRecoveryLog[];
  appointments: Appointment[];
  reminders: Reminder[];
  journalEntries: JournalEntry[];
}
