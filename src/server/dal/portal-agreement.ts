import "server-only";

import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { and, eq, isNull } from "drizzle-orm";
import { withTransaction } from "@/db";
import {
  activityLog,
  agreementAcceptance,
  client,
  clientChecklistItem,
  clientDocument,
} from "@/db/app-schema";
import { sanitizeTiptapDoc } from "@/lib/tiptap/schema";
import { DalError } from "./_auth";

export interface AcceptPortalAgreementInput {
  token: string;
  documentId: string;
  typedName: string;
  agreed: true;
  expectedUpdatedAt: string;
  ip: string | null;
  userAgent: string | null;
}

export interface AcceptPortalAgreementResult {
  documentId: string;
  clientId: string;
  typedName: string;
  acceptedAt: string;
  ip: string | null;
  contentSha256: string;
  alreadyAccepted: boolean;
}

export function normalizePortalRequestIp(rawHeader: string | null | undefined): string | null {
  if (!rawHeader) {
    return null;
  }
  const firstHop = rawHeader.split(",")[0]?.trim();
  if (!firstHop) {
    return null;
  }
  if (isIP(firstHop) !== 0) {
    return firstHop;
  }
  const bracketMatch = /^\[([^\]]+)\](?::\d+)?$/.exec(firstHop);
  if (bracketMatch?.[1] && isIP(bracketMatch[1]) !== 0) {
    return bracketMatch[1];
  }
  const ipv4PortMatch = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(firstHop);
  if (ipv4PortMatch?.[1] && isIP(ipv4PortMatch[1]) !== 0) {
    return ipv4PortMatch[1];
  }
  return null;
}

export function computeAgreementContentSha256(content: unknown): string {
  const sanitized = sanitizeTiptapDoc(content);
  return createHash("sha256").update(JSON.stringify(sanitized)).digest("hex");
}

export async function acceptPortalAgreement(
  input: AcceptPortalAgreementInput,
): Promise<AcceptPortalAgreementResult> {
  return withTransaction(async (tx) => {
    const [foundClient] = await tx
      .select()
      .from(client)
      .where(eq(client.portalToken, input.token))
      .limit(1);

    if (!foundClient || !foundClient.portalEnabled || foundClient.archivedAt !== null) {
      throw new DalError("NOT_FOUND", "This portal link is not available.");
    }

    const [doc] = await tx
      .select()
      .from(clientDocument)
      .where(
        and(eq(clientDocument.id, input.documentId), eq(clientDocument.clientId, foundClient.id)),
      )
      .limit(1);

    if (!doc || !doc.showInPortal) {
      throw new DalError("NOT_FOUND", "Document not found.");
    }

    if (doc.kind !== "agreement") {
      throw new DalError("FORBIDDEN", "Only agreement documents can be accepted.");
    }

    const [existingAcceptance] = await tx
      .select()
      .from(agreementAcceptance)
      .where(eq(agreementAcceptance.clientDocumentId, doc.id))
      .limit(1);

    if (existingAcceptance) {
      if (!doc.lockedAt) {
        await tx
          .update(clientDocument)
          .set({ lockedAt: existingAcceptance.acceptedAt })
          .where(eq(clientDocument.id, doc.id));
      }

      return {
        documentId: doc.id,
        clientId: foundClient.id,
        typedName: existingAcceptance.typedName,
        acceptedAt: existingAcceptance.acceptedAt.toISOString(),
        ip: existingAcceptance.ip,
        contentSha256: existingAcceptance.contentSha256,
        alreadyAccepted: true,
      };
    }

    if (doc.lockedAt !== null) {
      throw new DalError("CONFLICT", "This agreement is already locked.");
    }

    if (doc.updatedAt.toISOString() !== input.expectedUpdatedAt) {
      throw new DalError("CONFLICT", "This agreement was updated, please review again.");
    }

    const now = new Date();
    const contentSha256 = computeAgreementContentSha256(doc.content);

    const [inserted] = await tx
      .insert(agreementAcceptance)
      .values({
        clientDocumentId: doc.id,
        typedName: input.typedName,
        acceptedAt: now,
        ip: input.ip,
        userAgent: input.userAgent,
        contentSha256,
      })
      .returning();

    if (!inserted) {
      throw new Error("Unable to save agreement acceptance.");
    }

    await tx
      .update(clientDocument)
      .set({ lockedAt: now })
      .where(and(eq(clientDocument.id, doc.id), isNull(clientDocument.lockedAt)));

    const tickedRows = await tx
      .update(clientChecklistItem)
      .set({ doneAt: now })
      .where(
        and(
          eq(clientChecklistItem.clientId, foundClient.id),
          eq(clientChecklistItem.marker, "agreement_signed"),
          isNull(clientChecklistItem.doneAt),
        ),
      )
      .returning({ id: clientChecklistItem.id });

    await tx.insert(activityLog).values({
      clientId: foundClient.id,
      actorType: "client",
      actorUserId: null,
      action: "agreement.accepted",
      targetType: "client_document",
      targetId: doc.id,
      meta: {
        typedName: inserted.typedName,
        contentSha256,
        autoTickedChecklistCount: tickedRows.length,
      },
    });

    return {
      documentId: doc.id,
      clientId: foundClient.id,
      typedName: inserted.typedName,
      acceptedAt: inserted.acceptedAt.toISOString(),
      ip: inserted.ip,
      contentSha256,
      alreadyAccepted: false,
    };
  });
}
