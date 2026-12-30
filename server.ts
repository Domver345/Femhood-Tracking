import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import { and, eq, ne } from 'drizzle-orm';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  completeUserOnboarding,
  deleteUserAccount,
  getBootstrapData,
  getOrCreateUser,
  recalculateUserCycles,
} from './src/db/repository.ts';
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
} from './src/db/schema.ts';
import { derivePregnancyDates } from './src/lib/health-calculations.ts';
import {
  appointmentSchema,
  cycleSchema,
  dailyLogSchema,
  feedingLogSchema,
  journalEntrySchema,
  kickCountSchema,
  onboardingSchema,
  postpartumProfileSchema,
  postpartumRecoverySchema,
  pregnancyMilestoneSchema,
  pregnancyPatchSchema,
  pregnancySchema,
  reminderSchema,
  updateProfileSchema,
} from './src/lib/validation.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Return clean JSON 400 on malformed JSON bodies
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (err && typeof err === 'object' && 'status' in err && (err as { status?: number }).status === 400) {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }
  next(err);
});

// Security headers suitable for embedded preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

async function resolveUser(req: AuthRequest) {
  const uid = req.user!.uid;
  const email = req.user!.email ?? '';
  const name = typeof req.user!.name === 'string' ? req.user!.name : null;
  return await getOrCreateUser(uid, email, name);
}

function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function handleError(res: Response, label: string, error: unknown) {
  console.error(`[API] ${label}:`, error);
  res.status(500).json({ error: 'Something went wrong while saving your data. Please try again.' });
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Bootstrap entire authenticated user workspace
app.get('/api/bootstrap', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await resolveUser(req);
    const data = await getBootstrapData(user.id);
    res.json(data);
  } catch (error) {
    handleError(res, 'GET /api/bootstrap', error);
  }
});

// Onboarding
app.post('/api/onboarding', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = onboardingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid onboarding details.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const data = await completeUserOnboarding(user.id, parsed.data);
    res.json(data);
  } catch (error) {
    handleError(res, 'POST /api/onboarding', error);
  }
});

// Profile update
app.patch('/api/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile update.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [updated] = await db
      .update(users)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(users.id, user.id))
      .returning();
    res.json({ user: updated });
  } catch (error) {
    handleError(res, 'PATCH /api/profile', error);
  }
});

// Export all authenticated user records as JSON
app.get('/api/account/export', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await resolveUser(req);
    const data = await getBootstrapData(user.id);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="womens-health-companion-export.json"');
    res.send(
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          application: "Women's Health Companion",
          ...data,
        },
        null,
        2,
      ),
    );
  } catch (error) {
    handleError(res, 'GET /api/account/export', error);
  }
});

// Permanently delete all authenticated user records
app.delete('/api/account', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await resolveUser(req);
    await deleteUserAccount(user.id);
    res.json({ deleted: true });
  } catch (error) {
    handleError(res, 'DELETE /api/account', error);
  }
});

// --- MENSTRUAL CYCLES ---
app.post('/api/cycles', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = cycleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid cycle details.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const endDate = parsed.data.endDate || null;
    if (endDate && endDate < parsed.data.startDate) {
      res.status(400).json({ error: 'End date cannot be earlier than start date.' });
      return;
    }
    const [duplicate] = await db
      .select({ id: menstrualCycles.id })
      .from(menstrualCycles)
      .where(and(eq(menstrualCycles.userId, user.id), eq(menstrualCycles.startDate, parsed.data.startDate)))
      .limit(1);
    if (duplicate) {
      res.status(409).json({ error: 'A period with this start date is already logged. Edit the existing record instead.' });
      return;
    }
    const [created] = await db
      .insert(menstrualCycles)
      .values({
        userId: user.id,
        startDate: parsed.data.startDate,
        endDate,
        notes: parsed.data.notes || null,
      })
      .returning();
    await recalculateUserCycles(user.id);
    const [refreshed] = await db
      .select()
      .from(menstrualCycles)
      .where(and(eq(menstrualCycles.id, created.id), eq(menstrualCycles.userId, user.id)));
    res.status(201).json({ cycle: refreshed ?? created });
  } catch (error) {
    handleError(res, 'POST /api/cycles', error);
  }
});

app.patch('/api/cycles/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid cycle ID.' });
    return;
  }
  const parsed = cycleSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid cycle details.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [existing] = await db
      .select()
      .from(menstrualCycles)
      .where(and(eq(menstrualCycles.id, id), eq(menstrualCycles.userId, user.id)))
      .limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Cycle record not found.' });
      return;
    }

    const nextStart = parsed.data.startDate ?? existing.startDate;
    const nextEnd = parsed.data.endDate !== undefined ? parsed.data.endDate || null : existing.endDate;
    if (nextEnd && nextEnd < nextStart) {
      res.status(400).json({ error: 'End date cannot be earlier than start date.' });
      return;
    }

    if (parsed.data.startDate && parsed.data.startDate !== existing.startDate) {
      const [duplicate] = await db
        .select({ id: menstrualCycles.id })
        .from(menstrualCycles)
        .where(
          and(
            eq(menstrualCycles.userId, user.id),
            eq(menstrualCycles.startDate, parsed.data.startDate),
            ne(menstrualCycles.id, id),
          ),
        )
        .limit(1);
      if (duplicate) {
        res.status(409).json({ error: 'Another cycle record already uses this start date.' });
        return;
      }
    }

    const updateData: Partial<typeof menstrualCycles.$inferInsert> = {};
    if (parsed.data.startDate !== undefined) updateData.startDate = parsed.data.startDate;
    if (parsed.data.endDate !== undefined) updateData.endDate = parsed.data.endDate || null;
    if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes || null;

    if (Object.keys(updateData).length === 0) {
      res.json({ cycle: existing });
      return;
    }

    await db
      .update(menstrualCycles)
      .set(updateData)
      .where(and(eq(menstrualCycles.id, id), eq(menstrualCycles.userId, user.id)));

    await recalculateUserCycles(user.id);
    const [refreshed] = await db
      .select()
      .from(menstrualCycles)
      .where(and(eq(menstrualCycles.id, id), eq(menstrualCycles.userId, user.id)))
      .limit(1);

    res.json({ cycle: refreshed ?? existing });
  } catch (error) {
    handleError(res, 'PATCH /api/cycles/:id', error);
  }
});

app.delete('/api/cycles/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid cycle ID.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const deleted = await db
      .delete(menstrualCycles)
      .where(and(eq(menstrualCycles.id, id), eq(menstrualCycles.userId, user.id)))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Cycle record not found.' });
      return;
    }
    await recalculateUserCycles(user.id);
    res.json({ deleted: true });
  } catch (error) {
    handleError(res, 'DELETE /api/cycles/:id', error);
  }
});

// --- DAILY LOGS (UPSERT BY USER + DATE) ---
app.post('/api/daily-logs', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = dailyLogSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid daily log.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const values = {
      userId: user.id,
      logDate: parsed.data.logDate,
      module: parsed.data.module,
      flowLevel: parsed.data.flowLevel,
      symptoms: parsed.data.symptoms,
      moods: parsed.data.moods,
      painLevel: parsed.data.painLevel ?? null,
      energyLevel: parsed.data.energyLevel ?? null,
      sleepHours: parsed.data.sleepHours ?? null,
      basalTempC: parsed.data.basalTempC ?? null,
      cervicalMucus: parsed.data.cervicalMucus || null,
      notes: parsed.data.notes || null,
      updatedAt: new Date(),
    };
    const [saved] = await db
      .insert(dailyLogs)
      .values(values)
      .onConflictDoUpdate({
        target: [dailyLogs.userId, dailyLogs.logDate],
        set: {
          module: values.module,
          flowLevel: values.flowLevel,
          symptoms: values.symptoms,
          moods: values.moods,
          painLevel: values.painLevel,
          energyLevel: values.energyLevel,
          sleepHours: values.sleepHours,
          basalTempC: values.basalTempC,
          cervicalMucus: values.cervicalMucus,
          notes: values.notes,
          updatedAt: new Date(),
        },
      })
      .returning();
    res.json({ dailyLog: saved });
  } catch (error) {
    handleError(res, 'POST /api/daily-logs', error);
  }
});

app.delete('/api/daily-logs/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid log ID.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const deleted = await db
      .delete(dailyLogs)
      .where(and(eq(dailyLogs.id, id), eq(dailyLogs.userId, user.id)))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Daily log not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    handleError(res, 'DELETE /api/daily-logs/:id', error);
  }
});

// --- PREGNANCIES ---
app.post('/api/pregnancies', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = pregnancySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid pregnancy details.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const dates = derivePregnancyDates({
      datingMethod: parsed.data.datingMethod,
      lmpDate: parsed.data.lmpDate || undefined,
      estimatedDueDate: parsed.data.estimatedDueDate || undefined,
      conceptionDate: parsed.data.conceptionDate || undefined,
    });

    const created = await db.transaction(async (tx) => {
      await tx
        .update(pregnancies)
        .set({ status: 'completed', updatedAt: new Date() })
        .where(and(eq(pregnancies.userId, user.id), eq(pregnancies.status, 'active')));

      const [row] = await tx
        .insert(pregnancies)
        .values({
          userId: user.id,
          status: 'active',
          datingMethod: parsed.data.datingMethod,
          lmpDate: dates.lmpDate,
          conceptionDate: dates.conceptionDate,
          estimatedDueDate: dates.estimatedDueDate,
          babyNickname: parsed.data.babyNickname || null,
          notes: parsed.data.notes || null,
        })
        .returning();
      return row;
    });
    res.status(201).json({ pregnancy: created });
  } catch (error) {
    handleError(res, 'POST /api/pregnancies', error);
  }
});

app.patch('/api/pregnancies/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid pregnancy ID.' });
    return;
  }
  const parsed = pregnancyPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid update.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [existing] = await db
      .select()
      .from(pregnancies)
      .where(and(eq(pregnancies.id, id), eq(pregnancies.userId, user.id)))
      .limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Pregnancy record not found.' });
      return;
    }

    const updateData: Partial<typeof pregnancies.$inferInsert> = { updatedAt: new Date() };
    if (parsed.data.status) updateData.status = parsed.data.status;
    if (parsed.data.babyNickname !== undefined) updateData.babyNickname = parsed.data.babyNickname || null;
    if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes || null;

    const touchingDating =
      parsed.data.datingMethod !== undefined ||
      parsed.data.lmpDate !== undefined ||
      parsed.data.estimatedDueDate !== undefined ||
      parsed.data.conceptionDate !== undefined;

    if (touchingDating) {
      const method = parsed.data.datingMethod ?? (existing.datingMethod as 'lmp' | 'edd' | 'conception');
      const lmpDate = parsed.data.lmpDate !== undefined ? parsed.data.lmpDate || undefined : existing.lmpDate || undefined;
      const eddDate =
        parsed.data.estimatedDueDate !== undefined
          ? parsed.data.estimatedDueDate || undefined
          : existing.estimatedDueDate || undefined;
      const conceptionDate =
        parsed.data.conceptionDate !== undefined
          ? parsed.data.conceptionDate || undefined
          : existing.conceptionDate || undefined;

      if (method === 'lmp' && !lmpDate) {
        res.status(400).json({ error: 'Please provide your last menstrual period date.' });
        return;
      }
      if (method === 'edd' && !eddDate) {
        res.status(400).json({ error: 'Please provide your estimated due date.' });
        return;
      }
      if (method === 'conception' && !conceptionDate) {
        res.status(400).json({ error: 'Please provide the conception date.' });
        return;
      }

      const dates = derivePregnancyDates({
        datingMethod: method,
        lmpDate,
        estimatedDueDate: eddDate,
        conceptionDate,
      });
      updateData.datingMethod = method;
      updateData.lmpDate = dates.lmpDate;
      updateData.conceptionDate = dates.conceptionDate;
      updateData.estimatedDueDate = dates.estimatedDueDate;
    }

    const [updated] = await db
      .update(pregnancies)
      .set(updateData)
      .where(and(eq(pregnancies.id, id), eq(pregnancies.userId, user.id)))
      .returning();
    res.json({ pregnancy: updated });
  } catch (error) {
    handleError(res, 'PATCH /api/pregnancies/:id', error);
  }
});

// --- PREGNANCY MILESTONES ---
app.post('/api/pregnancy-milestones', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = pregnancyMilestoneSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid milestone.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [preg] = await db
      .select()
      .from(pregnancies)
      .where(and(eq(pregnancies.id, parsed.data.pregnancyId), eq(pregnancies.userId, user.id)))
      .limit(1);
    if (!preg) {
      res.status(404).json({ error: 'Pregnancy record not found.' });
      return;
    }
    const [created] = await db
      .insert(pregnancyMilestones)
      .values({
        userId: user.id,
        pregnancyId: preg.id,
        title: parsed.data.title,
        milestoneDate: parsed.data.milestoneDate,
        weekNumber: parsed.data.weekNumber ?? null,
        category: parsed.data.category,
        notes: parsed.data.notes || null,
        completed: parsed.data.completed ?? false,
      })
      .returning();
    res.status(201).json({ milestone: created });
  } catch (error) {
    handleError(res, 'POST /api/pregnancy-milestones', error);
  }
});

app.patch('/api/pregnancy-milestones/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid milestone ID.' });
    return;
  }
  const parsed = pregnancyMilestoneSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid milestone update.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [updated] = await db
      .update(pregnancyMilestones)
      .set({
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.milestoneDate !== undefined ? { milestoneDate: parsed.data.milestoneDate } : {}),
        ...(parsed.data.weekNumber !== undefined ? { weekNumber: parsed.data.weekNumber ?? null } : {}),
        ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes || null } : {}),
        ...(parsed.data.completed !== undefined ? { completed: parsed.data.completed } : {}),
      })
      .where(and(eq(pregnancyMilestones.id, id), eq(pregnancyMilestones.userId, user.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Milestone not found.' });
      return;
    }
    res.json({ milestone: updated });
  } catch (error) {
    handleError(res, 'PATCH /api/pregnancy-milestones/:id', error);
  }
});

app.delete('/api/pregnancy-milestones/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid milestone ID.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const deleted = await db
      .delete(pregnancyMilestones)
      .where(and(eq(pregnancyMilestones.id, id), eq(pregnancyMilestones.userId, user.id)))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Milestone not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    handleError(res, 'DELETE /api/pregnancy-milestones/:id', error);
  }
});

// --- KICK COUNT SESSIONS ---
app.post('/api/kick-counts', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = kickCountSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid kick count session.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [preg] = await db
      .select()
      .from(pregnancies)
      .where(and(eq(pregnancies.id, parsed.data.pregnancyId), eq(pregnancies.userId, user.id)))
      .limit(1);
    if (!preg) {
      res.status(404).json({ error: 'Pregnancy record not found.' });
      return;
    }
    const [created] = await db
      .insert(kickCountSessions)
      .values({
        userId: user.id,
        pregnancyId: preg.id,
        sessionDate: parsed.data.sessionDate,
        startTime: parsed.data.startTime,
        durationMinutes: parsed.data.durationMinutes,
        kickCount: parsed.data.kickCount,
        notes: parsed.data.notes || null,
      })
      .returning();
    res.status(201).json({ session: created });
  } catch (error) {
    handleError(res, 'POST /api/kick-counts', error);
  }
});

app.delete('/api/kick-counts/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid session ID.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const deleted = await db
      .delete(kickCountSessions)
      .where(and(eq(kickCountSessions.id, id), eq(kickCountSessions.userId, user.id)))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Kick count session not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    handleError(res, 'DELETE /api/kick-counts/:id', error);
  }
});

// --- POSTPARTUM PROFILES ---
app.post('/api/postpartum-profiles', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = postpartumProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid postpartum details.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const created = await db.transaction(async (tx) => {
      await tx
        .update(postpartumProfiles)
        .set({ status: 'archived', updatedAt: new Date() })
        .where(and(eq(postpartumProfiles.userId, user.id), eq(postpartumProfiles.status, 'active')));

      const [row] = await tx
        .insert(postpartumProfiles)
        .values({
          userId: user.id,
          deliveryDate: parsed.data.deliveryDate,
          deliveryType: parsed.data.deliveryType,
          babyName: parsed.data.babyName || null,
          notes: parsed.data.notes || null,
          status: 'active',
        })
        .returning();
      return row;
    });
    res.status(201).json({ profile: created });
  } catch (error) {
    handleError(res, 'POST /api/postpartum-profiles', error);
  }
});

app.patch('/api/postpartum-profiles/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid postpartum profile ID.' });
    return;
  }
  const parsed = postpartumProfileSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid postpartum update.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const updateData: Partial<typeof postpartumProfiles.$inferInsert> = { updatedAt: new Date() };
    if (parsed.data.deliveryDate !== undefined) updateData.deliveryDate = parsed.data.deliveryDate;
    if (parsed.data.deliveryType !== undefined) updateData.deliveryType = parsed.data.deliveryType;
    if (parsed.data.babyName !== undefined) updateData.babyName = parsed.data.babyName || null;
    if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes || null;
    if (parsed.data.status !== undefined) updateData.status = parsed.data.status;

    const [updated] = await db
      .update(postpartumProfiles)
      .set(updateData)
      .where(and(eq(postpartumProfiles.id, id), eq(postpartumProfiles.userId, user.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Postpartum profile not found.' });
      return;
    }
    res.json({ profile: updated });
  } catch (error) {
    handleError(res, 'PATCH /api/postpartum-profiles/:id', error);
  }
});

// --- FEEDING LOGS ---
app.post('/api/feeding-logs', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = feedingLogSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid feeding log.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [pp] = await db
      .select()
      .from(postpartumProfiles)
      .where(and(eq(postpartumProfiles.id, parsed.data.postpartumId), eq(postpartumProfiles.userId, user.id)))
      .limit(1);
    if (!pp) {
      res.status(404).json({ error: 'Postpartum profile not found.' });
      return;
    }
    const [created] = await db
      .insert(feedingLogs)
      .values({
        userId: user.id,
        postpartumId: pp.id,
        logDate: parsed.data.logDate,
        loggedAt: parsed.data.loggedAt ? new Date(parsed.data.loggedAt) : new Date(),
        feedingType: parsed.data.feedingType,
        durationMinutes: parsed.data.durationMinutes ?? null,
        amountMl: parsed.data.amountMl ?? null,
        notes: parsed.data.notes || null,
      })
      .returning();
    res.status(201).json({ feedingLog: created });
  } catch (error) {
    handleError(res, 'POST /api/feeding-logs', error);
  }
});

app.delete('/api/feeding-logs/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid feeding log ID.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const deleted = await db
      .delete(feedingLogs)
      .where(and(eq(feedingLogs.id, id), eq(feedingLogs.userId, user.id)))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Feeding log not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    handleError(res, 'DELETE /api/feeding-logs/:id', error);
  }
});

// --- POSTPARTUM RECOVERY LOGS ---
app.post('/api/postpartum-recovery', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = postpartumRecoverySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid recovery log.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [pp] = await db
      .select()
      .from(postpartumProfiles)
      .where(and(eq(postpartumProfiles.id, parsed.data.postpartumId), eq(postpartumProfiles.userId, user.id)))
      .limit(1);
    if (!pp) {
      res.status(404).json({ error: 'Postpartum profile not found.' });
      return;
    }
    const values = {
      userId: user.id,
      postpartumId: pp.id,
      logDate: parsed.data.logDate,
      bleedingLevel: parsed.data.bleedingLevel || null,
      painLevel: parsed.data.painLevel ?? null,
      moodRating: parsed.data.moodRating ?? null,
      energyLevel: parsed.data.energyLevel ?? null,
      sleepHours: parsed.data.sleepHours ?? null,
      physicalSymptoms: parsed.data.physicalSymptoms,
      emotionalNotes: parsed.data.emotionalNotes || null,
      milestoneNote: parsed.data.milestoneNote || null,
    };
    const [saved] = await db
      .insert(postpartumRecoveryLogs)
      .values(values)
      .onConflictDoUpdate({
        target: [
          postpartumRecoveryLogs.userId,
          postpartumRecoveryLogs.postpartumId,
          postpartumRecoveryLogs.logDate,
        ],
        set: {
          bleedingLevel: values.bleedingLevel,
          painLevel: values.painLevel,
          moodRating: values.moodRating,
          energyLevel: values.energyLevel,
          sleepHours: values.sleepHours,
          physicalSymptoms: values.physicalSymptoms,
          emotionalNotes: values.emotionalNotes,
          milestoneNote: values.milestoneNote,
        },
      })
      .returning();
    res.json({ recoveryLog: saved });
  } catch (error) {
    handleError(res, 'POST /api/postpartum-recovery', error);
  }
});

// --- APPOINTMENTS ---
app.post('/api/appointments', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = appointmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid appointment.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [created] = await db
      .insert(appointments)
      .values({
        userId: user.id,
        module: parsed.data.module,
        title: parsed.data.title,
        providerName: parsed.data.providerName || null,
        location: parsed.data.location || null,
        appointmentDate: parsed.data.appointmentDate,
        appointmentTime: parsed.data.appointmentTime || null,
        notes: parsed.data.notes || null,
        completed: parsed.data.completed ?? false,
      })
      .returning();
    res.status(201).json({ appointment: created });
  } catch (error) {
    handleError(res, 'POST /api/appointments', error);
  }
});

app.patch('/api/appointments/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid appointment ID.' });
    return;
  }
  const parsed = appointmentSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid appointment update.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [updated] = await db
      .update(appointments)
      .set({
        ...(parsed.data.module !== undefined ? { module: parsed.data.module } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.providerName !== undefined ? { providerName: parsed.data.providerName || null } : {}),
        ...(parsed.data.location !== undefined ? { location: parsed.data.location || null } : {}),
        ...(parsed.data.appointmentDate !== undefined ? { appointmentDate: parsed.data.appointmentDate } : {}),
        ...(parsed.data.appointmentTime !== undefined ? { appointmentTime: parsed.data.appointmentTime || null } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes || null } : {}),
        ...(parsed.data.completed !== undefined ? { completed: parsed.data.completed } : {}),
      })
      .where(and(eq(appointments.id, id), eq(appointments.userId, user.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }
    res.json({ appointment: updated });
  } catch (error) {
    handleError(res, 'PATCH /api/appointments/:id', error);
  }
});

app.delete('/api/appointments/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid appointment ID.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const deleted = await db
      .delete(appointments)
      .where(and(eq(appointments.id, id), eq(appointments.userId, user.id)))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    handleError(res, 'DELETE /api/appointments/:id', error);
  }
});

// --- REMINDERS ---
app.post('/api/reminders', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = reminderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid reminder.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [created] = await db
      .insert(reminders)
      .values({
        userId: user.id,
        module: parsed.data.module,
        title: parsed.data.title,
        reminderType: parsed.data.reminderType,
        timeOfDay: parsed.data.timeOfDay,
        daysOfWeek: parsed.data.daysOfWeek,
        enabled: parsed.data.enabled,
        notes: parsed.data.notes || null,
      })
      .returning();
    res.status(201).json({ reminder: created });
  } catch (error) {
    handleError(res, 'POST /api/reminders', error);
  }
});

app.patch('/api/reminders/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid reminder ID.' });
    return;
  }
  const parsed = reminderSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid reminder update.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [updated] = await db
      .update(reminders)
      .set({
        ...(parsed.data.module !== undefined ? { module: parsed.data.module } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.reminderType !== undefined ? { reminderType: parsed.data.reminderType } : {}),
        ...(parsed.data.timeOfDay !== undefined ? { timeOfDay: parsed.data.timeOfDay } : {}),
        ...(parsed.data.daysOfWeek !== undefined ? { daysOfWeek: parsed.data.daysOfWeek } : {}),
        ...(parsed.data.enabled !== undefined ? { enabled: parsed.data.enabled } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes || null } : {}),
      })
      .where(and(eq(reminders.id, id), eq(reminders.userId, user.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Reminder not found.' });
      return;
    }
    res.json({ reminder: updated });
  } catch (error) {
    handleError(res, 'PATCH /api/reminders/:id', error);
  }
});

app.delete('/api/reminders/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid reminder ID.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const deleted = await db
      .delete(reminders)
      .where(and(eq(reminders.id, id), eq(reminders.userId, user.id)))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Reminder not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    handleError(res, 'DELETE /api/reminders/:id', error);
  }
});

// --- JOURNAL ENTRIES ---
app.post('/api/journal', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = journalEntrySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid journal entry.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [created] = await db
      .insert(journalEntries)
      .values({
        userId: user.id,
        module: parsed.data.module,
        entryDate: parsed.data.entryDate,
        title: parsed.data.title,
        content: parsed.data.content,
        mood: parsed.data.mood || null,
        tags: parsed.data.tags,
      })
      .returning();
    res.status(201).json({ entry: created });
  } catch (error) {
    handleError(res, 'POST /api/journal', error);
  }
});

app.patch('/api/journal/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid entry ID.' });
    return;
  }
  const parsed = journalEntrySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid journal update.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const [updated] = await db
      .update(journalEntries)
      .set({
        ...(parsed.data.module !== undefined ? { module: parsed.data.module } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.content !== undefined ? { content: parsed.data.content } : {}),
        ...(parsed.data.entryDate !== undefined ? { entryDate: parsed.data.entryDate } : {}),
        ...(parsed.data.mood !== undefined ? { mood: parsed.data.mood || null } : {}),
        ...(parsed.data.tags !== undefined ? { tags: parsed.data.tags } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, user.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Journal entry not found.' });
      return;
    }
    res.json({ entry: updated });
  } catch (error) {
    handleError(res, 'PATCH /api/journal/:id', error);
  }
});

app.delete('/api/journal/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid entry ID.' });
    return;
  }
  try {
    const user = await resolveUser(req);
    const deleted = await db
      .delete(journalEntries)
      .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, user.id)))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Journal entry not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    handleError(res, 'DELETE /api/journal/:id', error);
  }
});

// Catch-all 404 for unknown API routes so they never return SPA HTML
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve Vite in dev, static dist in prod
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Women's Health Companion listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
