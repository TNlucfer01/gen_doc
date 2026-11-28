import "server-only";

import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { agreementAcceptance, clientDocument, fieldDefinition } from "@/db/app-schema";
import { findPresentMissingMarkers } from "@/lib/render/fill";
import { sanitizeTiptapDoc } from "@/lib/tiptap/schema";
import { requireDalFounderSession } from "./_auth";
import { toClientDocumentDto, toFieldDefinitionDto, type ClientDocumentDto } from "./dto";

const uuidSchema = z.string().uuid();

export interface ClientDocumentSummaryDto extends ClientDocumentDto {
  missingCount: number;
  missingLabels: string[];
  acceptedAt: string | null;
  acceptedByName: string | null;
}

export async function listClientDocuments(clientId: string): Promise<ClientDocumentSummaryDto[]> {
  await requireDalFounderSession();

  const parsed = uuidSchema.safeParse(clientId);
  if (!parsed.success) {
    return [];
  }

  const [docRows, fieldRows, acceptanceRows] = await Promise.all([
    db
      .select()
      .from(clientDocument)
      .where(eq(clientDocument.clientId, parsed.data))
      .orderBy(asc(clientDocument.createdAt), asc(clientDocument.title)),
    db.select().from(fieldDefinition).orderBy(asc(fieldDefinition.sort)),
    db
      .select({
        clientDocumentId: agreementAcceptance.clientDocumentId,
        acceptedAt: agreementAcceptance.acceptedAt,
        typedName: agreementAcceptance.typedName,
      })
      .from(agreementAcceptance)
      .innerJoin(clientDocument, eq(agreementAcceptance.clientDocumentId, clientDocument.id))
      .where(eq(clientDocument.clientId, parsed.data)),
  ]);

  const fields = fieldRows.map(toFieldDefinitionDto);
  const acceptanceMap = new Map(
    acceptanceRows.map((row) => [
      row.clientDocumentId,
      {
        acceptedAt: row.acceptedAt.toISOString(),
        typedName: row.typedName,
      },
    ]),
  );

  return docRows.map((row) => {
    const dto = toClientDocumentDto(row);
    const missing = findPresentMissingMarkers(sanitizeTiptapDoc(dto.content), fields);
    const acceptance = acceptanceMap.get(dto.id);
    return {
      ...dto,
      missingCount: missing.count,
      missingLabels: missing.markers.map((marker) => marker.label),
      acceptedAt: acceptance?.acceptedAt ?? null,
      acceptedByName: acceptance?.typedName ?? null,
    };
  });
}
