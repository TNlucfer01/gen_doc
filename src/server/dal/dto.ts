import type {
  activityLog,
  checklistTemplateItem,
  client,
  clientChecklistItem,
  clientDocument,
  clientTimelineItem,
  fieldDefinition,
  settings,
  template,
  timelineTemplateItem,
} from "@/db/app-schema";

export type FieldType = (typeof fieldDefinition.$inferSelect)["type"];
export type TemplateKind = (typeof template.$inferSelect)["kind"];
export type ChecklistSection = (typeof checklistTemplateItem.$inferSelect)["section"];
export type ClientStatus = (typeof client.$inferSelect)["status"];
export type ActorType = (typeof activityLog.$inferSelect)["actorType"];

export interface SettingsDto {
  id: string;
  companyName: string;
  logoDataUrl: string | null;
  brandColor: string;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  defaultBookingUrl: string | null;
  updatedAt: string;
}

export interface FieldDefinitionDto {
  id: string;
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  defaultValue: string | null;
  system: boolean;
  sort: number;
  archivedAt: string | null;
}

export interface TemplateDto {
  id: string;
  name: string;
  kind: TemplateKind;
  content: Record<string, unknown>;
  autoCreate: boolean;
  defaultShowInPortal: boolean;
  sort: number;
  archivedAt: string | null;
  updatedAt: string;
}

export interface ChecklistTemplateItemDto {
  id: string;
  section: ChecklistSection;
  groupLabel: string;
  label: string;
  dueOffsetMinutes: number;
  templateId: string | null;
  marker: string | null;
  sort: number;
}

export interface TimelineTemplateItemDto {
  id: string;
  label: string;
  dayOffset: number;
  sort: number;
}

export interface ClientSummaryDto {
  id: string;
  status: ClientStatus;
  clientName: string;
  projectName: string;
  saidYesAt: string;
  startDate: string;
  portalEnabled: boolean;
  archivedAt: string | null;
}

export interface ClientDetailDto extends ClientSummaryDto {
  fieldValues: Record<string, string>;
  portalToken: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientDocumentDto {
  id: string;
  clientId: string;
  templateId: string | null;
  kind: TemplateKind;
  title: string;
  content: Record<string, unknown>;
  showInPortal: boolean;
  lockedAt: string | null;
  updatedAt: string;
}

export interface ClientChecklistItemDto {
  id: string;
  clientId: string;
  section: ChecklistSection;
  groupLabel: string;
  label: string;
  dueAt: string;
  doneAt: string | null;
  doneBy: string | null;
  documentId: string | null;
  marker: string | null;
  sort: number;
}

export interface ClientTimelineItemDto {
  id: string;
  clientId: string;
  label: string;
  date: string;
  sort: number;
}

export interface ActivityLogDto {
  id: string;
  clientId: string | null;
  actorType: ActorType;
  actorUserId: string | null;
  actorName?: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  meta: Record<string, unknown>;
  at: string;
}

export function toSettingsDto(row: typeof settings.$inferSelect): SettingsDto {
  return {
    id: row.id,
    companyName: row.companyName,
    logoDataUrl: row.logoDataUrl,
    brandColor: row.brandColor,
    contactEmail: row.contactEmail,
    contactPhone: row.contactPhone,
    address: row.address,
    defaultBookingUrl: row.defaultBookingUrl,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toFieldDefinitionDto(row: typeof fieldDefinition.$inferSelect): FieldDefinitionDto {
  return {
    id: row.id,
    key: row.key,
    label: row.label,
    type: row.type,
    required: row.required,
    defaultValue: row.defaultValue,
    system: row.system,
    sort: row.sort,
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
  };
}

export function toTemplateDto(row: typeof template.$inferSelect): TemplateDto {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    content: row.content,
    autoCreate: row.autoCreate,
    defaultShowInPortal: row.defaultShowInPortal,
    sort: row.sort,
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toChecklistTemplateItemDto(
  row: typeof checklistTemplateItem.$inferSelect,
): ChecklistTemplateItemDto {
  return {
    id: row.id,
    section: row.section,
    groupLabel: row.groupLabel,
    label: row.label,
    dueOffsetMinutes: row.dueOffsetMinutes,
    templateId: row.templateId,
    marker: row.marker,
    sort: row.sort,
  };
}

export function toTimelineTemplateItemDto(
  row: typeof timelineTemplateItem.$inferSelect,
): TimelineTemplateItemDto {
  return {
    id: row.id,
    label: row.label,
    dayOffset: row.dayOffset,
    sort: row.sort,
  };
}

export function toClientSummaryDto(row: typeof client.$inferSelect): ClientSummaryDto {
  return {
    id: row.id,
    status: row.status,
    clientName: row.clientName,
    projectName: row.projectName,
    saidYesAt: row.saidYesAt.toISOString(),
    startDate: row.startDate,
    portalEnabled: row.portalEnabled,
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
  };
}

export function toClientDetailDto(row: typeof client.$inferSelect): ClientDetailDto {
  return {
    ...toClientSummaryDto(row),
    fieldValues: { ...row.fieldValues },
    portalToken: row.portalToken,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toClientDocumentDto(row: typeof clientDocument.$inferSelect): ClientDocumentDto {
  return {
    id: row.id,
    clientId: row.clientId,
    templateId: row.templateId,
    kind: row.kind,
    title: row.title,
    content: row.content,
    showInPortal: row.showInPortal,
    lockedAt: row.lockedAt ? row.lockedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toClientChecklistItemDto(
  row: typeof clientChecklistItem.$inferSelect,
): ClientChecklistItemDto {
  return {
    id: row.id,
    clientId: row.clientId,
    section: row.section,
    groupLabel: row.groupLabel,
    label: row.label,
    dueAt: row.dueAt.toISOString(),
    doneAt: row.doneAt ? row.doneAt.toISOString() : null,
    doneBy: row.doneBy,
    documentId: row.documentId,
    marker: row.marker,
    sort: row.sort,
  };
}

export function toClientTimelineItemDto(
  row: typeof clientTimelineItem.$inferSelect,
): ClientTimelineItemDto {
  return {
    id: row.id,
    clientId: row.clientId,
    label: row.label,
    date: row.date,
    sort: row.sort,
  };
}

export function toActivityLogDto(
  row: typeof activityLog.$inferSelect,
  actorName: string | null = null,
): ActivityLogDto {
  return {
    id: row.id,
    clientId: row.clientId,
    actorType: row.actorType,
    actorUserId: row.actorUserId,
    actorName,
    action: row.action,
    targetType: row.targetType,
    targetId: row.targetId,
    meta: row.meta,
    at: row.at.toISOString(),
  };
}
