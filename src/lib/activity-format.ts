import type { ActivityLogDto } from "@/server/dal/dto";

export interface FormattedActivityEntry {
  id: string;
  actor: string;
  description: string;
  targetLabel: string | null;
  targetHref: string | null;
  targetDeleted: boolean;
  at: string;
}

export function resolveActivityActorLabel(
  entry: Pick<ActivityLogDto, "actorType" | "actorName">,
): string {
  if (entry.actorType === "client") {
    return "Client";
  }
  if (entry.actorType === "system") {
    return "System";
  }
  return entry.actorName?.trim() || "Founder";
}

function readMetaString(meta: Record<string, unknown>, key: string): string | null {
  const value = meta[key];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function formatActivityEntry(
  entry: ActivityLogDto,
  clientId: string,
  docsById: ReadonlyMap<string, { id: string; title: string }>,
): FormattedActivityEntry {
  const actor = resolveActivityActorLabel(entry);
  const meta = entry.meta ?? {};

  let targetLabel = readMetaString(meta, "title") ?? readMetaString(meta, "label");
  let targetHref: string | null = null;
  let targetDeleted = false;

  if (entry.targetType === "client_document" && entry.targetId) {
    const existingDoc = docsById.get(entry.targetId);
    if (existingDoc) {
      targetLabel = existingDoc.title;
      targetHref = `/clients/${clientId}/documents/${existingDoc.id}`;
    } else {
      targetLabel = targetLabel ?? "document";
      targetDeleted = true;
    }
  }

  let description = entry.action;

  switch (entry.action) {
    case "client.created":
      description = "created this client workspace";
      break;
    case "client.status_changed": {
      const toStatus = readMetaString(meta, "to");
      description = toStatus ? `changed status to ${toStatus}` : "changed client status";
      break;
    }
    case "client.fields_updated":
      description = "updated client field values";
      break;
    case "client.markers_refilled":
      description = "re-filled missing [Label] markers across documents";
      break;
    case "client.portal_toggled":
      description =
        meta.enabled === false ? "turned the client portal off" : "turned the client portal on";
      break;
    case "client.pin_reset":
      description = "reset the client portal PIN";
      break;
    case "document.created":
      description = `created ${targetLabel ?? "document"}`;
      break;
    case "document.edited":
      description = `edited ${targetLabel ?? "document"}`;
      break;
    case "document.portal_visibility_changed":
      description =
        meta.showInPortal === true
          ? `showed ${targetLabel ?? "document"} in the portal`
          : `hid ${targetLabel ?? "document"} from the portal`;
      break;
    case "document.deleted":
      description = `deleted ${targetLabel ?? "document"}`;
      targetDeleted = true;
      targetHref = null;
      break;
    case "document.exported": {
      const format = (readMetaString(meta, "format") ?? "file").toUpperCase();
      if (format === "TEXT") {
        description = `copied ${targetLabel ?? "document"} as text`;
      } else {
        description = `downloaded ${targetLabel ?? "document"} as ${format}`;
      }
      break;
    }
    case "agreement.accepted": {
      const signer = readMetaString(meta, "typedName");
      description = signer ? `accepted agreement as "${signer}"` : "accepted agreement";
      break;
    }
    case "portal.viewed":
      description = "opened the client portal";
      break;
    case "checklist.toggled":
      description =
        meta.done === true
          ? `completed "${targetLabel ?? "checklist item"}"`
          : `reopened "${targetLabel ?? "checklist item"}"`;
      break;
    case "checklist.item_added":
      description = `added checklist task "${targetLabel ?? "item"}"`;
      break;
    case "checklist.item_updated":
      description = `updated checklist task "${targetLabel ?? "item"}"`;
      break;
    case "checklist.item_deleted":
      description = `removed checklist task "${targetLabel ?? "item"}"`;
      break;
    case "timeline.item_added":
      description = `added milestone "${targetLabel ?? "milestone"}"`;
      break;
    case "timeline.item_updated":
      description = `updated milestone "${targetLabel ?? "milestone"}"`;
      break;
    case "timeline.item_deleted":
      description = `removed milestone "${targetLabel ?? "milestone"}"`;
      break;
    case "timeline.recalculated":
      description = "recalculated timeline dates from templates";
      break;
    default:
      break;
  }

  return {
    id: entry.id,
    actor,
    description,
    targetLabel,
    targetHref,
    targetDeleted,
    at: entry.at,
  };
}
