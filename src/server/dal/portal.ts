import "server-only";

import { and, asc, desc, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  activityLog,
  agreementAcceptance,
  client,
  clientDocument,
  clientTimelineItem,
  settings,
} from "@/db/app-schema";
import {
  PORTAL_LOCK_MINUTES,
  PORTAL_MAX_FAILED_ATTEMPTS,
  getRemainingLockMinutes,
} from "@/lib/portal";
import { verifyPortalPin } from "@/lib/portal-pin";
import { addMinutes } from "@/lib/time";
import { sanitizeTiptapDoc, type TiptapDoc } from "@/lib/tiptap/schema";
import { logActivity } from "./activity";
import {
  toClientTimelineItemDto,
  toSettingsDto,
  type ClientTimelineItemDto,
  type SettingsDto,
  type TemplateKind,
} from "./dto";

const uuidSchema = z.string().uuid();
const VIEW_LOG_DEBOUNCE_MS = 60 * 60 * 1000;

export interface PortalGateInfo {
  clientId: string;
  token: string;
  clientName: string;
  projectName: string;
  pinLockedMinutesLeft: number;
  brand: Pick<
    SettingsDto,
    "companyName" | "logoDataUrl" | "brandColor" | "contactEmail" | "contactPhone" | "address"
  >;
}

export interface PortalDocumentViewDto {
  id: string;
  kind: TemplateKind;
  title: string;
  content: TiptapDoc;
  updatedAt: string;
  lockedAt: string | null;
  acceptance: {
    typedName: string;
    acceptedAt: string;
    ip: string | null;
  } | null;
}

export interface PortalWorkspaceDto {
  clientId: string;
  token: string;
  clientName: string;
  projectName: string;
  bookingLink: string | null;
  brand: SettingsDto;
  introDocument: PortalDocumentViewDto | null;
  pendingAgreement: { id: string; title: string } | null;
  acceptedAgreement: { id: string; title: string; typedName: string; acceptedAt: string } | null;
  timeline: ClientTimelineItemDto[];
  documents: PortalDocumentViewDto[];
}

export type PinAttemptResult =
  | { ok: true; clientId: string; token: string }
  | {
      ok: false;
      reason: "not_found" | "locked" | "invalid_pin";
      lockedMinutesLeft: number;
      attemptsRemaining: number;
    };

function fallbackBrand(): SettingsDto {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    companyName: "Your Company",
    logoDataUrl: null,
    brandColor: "#2563eb",
    contactEmail: null,
    contactPhone: null,
    address: null,
    defaultBookingUrl: null,
    updatedAt: new Date(0).toISOString(),
  };
}

async function readSettingsBrand(): Promise<SettingsDto> {
  const [row] = await db.select().from(settings).limit(1);
  return row ? toSettingsDto(row) : fallbackBrand();
}

export async function getPortalGateByToken(token: string): Promise<PortalGateInfo | null> {
  const trimmed = token.trim();
  if (!trimmed || trimmed.length < 10) {
    return null;
  }

  const [[clientRow], brand] = await Promise.all([
    db.select().from(client).where(eq(client.portalToken, trimmed)).limit(1),
    readSettingsBrand(),
  ]);

  if (!clientRow || !clientRow.portalEnabled || clientRow.archivedAt !== null) {
    return null;
  }

  return {
    clientId: clientRow.id,
    token: clientRow.portalToken,
    clientName: clientRow.clientName,
    projectName: clientRow.projectName,
    pinLockedMinutesLeft: getRemainingLockMinutes(clientRow.pinLockedUntil),
    brand: {
      companyName: brand.companyName,
      logoDataUrl: brand.logoDataUrl,
      brandColor: brand.brandColor,
      contactEmail: brand.contactEmail,
      contactPhone: brand.contactPhone,
      address: brand.address,
    },
  };
}

export async function verifyPortalPinAttempt(
  token: string,
  pin: string,
  now = new Date(),
): Promise<PinAttemptResult> {
  const [clientRow] = await db
    .select()
    .from(client)
    .where(eq(client.portalToken, token.trim()))
    .limit(1);

  if (!clientRow || !clientRow.portalEnabled || clientRow.archivedAt !== null) {
    return {
      ok: false,
      reason: "not_found",
      lockedMinutesLeft: 0,
      attemptsRemaining: 0,
    };
  }

  const existingLockMinutes = getRemainingLockMinutes(clientRow.pinLockedUntil, now);
  if (existingLockMinutes > 0) {
    return {
      ok: false,
      reason: "locked",
      lockedMinutesLeft: existingLockMinutes,
      attemptsRemaining: 0,
    };
  }

  const matches = await verifyPortalPin(pin, clientRow.portalPinHash);
  if (matches) {
    if (clientRow.pinFailedCount > 0 || clientRow.pinLockedUntil !== null) {
      await db
        .update(client)
        .set({ pinFailedCount: 0, pinLockedUntil: null })
        .where(eq(client.id, clientRow.id));
    }
    return {
      ok: true,
      clientId: clientRow.id,
      token: clientRow.portalToken,
    };
  }

  const nextFailed = clientRow.pinFailedCount + 1;
  const shouldLock = nextFailed >= PORTAL_MAX_FAILED_ATTEMPTS;
  const lockedUntil = shouldLock ? addMinutes(now, PORTAL_LOCK_MINUTES) : null;

  await db
    .update(client)
    .set({
      pinFailedCount: nextFailed,
      pinLockedUntil: lockedUntil,
    })
    .where(eq(client.id, clientRow.id));

  if (shouldLock) {
    await logActivity({
      clientId: clientRow.id,
      actorType: "client",
      action: "portal.pin_locked",
      targetType: "client",
      targetId: clientRow.id,
    });
  }

  return {
    ok: false,
    reason: shouldLock ? "locked" : "invalid_pin",
    lockedMinutesLeft: shouldLock ? PORTAL_LOCK_MINUTES : 0,
    attemptsRemaining: Math.max(0, PORTAL_MAX_FAILED_ATTEMPTS - nextFailed),
  };
}

export async function loadPortalWorkspace(
  token: string,
  options: { isFounderPreview: boolean },
): Promise<PortalWorkspaceDto | null> {
  const [clientRow] = await db
    .select()
    .from(client)
    .where(eq(client.portalToken, token.trim()))
    .limit(1);

  if (!clientRow || !clientRow.portalEnabled || clientRow.archivedAt !== null) {
    return null;
  }

  const [brand, timelineRows, shownDocRows, acceptanceRows] = await Promise.all([
    readSettingsBrand(),
    db
      .select()
      .from(clientTimelineItem)
      .where(eq(clientTimelineItem.clientId, clientRow.id))
      .orderBy(asc(clientTimelineItem.sort), asc(clientTimelineItem.date)),
    db
      .select()
      .from(clientDocument)
      .where(and(eq(clientDocument.clientId, clientRow.id), eq(clientDocument.showInPortal, true)))
      .orderBy(desc(clientDocument.createdAt), asc(clientDocument.title)),
    db
      .select({
        clientDocumentId: agreementAcceptance.clientDocumentId,
        typedName: agreementAcceptance.typedName,
        acceptedAt: agreementAcceptance.acceptedAt,
        ip: agreementAcceptance.ip,
      })
      .from(agreementAcceptance)
      .innerJoin(clientDocument, eq(agreementAcceptance.clientDocumentId, clientDocument.id))
      .where(eq(clientDocument.clientId, clientRow.id)),
  ]);

  const acceptanceMap = new Map(
    acceptanceRows.map((row) => [
      row.clientDocumentId,
      {
        typedName: row.typedName,
        acceptedAt: row.acceptedAt.toISOString(),
        ip: row.ip,
      },
    ]),
  );

  const mappedDocs: PortalDocumentViewDto[] = shownDocRows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    content: sanitizeTiptapDoc(row.content),
    updatedAt: row.updatedAt.toISOString(),
    lockedAt: row.lockedAt ? row.lockedAt.toISOString() : null,
    acceptance: acceptanceMap.get(row.id) ?? null,
  }));

  const introDocument = mappedDocs.find((d) => d.kind === "portal_intro") ?? null;
  const visibleDocs = mappedDocs.filter((d) => d.kind !== "portal_intro");

  const progressUpdates = visibleDocs.filter((d) => d.kind === "progress_update");
  const otherDocs = visibleDocs.filter((d) => d.kind !== "progress_update");
  const sortedDocuments = [...otherDocs.reverse(), ...progressUpdates];

  const pendingAgreementDoc = sortedDocuments.find(
    (d) => d.kind === "agreement" && d.lockedAt === null,
  );
  const acceptedAgreementDoc = sortedDocuments.find(
    (d) => d.kind === "agreement" && d.acceptance !== null,
  );

  if (!options.isFounderPreview) {
    const cutoff = new Date(Date.now() - VIEW_LOG_DEBOUNCE_MS);
    const recentViews = await db
      .select({ id: activityLog.id })
      .from(activityLog)
      .where(
        and(
          eq(activityLog.clientId, clientRow.id),
          eq(activityLog.action, "portal.viewed"),
          gte(activityLog.at, cutoff),
        ),
      )
      .limit(1);

    if (recentViews.length === 0) {
      await logActivity({
        clientId: clientRow.id,
        actorType: "client",
        action: "portal.viewed",
        targetType: "client",
        targetId: clientRow.id,
      });
    }
  }

  const bookingLink = clientRow.fieldValues.booking_link?.trim() || brand.defaultBookingUrl || null;

  return {
    clientId: clientRow.id,
    token: clientRow.portalToken,
    clientName: clientRow.clientName,
    projectName: clientRow.projectName,
    bookingLink,
    brand,
    introDocument,
    pendingAgreement: pendingAgreementDoc
      ? { id: pendingAgreementDoc.id, title: pendingAgreementDoc.title }
      : null,
    acceptedAgreement:
      acceptedAgreementDoc && acceptedAgreementDoc.acceptance
        ? {
            id: acceptedAgreementDoc.id,
            title: acceptedAgreementDoc.title,
            typedName: acceptedAgreementDoc.acceptance.typedName,
            acceptedAt: acceptedAgreementDoc.acceptance.acceptedAt,
          }
        : null,
    timeline: timelineRows.map(toClientTimelineItemDto),
    documents: sortedDocuments,
  };
}

export async function loadPortalDocument(
  token: string,
  documentId: string,
): Promise<{
  clientId: string;
  clientName: string;
  projectName: string;
  brand: SettingsDto;
  document: PortalDocumentViewDto;
} | null> {
  const parsedDocId = uuidSchema.safeParse(documentId);
  if (!parsedDocId.success) {
    return null;
  }

  const [clientRow] = await db
    .select()
    .from(client)
    .where(eq(client.portalToken, token.trim()))
    .limit(1);

  if (!clientRow || !clientRow.portalEnabled || clientRow.archivedAt !== null) {
    return null;
  }

  const [[docRow], [acceptanceRow], brand] = await Promise.all([
    db
      .select()
      .from(clientDocument)
      .where(
        and(
          eq(clientDocument.id, parsedDocId.data),
          eq(clientDocument.clientId, clientRow.id),
          eq(clientDocument.showInPortal, true),
        ),
      )
      .limit(1),
    db
      .select({
        typedName: agreementAcceptance.typedName,
        acceptedAt: agreementAcceptance.acceptedAt,
        ip: agreementAcceptance.ip,
      })
      .from(agreementAcceptance)
      .where(eq(agreementAcceptance.clientDocumentId, parsedDocId.data))
      .limit(1),
    readSettingsBrand(),
  ]);

  if (!docRow) {
    return null;
  }

  return {
    clientId: clientRow.id,
    clientName: clientRow.clientName,
    projectName: clientRow.projectName,
    brand,
    document: {
      id: docRow.id,
      kind: docRow.kind,
      title: docRow.title,
      content: sanitizeTiptapDoc(docRow.content),
      updatedAt: docRow.updatedAt.toISOString(),
      lockedAt: docRow.lockedAt ? docRow.lockedAt.toISOString() : null,
      acceptance: acceptanceRow
        ? {
            typedName: acceptanceRow.typedName,
            acceptedAt: acceptanceRow.acceptedAt.toISOString(),
            ip: acceptanceRow.ip,
          }
        : null,
    },
  };
}
