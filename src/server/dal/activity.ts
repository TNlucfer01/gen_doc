import "server-only";

import { and, desc, eq, gte } from "drizzle-orm";
import { db, type Database, type TransactionDb } from "@/db";
import { activityLog } from "@/db/app-schema";
import { user } from "@/db/auth-schema";
import { logger } from "@/lib/logger";
import { requireDalFounderSession } from "./_auth";
import { toActivityLogDto, type ActivityLogDto, type ActorType } from "./dto";

export type DbExecutor = Database | TransactionDb;

export interface LogActivityInput {
  clientId?: string | null;
  actorType: ActorType;
  actorUserId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  meta?: Record<string, unknown>;
}

const EDIT_DEBOUNCE_MS = 10 * 60 * 1000;

export async function logActivity(
  input: LogActivityInput,
  executor: DbExecutor = db,
): Promise<void> {
  if (input.action === "document.edited" && input.targetId && input.actorUserId) {
    const cutoff = new Date(Date.now() - EDIT_DEBOUNCE_MS);
    const recent = await executor
      .select({ id: activityLog.id })
      .from(activityLog)
      .where(
        and(
          eq(activityLog.action, "document.edited"),
          eq(activityLog.targetId, input.targetId),
          eq(activityLog.actorUserId, input.actorUserId),
          gte(activityLog.at, cutoff),
        ),
      )
      .limit(1);

    if (recent.length > 0) {
      return;
    }
  }

  await executor.insert(activityLog).values({
    clientId: input.clientId ?? null,
    actorType: input.actorType,
    actorUserId: input.actorUserId ?? null,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId ?? null,
    meta: input.meta ?? {},
  });

  logger.info("Activity recorded", {
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId ?? undefined,
    clientId: input.clientId ?? undefined,
    actorType: input.actorType,
  });
}

export async function listClientActivity(
  clientId: string,
  limit = 50,
  offset = 0,
): Promise<ActivityLogDto[]> {
  await requireDalFounderSession();

  const rows = await db
    .select({
      log: activityLog,
      userName: user.name,
    })
    .from(activityLog)
    .leftJoin(user, eq(activityLog.actorUserId, user.id))
    .where(eq(activityLog.clientId, clientId))
    .orderBy(desc(activityLog.at))
    .limit(limit)
    .offset(offset);

  return rows.map((row) => {
    const actorName =
      row.log.actorType === "client"
        ? "Client"
        : row.log.actorType === "system"
          ? "System"
          : (row.userName ?? "Founder");
    return toActivityLogDto(row.log, actorName);
  });
}
