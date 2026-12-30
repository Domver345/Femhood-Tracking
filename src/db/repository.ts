import { differenceInCalendarDays } from 'date-fns';
import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  appointments,
  dailyLogs,
  feedingLogs,
  journalEntries,
  kickCountSessions,
  menstrualCycles,
  postpartumProfiles,
  postpartumRecoveryLogs,
  pregnancies,
  pregnancyMilestones,
  reminders,
  users,
} from './schema.ts';
import { derivePregnancyDates, safeParseDate } from '../lib/health-calculations.ts';

function wrapDbError(context: string, error: unknown): never {
  console.error(`Database error (${context}):`, error);
  throw new Error('Unable to complete database request. Please try again.', { cause: error });
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string | null) {
  try {
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing[0]) {
      if (existing[0].email !== email && email) {
        const updated = await db
          .update(users)
          .set({ email, updatedAt: new Date() })
          .where(eq(users.id, existing[0].id))
          .returning();
        return updated[0];
      }
      return existing[0];
    }

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName || null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    wrapDbError('getOrCreateUser', error);
  }
}

export async function recalculateUserCycles(userId: number) {
  try {
    const rows = await db
      .select()
      .from(menstrualCycles)
      .where(eq(menstrualCycles.userId, userId))
      .orderBy(asc(menstrualCycles.startDate));

    for (let i = 0; i < rows.length; i++) {
      const current = rows[i];
      const next = rows[i + 1];
      let periodLengthDays: number | null = null;
      if (current.endDate) {
        const s = safeParseDate(current.startDate);
        const e = safeParseDate(current.endDate);
        if (s && e) {
          const d = differenceInCalendarDays(e, s) + 1;
          periodLengthDays = d >= 1 && d <= 20 ? d : null;
        }
      }
      let cycleLengthDays: number | null = null;
      if (next) {
        const s1 = safeParseDate(current.startDate);
        const s2 = safeParseDate(next.startDate);
        if (s1 && s2) {
          const d = differenceInCalendarDays(s2, s1);
          cycleLengthDays = d >= 1 && d <= 120 ? d : null;
        }
      }
      if (current.periodLengthDays !== periodLengthDays || current.cycleLengthDays !== cycleLengthDays) {
        await db
          .update(menstrualCycles)
          .set({ periodLengthDays, cycleLengthDays })
          .where(and(eq(menstrualCycles.id, current.id), eq(menstrualCycles.userId, userId)));
      }
    }
  } catch (error) {
    wrapDbError('recalculateUserCycles', error);
  }
}

export async function getBootstrapData(userId: number) {
  try {
    const [
      userRows,
      cyclesRows,
      dailyLogRows,
      pregnancyRows,
      milestoneRows,
      kickRows,
      postpartumRows,
      feedingRows,
      recoveryRows,
      appointmentRows,
      reminderRows,
      journalRows,
    ] = await Promise.all([
      db.select().from(users).where(eq(users.id, userId)).limit(1),
      db
        .select()
        .from(menstrualCycles)
        .where(eq(menstrualCycles.userId, userId))
        .orderBy(desc(menstrualCycles.startDate)),
      db
        .select()
        .from(dailyLogs)
        .where(eq(dailyLogs.userId, userId))
        .orderBy(desc(dailyLogs.logDate)),
      db
        .select()
        .from(pregnancies)
        .where(eq(pregnancies.userId, userId))
        .orderBy(desc(pregnancies.createdAt)),
      db
        .select()
        .from(pregnancyMilestones)
        .where(eq(pregnancyMilestones.userId, userId))
        .orderBy(asc(pregnancyMilestones.milestoneDate)),
      db
        .select()
        .from(kickCountSessions)
        .where(eq(kickCountSessions.userId, userId))
        .orderBy(desc(kickCountSessions.sessionDate), desc(kickCountSessions.createdAt)),
      db
        .select()
        .from(postpartumProfiles)
        .where(eq(postpartumProfiles.userId, userId))
        .orderBy(desc(postpartumProfiles.deliveryDate)),
      db
        .select()
        .from(feedingLogs)
        .where(eq(feedingLogs.userId, userId))
        .orderBy(desc(feedingLogs.loggedAt)),
      db
        .select()
        .from(postpartumRecoveryLogs)
        .where(eq(postpartumRecoveryLogs.userId, userId))
        .orderBy(desc(postpartumRecoveryLogs.logDate)),
      db
        .select()
        .from(appointments)
        .where(eq(appointments.userId, userId))
        .orderBy(asc(appointments.appointmentDate)),
      db
        .select()
        .from(reminders)
        .where(eq(reminders.userId, userId))
        .orderBy(asc(reminders.timeOfDay)),
      db
        .select()
        .from(journalEntries)
        .where(eq(journalEntries.userId, userId))
        .orderBy(desc(journalEntries.entryDate), desc(journalEntries.createdAt)),
    ]);

    return {
      user: userRows[0],
      cycles: cyclesRows,
      dailyLogs: dailyLogRows,
      pregnancies: pregnancyRows,
      pregnancyMilestones: milestoneRows,
      kickCountSessions: kickRows,
      postpartumProfiles: postpartumRows,
      feedingLogs: feedingRows,
      postpartumRecoveryLogs: recoveryRows,
      appointments: appointmentRows,
      reminders: reminderRows,
      journalEntries: journalRows,
    };
  } catch (error) {
    wrapDbError('getBootstrapData', error);
  }
}

export async function completeUserOnboarding(
  userId: number,
  input: {
    displayName: string;
    activeModule: 'menstrual' | 'pregnancy' | 'postpartum';
    averageCycleLength: number;
    averagePeriodLength: number;
    lastPeriodStart?: string;
    pregnancyDatingMethod?: 'lmp' | 'edd' | 'conception';
    pregnancyDate?: string;
    babyNickname?: string;
    deliveryDate?: string;
    deliveryType?: 'vaginal' | 'cesarean' | 'assisted';
    babyName?: string;
  },
) {
  try {
    let createdCycle = false;

    await db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({
          displayName: input.displayName,
          activeModule: input.activeModule,
          averageCycleLength: input.averageCycleLength,
          averagePeriodLength: input.averagePeriodLength,
          onboardingCompleted: true,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));

      if (input.lastPeriodStart) {
        const existing = await tx
          .select()
          .from(menstrualCycles)
          .where(
            and(
              eq(menstrualCycles.userId, userId),
              eq(menstrualCycles.startDate, input.lastPeriodStart),
            ),
          )
          .limit(1);
        if (!existing[0]) {
          await tx.insert(menstrualCycles).values({
            userId,
            startDate: input.lastPeriodStart,
            notes: 'Initial cycle logged during onboarding',
          });
          createdCycle = true;
        }
      }

      if (input.activeModule === 'pregnancy' && input.pregnancyDate) {
        const method = input.pregnancyDatingMethod ?? 'lmp';
        const dates = derivePregnancyDates({
          datingMethod: method,
          lmpDate: method === 'lmp' ? input.pregnancyDate : undefined,
          estimatedDueDate: method === 'edd' ? input.pregnancyDate : undefined,
          conceptionDate: method === 'conception' ? input.pregnancyDate : undefined,
        });

        await tx
          .update(pregnancies)
          .set({ status: 'completed', updatedAt: new Date() })
          .where(and(eq(pregnancies.userId, userId), eq(pregnancies.status, 'active')));

        await tx.insert(pregnancies).values({
          userId,
          status: 'active',
          datingMethod: method,
          lmpDate: dates.lmpDate,
          conceptionDate: dates.conceptionDate,
          estimatedDueDate: dates.estimatedDueDate,
          babyNickname: input.babyNickname || null,
        });
      }

      if (input.activeModule === 'postpartum' && input.deliveryDate) {
        await tx
          .update(postpartumProfiles)
          .set({ status: 'archived', updatedAt: new Date() })
          .where(and(eq(postpartumProfiles.userId, userId), eq(postpartumProfiles.status, 'active')));

        await tx.insert(postpartumProfiles).values({
          userId,
          deliveryDate: input.deliveryDate,
          deliveryType: input.deliveryType ?? 'vaginal',
          babyName: input.babyName || null,
          status: 'active',
        });
      }
    });

    if (createdCycle) {
      await recalculateUserCycles(userId);
    }

    return await getBootstrapData(userId);
  } catch (error) {
    wrapDbError('completeUserOnboarding', error);
  }
}

export async function deleteUserAccount(userId: number) {
  try {
    await db.delete(users).where(eq(users.id, userId));
  } catch (error) {
    wrapDbError('deleteUserAccount', error);
  }
}
