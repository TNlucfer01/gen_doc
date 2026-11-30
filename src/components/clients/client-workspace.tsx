"use client";

import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ChecklistTabPanel } from "@/components/clients/checklist-tab-panel";
import { TimelineTabPanel } from "@/components/clients/timeline-tab-panel";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatActivityEntry } from "@/lib/activity-format";
import {
  CLIENT_STATUSES,
  CLIENT_STATUS_LABELS,
  CORE_SYSTEM_FIELD_KEYS,
  countMissingClientFieldValues,
  type ClientStatusValue,
} from "@/lib/clients";
import { TEMPLATE_KIND_LABELS } from "@/lib/templates";
import {
  formatElapsedSince,
  formatIstDate,
  formatIstDateTime,
  toIstDateTimeLocalInputString,
} from "@/lib/time";
import { cn } from "@/lib/utils";
import {
  deleteClientAction,
  refillClientMarkersAction,
  resetClientPortalPinAction,
  toggleClientPortalAction,
  updateClientFieldsAction,
  updateClientStatusAction,
} from "@/server/actions/clients";
import {
  createDocumentFromTemplateAction,
  toggleDocumentPortalVisibilityAction,
} from "@/server/actions/documents";
import type { ClientDocumentSummaryDto } from "@/server/dal/documents";
import type {
  ActivityLogDto,
  ClientChecklistItemDto,
  ClientDetailDto,
  ClientTimelineItemDto,
  FieldDefinitionDto,
  TemplateDto,
} from "@/server/dal/dto";

interface ClientWorkspaceProps {
  initialClient: ClientDetailDto;
  initialDocuments: ClientDocumentSummaryDto[];
  fields: FieldDefinitionDto[];
  templates?: TemplateDto[];
  timelineItems: ClientTimelineItemDto[];
  checklistItems: ClientChecklistItemDto[];
  activityLogs: ActivityLogDto[];
  portalUrl: string;
  initialNowIso?: string;
}

export function ClientWorkspace({
  initialClient,
  initialDocuments,
  fields,
  templates = [],
  timelineItems,
  checklistItems,
  activityLogs,
  portalUrl,
  initialNowIso,
}: ClientWorkspaceProps) {
  const router = useRouter();
  const [clientState, setClientState] = useState<ClientDetailDto>(initialClient);
  const [documentsState, setDocumentsState] =
    useState<ClientDocumentSummaryDto[]>(initialDocuments);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isRefilling, setIsRefilling] = useState(false);
  const [isTogglingPortal, setIsTogglingPortal] = useState(false);
  const [togglingDocId, setTogglingDocId] = useState<string | null>(null);

  const [resetPinOpen, setResetPinOpen] = useState(false);
  const [isResettingPin, setIsResettingPin] = useState(false);
  const [resetPinError, setResetPinError] = useState<string | null>(null);
  const [newPortalPin, setNewPortalPin] = useState<string | null>(null);
  const [copiedNewPin, setCopiedNewPin] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editClientName, setEditClientName] = useState(initialClient.clientName);
  const [editProjectName, setEditProjectName] = useState(initialClient.projectName);
  const [editSaidYesAt, setEditSaidYesAt] = useState(() =>
    toIstDateTimeLocalInputString(initialClient.saidYesAt),
  );
  const [editStartDate, setEditStartDate] = useState(initialClient.startDate);
  const [editFieldValues, setEditFieldValues] = useState<Record<string, string>>(
    initialClient.fieldValues,
  );
  const [editRefillMarkers, setEditRefillMarkers] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingFields, setIsSavingFields] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmDeleteText, setConfirmDeleteText] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [addDocOpen, setAddDocOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[0]?.id ?? "");
  const [newDocTitle, setNewDocTitle] = useState("");
  const [newDocShowInPortal, setNewDocShowInPortal] = useState(
    templates[0]?.defaultShowInPortal ?? false,
  );
  const [addDocError, setAddDocError] = useState<string | null>(null);
  const [isAddingDoc, setIsAddingDoc] = useState(false);

  const activeCustomFields = fields.filter(
    (field) => field.archivedAt === null && !CORE_SYSTEM_FIELD_KEYS.has(field.key),
  );
  const missingFieldValues = countMissingClientFieldValues(clientState.fieldValues, fields);
  const docsWithMissingMarkers = documentsState.filter((doc) => doc.missingCount > 0);
  const totalMissingMarkersInDocs = docsWithMissingMarkers.reduce(
    (sum, doc) => sum + doc.missingCount,
    0,
  );
  const canDelete = confirmDeleteText.trim() === clientState.clientName.trim();

  async function handleCopyPortalLink() {
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
      setBannerMessage(`Portal link: ${portalUrl}`);
    }
  }

  async function handleTogglePortalEnabled() {
    setStatusError(null);
    setBannerMessage(null);
    setIsTogglingPortal(true);
    try {
      const nextEnabled = !clientState.portalEnabled;
      const result = await toggleClientPortalAction({
        id: clientState.id,
        enabled: nextEnabled,
      });
      if (!result.ok) {
        setStatusError(result.error.message);
        return;
      }
      setClientState(result.data);
      setBannerMessage(
        result.data.portalEnabled
          ? "Client portal turned on."
          : "Client portal turned off. Existing portal links now show an unavailable page.",
      );
      router.refresh();
    } finally {
      setIsTogglingPortal(false);
    }
  }

  function openResetPinDialog() {
    setResetPinError(null);
    setNewPortalPin(null);
    setCopiedNewPin(false);
    setResetPinOpen(true);
  }

  async function handleResetPortalPin() {
    setResetPinError(null);
    setIsResettingPin(true);
    try {
      const result = await resetClientPortalPinAction({ id: clientState.id });
      if (!result.ok) {
        setResetPinError(result.error.message);
        return;
      }
      setClientState(result.data.client);
      setNewPortalPin(result.data.portalPin);
      setBannerMessage("Portal PIN reset. Share the new one-time PIN securely with the client.");
      router.refresh();
    } finally {
      setIsResettingPin(false);
    }
  }

  async function handleCopyNewPin() {
    if (!newPortalPin) {
      return;
    }
    try {
      await navigator.clipboard.writeText(newPortalPin);
      setCopiedNewPin(true);
      setTimeout(() => setCopiedNewPin(false), 2000);
    } catch {
      setCopiedNewPin(false);
    }
  }

  async function handleToggleDocShowInPortal(doc: ClientDocumentSummaryDto) {
    setStatusError(null);
    setTogglingDocId(doc.id);
    try {
      const result = await toggleDocumentPortalVisibilityAction({
        id: doc.id,
        showInPortal: !doc.showInPortal,
      });
      if (!result.ok) {
        setStatusError(result.error.message);
        return;
      }
      setDocumentsState((prev) => prev.map((item) => (item.id === doc.id ? result.data : item)));
      router.refresh();
    } finally {
      setTogglingDocId(null);
    }
  }

  async function handleStatusChange(nextStatus: ClientStatusValue) {
    setStatusError(null);
    const result = await updateClientStatusAction({ id: clientState.id, status: nextStatus });
    if (!result.ok) {
      setStatusError(result.error.message);
      return;
    }
    setClientState(result.data);
    router.refresh();
  }

  function openEditDialog() {
    setEditClientName(clientState.clientName);
    setEditProjectName(clientState.projectName);
    setEditSaidYesAt(toIstDateTimeLocalInputString(clientState.saidYesAt));
    setEditStartDate(clientState.startDate);
    setEditFieldValues({ ...clientState.fieldValues });
    setEditRefillMarkers(false);
    setEditError(null);
    setEditOpen(true);
  }

  async function handleSaveFields(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEditError(null);
    setIsSavingFields(true);
    try {
      const result = await updateClientFieldsAction({
        id: clientState.id,
        clientName: editClientName,
        projectName: editProjectName,
        saidYesAt: editSaidYesAt,
        startDate: editStartDate,
        fieldValues: editFieldValues,
        refillMissingMarkers: editRefillMarkers,
      });
      if (!result.ok) {
        setEditError(result.error.message);
        return;
      }
      setClientState(result.data.client);
      setEditOpen(false);
      setBannerMessage(
        result.data.refilledDocumentsCount > 0
          ? `Client fields saved and ${result.data.refilledDocumentsCount} document(s) re-filled.`
          : "Client fields saved. Existing document snapshots were left unchanged.",
      );
      router.refresh();
    } finally {
      setIsSavingFields(false);
    }
  }

  async function handleRefillMarkers() {
    setStatusError(null);
    setBannerMessage(null);
    setIsRefilling(true);
    try {
      const result = await refillClientMarkersAction({ id: clientState.id });
      if (!result.ok) {
        setStatusError(result.error.message);
        return;
      }
      setBannerMessage(
        result.data.refilledDocumentsCount > 0
          ? `Re-filled missing markers in ${result.data.refilledDocumentsCount} document(s).`
          : "No filled values matched remaining [Label] markers.",
      );
      router.refresh();
    } finally {
      setIsRefilling(false);
    }
  }

  async function handleConfirmDelete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleteError(null);
    setIsDeleting(true);
    try {
      const result = await deleteClientAction({
        id: clientState.id,
        confirmName: confirmDeleteText,
      });
      if (!result.ok) {
        setDeleteError(result.error.message);
        return;
      }
      router.push("/clients");
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  }

  function openAddDocDialog() {
    const firstTemplate = templates[0];
    setSelectedTemplateId(firstTemplate?.id ?? "");
    setNewDocTitle("");
    setNewDocShowInPortal(firstTemplate?.defaultShowInPortal ?? false);
    setAddDocError(null);
    setAddDocOpen(true);
  }

  async function handleAddDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTemplateId) {
      setAddDocError("Please choose a template.");
      return;
    }
    setAddDocError(null);
    setIsAddingDoc(true);
    try {
      const result = await createDocumentFromTemplateAction({
        clientId: clientState.id,
        templateId: selectedTemplateId,
        title: newDocTitle.trim() || undefined,
        showInPortal: newDocShowInPortal,
      });
      if (!result.ok) {
        setAddDocError(result.error.message);
        return;
      }
      setAddDocOpen(false);
      router.push(`/clients/${clientState.id}/documents/${result.data.id}`);
    } finally {
      setIsAddingDoc(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-white p-5 shadow-xs">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/clients"
              className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}
              aria-label="Back to clients"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
              {clientState.clientName}
            </h1>
            <Badge variant={clientState.status === "archived" ? "outline" : "secondary"}>
              {CLIENT_STATUS_LABELS[clientState.status]}
            </Badge>
            <Badge
              variant="outline"
              className={
                clientState.portalEnabled
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "text-zinc-500"
              }
            >
              {clientState.portalEnabled ? "Portal on" : "Portal off"}
            </Badge>
          </div>
          <p className="text-sm text-zinc-700">{clientState.projectName}</p>
          <p className="text-xs text-zinc-500" data-testid="client-said-yes-meta">
            Said yes {formatIstDateTime(clientState.saidYesAt)} (
            {formatElapsedSince(
              clientState.saidYesAt,
              initialNowIso ? new Date(initialNowIso) : new Date(clientState.saidYesAt),
            )}
            ) · Start {formatIstDate(clientState.startDate)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="client-status-select">
            Client status
          </label>
          <select
            id="client-status-select"
            value={clientState.status}
            onChange={(event) => void handleStatusChange(event.target.value as ClientStatusValue)}
            className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {CLIENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {CLIENT_STATUS_LABELS[status]}
              </option>
            ))}
          </select>

          <a
            href={`/p/${clientState.portalToken}?preview=1`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <ExternalLink className="size-3.5" />
            Preview portal
          </a>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleCopyPortalLink()}
          >
            {copiedLink ? (
              <>
                <Check className="size-3.5 text-emerald-600" />
                Copied portal link
              </>
            ) : (
              <>
                <Copy className="size-3.5" />
                Copy portal link
              </>
            )}
          </Button>

          <Button type="button" variant="outline" size="sm" onClick={openResetPinDialog}>
            <KeyRound className="size-3.5" />
            Reset PIN
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isTogglingPortal}
            onClick={() => void handleTogglePortalEnabled()}
          >
            {clientState.portalEnabled ? "Turn portal off" : "Turn portal on"}
          </Button>

          <Button type="button" variant="outline" size="sm" onClick={openEditDialog}>
            <Edit3 className="size-3.5" />
            Edit fields
          </Button>

          <Link
            href={`/clients/new?from=${clientState.id}`}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <Copy className="size-3.5" />
            Duplicate
          </Link>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => {
              setConfirmDeleteText("");
              setDeleteError(null);
              setDeleteOpen(true);
            }}
          >
            <Trash2 className="size-3.5" />
            Delete client
          </Button>
        </div>
      </div>

      {statusError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {statusError}
        </div>
      ) : null}

      {bannerMessage ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {bannerMessage}
        </div>
      ) : null}

      {missingFieldValues.length > 0 || totalMissingMarkersInDocs > 0 ? (
        <div
          role="status"
          data-testid="missing-fields-banner"
          className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
            <div className="space-y-1">
              <p className="font-medium">
                {missingFieldValues.length > 0
                  ? `${missingFieldValues.length} client field${missingFieldValues.length === 1 ? " is" : "s are"} blank`
                  : "Unfilled [Label] markers present in documents"}
                {totalMissingMarkersInDocs > 0
                  ? ` · ${totalMissingMarkersInDocs} missing marker${totalMissingMarkersInDocs === 1 ? "" : "s"} across ${docsWithMissingMarkers.length} document${docsWithMissingMarkers.length === 1 ? "" : "s"}`
                  : ""}
              </p>
              {missingFieldValues.length > 0 ? (
                <p className="text-xs text-amber-800">
                  Missing fields: {missingFieldValues.map((item) => item.label).join(", ")}.
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={openEditDialog}>
              Fill missing fields
            </Button>
            {totalMissingMarkersInDocs > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isRefilling}
                onClick={() => void handleRefillMarkers()}
              >
                <RefreshCw className="size-3.5" />
                {isRefilling ? "Re-filling..." : "Re-fill missing markers"}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      <Tabs defaultValue="documents" className="space-y-4">
        <TabsList>
          <TabsTrigger value="documents">Documents ({documentsState.length})</TabsTrigger>
          <TabsTrigger value="checklist">Checklist ({checklistItems.length})</TabsTrigger>
          <TabsTrigger value="timeline">Timeline ({timelineItems.length})</TabsTrigger>
          <TabsTrigger value="fields">Fields</TabsTrigger>
          <TabsTrigger value="activity">Activity ({activityLogs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="documents">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">Generated documents</CardTitle>
              {templates.length > 0 ? (
                <Button type="button" variant="outline" size="sm" onClick={openAddDocDialog}>
                  <Plus className="size-3.5" />
                  Add document
                </Button>
              ) : null}
            </CardHeader>
            <CardContent>
              {documentsState.length === 0 ? (
                <p className="py-6 text-sm text-zinc-500">No documents for this client yet.</p>
              ) : (
                <ul className="divide-y divide-zinc-200">
                  {documentsState.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <FileText className="size-4 shrink-0 text-zinc-400" />
                          <Link
                            href={`/clients/${clientState.id}/documents/${doc.id}`}
                            className="font-medium text-zinc-900 hover:underline"
                          >
                            {doc.title}
                          </Link>
                          <Badge variant="secondary">{TEMPLATE_KIND_LABELS[doc.kind]}</Badge>
                          {doc.showInPortal ? (
                            <Badge
                              variant="outline"
                              className="border-emerald-200 bg-emerald-50 text-xs text-emerald-800"
                            >
                              <Eye className="mr-1 size-3" />
                              In portal
                            </Badge>
                          ) : null}
                          {doc.lockedAt ? (
                            <Badge
                              variant="outline"
                              className="border-blue-200 bg-blue-50 text-xs text-blue-800"
                            >
                              <Lock className="mr-1 size-3" />
                              {doc.acceptedByName ? `Accepted by ${doc.acceptedByName}` : "Locked"}
                            </Badge>
                          ) : null}
                          {doc.missingCount > 0 ? (
                            <Badge
                              variant="outline"
                              className="border-amber-300 bg-amber-50 text-xs text-amber-900"
                            >
                              {doc.missingCount} missing
                            </Badge>
                          ) : null}
                        </div>
                        <p className="pl-6 text-xs text-zinc-500">
                          Updated {formatIstDateTime(doc.updatedAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant={doc.showInPortal ? "secondary" : "outline"}
                          size="sm"
                          aria-pressed={doc.showInPortal}
                          disabled={togglingDocId === doc.id}
                          onClick={() => void handleToggleDocShowInPortal(doc)}
                        >
                          {doc.showInPortal ? (
                            <>
                              <EyeOff className="size-3.5" />
                              Hide from portal
                            </>
                          ) : (
                            <>
                              <Eye className="size-3.5" />
                              Show in portal
                            </>
                          )}
                        </Button>
                        <Link
                          href={`/clients/${clientState.id}/documents/${doc.id}`}
                          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                        >
                          Open
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="checklist">
          <ChecklistTabPanel
            clientId={clientState.id}
            saidYesAt={clientState.saidYesAt}
            initialNowIso={initialNowIso ?? clientState.saidYesAt}
            initialItems={checklistItems}
          />
        </TabsContent>

        <TabsContent value="timeline">
          <TimelineTabPanel
            clientId={clientState.id}
            startDate={clientState.startDate}
            initialItems={timelineItems}
          />
        </TabsContent>

        <TabsContent value="fields">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Stored field values</CardTitle>
              <Button type="button" variant="outline" size="sm" onClick={openEditDialog}>
                Edit fields
              </Button>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-zinc-200 text-sm">
                {fields
                  .filter((field) => field.archivedAt === null)
                  .map((field) => {
                    const value = clientState.fieldValues[field.key] ?? "";
                    return (
                      <div key={field.id} className="grid gap-1 py-2.5 sm:grid-cols-3">
                        <dt className="font-medium text-zinc-600">{field.label}</dt>
                        <dd className="whitespace-pre-line text-zinc-900 sm:col-span-2">
                          {value.trim() ? (
                            value
                          ) : (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900">
                              [{field.label}]
                            </span>
                          )}
                        </dd>
                      </div>
                    );
                  })}
              </dl>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent activity</CardTitle>
            </CardHeader>
            <CardContent>
              {activityLogs.length === 0 ? (
                <p className="py-4 text-sm text-zinc-500">No activity recorded yet.</p>
              ) : (
                <ul className="divide-y divide-zinc-200 text-sm" data-testid="activity-log-list">
                  {(() => {
                    const docsById = new Map(
                      documentsState.map((doc) => [doc.id, { id: doc.id, title: doc.title }]),
                    );
                    return activityLogs.map((entry) => {
                      const formatted = formatActivityEntry(entry, clientState.id, docsById);
                      return (
                        <li
                          key={formatted.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                        >
                          <div className="min-w-0 flex-1 text-sm text-zinc-800">
                            <span className="font-medium text-zinc-950">{formatted.actor}</span>{" "}
                            <span>{formatted.description}</span>
                            {formatted.targetHref && formatted.targetLabel ? (
                              <>
                                {" "}
                                <Link
                                  href={formatted.targetHref}
                                  className="font-medium text-blue-700 hover:underline"
                                >
                                  Open
                                </Link>
                              </>
                            ) : formatted.targetDeleted ? (
                              <span className="ml-1.5 text-xs text-zinc-500">(deleted)</span>
                            ) : null}
                          </div>
                          <span className="shrink-0 text-xs text-zinc-500">
                            {formatIstDateTime(formatted.at)}
                          </span>
                        </li>
                      );
                    });
                  })()}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit client fields</DialogTitle>
            <DialogDescription>
              Existing generated document snapshots remain unchanged unless you opt in to re-fill
              matching [Label] markers.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveFields} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="edit-client-name">Client Name</Label>
                <Input
                  id="edit-client-name"
                  value={editClientName}
                  onChange={(event) => setEditClientName(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-project-name">Project Name</Label>
                <Input
                  id="edit-project-name"
                  value={editProjectName}
                  onChange={(event) => setEditProjectName(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-said-yes-at">Said Yes (IST)</Label>
                <Input
                  id="edit-said-yes-at"
                  type="datetime-local"
                  value={editSaidYesAt}
                  onChange={(event) => setEditSaidYesAt(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-start-date">Start Date</Label>
                <Input
                  id="edit-start-date"
                  type="date"
                  value={editStartDate}
                  onChange={(event) => setEditStartDate(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {activeCustomFields.map((field) => (
                <div
                  key={field.id}
                  className={cn("space-y-1", field.type === "long_text" ? "sm:col-span-2" : "")}
                >
                  <Label htmlFor={`edit-field-${field.key}`}>
                    {field.label}
                    {field.required ? <span className="ml-1 text-red-600">*</span> : null}
                  </Label>
                  {field.type === "long_text" ? (
                    <Textarea
                      id={`edit-field-${field.key}`}
                      rows={2}
                      value={editFieldValues[field.key] ?? ""}
                      onChange={(event) =>
                        setEditFieldValues((prev) => ({
                          ...prev,
                          [field.key]: event.target.value,
                        }))
                      }
                    />
                  ) : (
                    <Input
                      id={`edit-field-${field.key}`}
                      value={editFieldValues[field.key] ?? ""}
                      onChange={(event) =>
                        setEditFieldValues((prev) => ({
                          ...prev,
                          [field.key]: event.target.value,
                        }))
                      }
                    />
                  )}
                </div>
              ))}
            </div>

            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <Checkbox
                checked={editRefillMarkers}
                onCheckedChange={(checked) => setEditRefillMarkers(Boolean(checked))}
              />
              Re-fill matching [Label] missing markers in unlocked documents
            </label>

            {editError ? (
              <p role="alert" className="text-sm text-red-600">
                {editError}
              </p>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSavingFields}>
                {isSavingFields ? "Saving..." : "Save client fields"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {clientState.clientName}?</DialogTitle>
            <DialogDescription>
              This permanently removes the client, all generated documents, checklist items,
              timeline, and portal link. Type{" "}
              <strong className="text-zinc-900">{clientState.clientName}</strong> below to confirm.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmDelete} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="delete-confirm-input">Client name</Label>
              <Input
                id="delete-confirm-input"
                value={confirmDeleteText}
                onChange={(event) => setConfirmDeleteText(event.target.value)}
                placeholder={clientState.clientName}
                autoComplete="off"
              />
            </div>

            {deleteError ? (
              <p role="alert" className="text-sm text-red-600">
                {deleteError}
              </p>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={!canDelete || isDeleting}>
                {isDeleting ? "Deleting..." : "Confirm permanent delete"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={addDocOpen} onOpenChange={setAddDocOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add document from template</DialogTitle>
            <DialogDescription>
              Generates a new editable document snapshot filled with {clientState.clientName}’s
              current field values and timeline.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddDocument} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="add-doc-template">Template</Label>
              <select
                id="add-doc-template"
                value={selectedTemplateId}
                onChange={(event) => {
                  const tpl = templates.find((t) => t.id === event.target.value);
                  setSelectedTemplateId(event.target.value);
                  if (tpl) {
                    setNewDocShowInPortal(tpl.defaultShowInPortal);
                  }
                }}
                className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name} ({TEMPLATE_KIND_LABELS[tpl.kind]})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="add-doc-title">Title (optional override)</Label>
              <Input
                id="add-doc-title"
                value={newDocTitle}
                onChange={(event) => setNewDocTitle(event.target.value)}
                placeholder="Defaults to template name (or Progress update – today)"
                maxLength={160}
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <Checkbox
                checked={newDocShowInPortal}
                onCheckedChange={(checked) => setNewDocShowInPortal(Boolean(checked))}
              />
              Show in client portal immediately
            </label>

            {addDocError ? (
              <p role="alert" className="text-sm text-red-600">
                {addDocError}
              </p>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddDocOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isAddingDoc}>
                {isAddingDoc ? "Generating..." : "Create & open document"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={resetPinOpen} onOpenChange={setResetPinOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset portal PIN</DialogTitle>
            <DialogDescription>
              Generates a new random 6-digit PIN for {clientState.clientName} and clears any failed
              attempt lock immediately. The previous PIN stops working right away.
            </DialogDescription>
          </DialogHeader>

          {newPortalPin ? (
            <div className="space-y-3 py-2">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-center">
                <p className="text-xs font-medium text-emerald-800 uppercase">New portal PIN</p>
                <p
                  data-testid="reset-portal-pin-value"
                  className="mt-1 font-mono text-2xl font-bold tracking-widest text-emerald-950"
                >
                  {newPortalPin}
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  Shown once only. We store only a salted scrypt hash.
                </p>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => void handleCopyNewPin()}>
                  <Copy className="size-3.5" />
                  {copiedNewPin ? "Copied PIN" : "Copy PIN"}
                </Button>
                <Button type="button" onClick={() => setResetPinOpen(false)}>
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-3 py-2">
              {resetPinError ? (
                <p role="alert" className="text-sm text-red-600">
                  {resetPinError}
                </p>
              ) : null}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setResetPinOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={isResettingPin}
                  onClick={() => void handleResetPortalPin()}
                >
                  {isResettingPin ? "Resetting..." : "Generate new PIN"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
