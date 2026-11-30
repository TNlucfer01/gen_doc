"use client";

import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Lock,
  Save,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TiptapEditor } from "@/components/editor/tiptap-editor";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { tiptapToHtml } from "@/lib/render/to-html";
import { tiptapToText } from "@/lib/render/to-text";
import { TEMPLATE_KIND_LABELS } from "@/lib/templates";
import { formatIstDateTime } from "@/lib/time";
import { clearLocalDraft, getDocumentDraftStorageKey } from "@/lib/tiptap/draft-storage";
import { sanitizeTiptapDoc, type TiptapDoc } from "@/lib/tiptap/schema";
import { cn } from "@/lib/utils";
import {
  deleteClientDocumentAction,
  recordDocumentTextExportAction,
  toggleDocumentPortalVisibilityAction,
  updateClientDocumentAction,
} from "@/server/actions/documents";
import type { ClientDocumentSummaryDto } from "@/server/dal/documents";
import type { ClientDetailDto } from "@/server/dal/dto";

interface DocumentEditorClientProps {
  initialDocument: ClientDocumentSummaryDto;
  client: Pick<ClientDetailDto, "id" | "clientName" | "projectName">;
}

export function DocumentEditorClient({ initialDocument, client }: DocumentEditorClientProps) {
  const router = useRouter();
  const [docState, setDocState] = useState<ClientDocumentSummaryDto>(initialDocument);
  const [title, setTitle] = useState(initialDocument.title);
  const [doc, setDoc] = useState<TiptapDoc>(() => sanitizeTiptapDoc(initialDocument.content));
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingVisibility, setIsTogglingVisibility] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [copyFallbackOpen, setCopyFallbackOpen] = useState(false);
  const [fallbackPlainText, setFallbackPlainText] = useState("");

  const isLocked = docState.lockedAt !== null;

  const latestRef = useRef({ title, doc });
  useEffect(() => {
    latestRef.current = { title, doc };
  }, [title, doc]);

  async function saveDocument(nextDoc?: TiptapDoc) {
    if (isLocked) {
      return;
    }
    const trimmedTitle = latestRef.current.title.trim();
    if (!trimmedTitle) {
      setErrorMessage("Document title cannot be empty.");
      throw new Error("Document title cannot be empty.");
    }

    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const result = await updateClientDocumentAction({
        id: docState.id,
        title: trimmedTitle,
        content: nextDoc ?? latestRef.current.doc,
      });
      if (!result.ok) {
        setErrorMessage(result.error.message);
        throw new Error(result.error.message);
      }
      setDocState(result.data);
      clearLocalDraft(getDocumentDraftStorageKey(docState.id));
      setStatusMessage("Document saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAutosave(updatedDoc: TiptapDoc) {
    setDoc(updatedDoc);
    if (isLocked || !latestRef.current.title.trim()) {
      return;
    }
    await saveDocument(updatedDoc);
  }

  async function handleToggleShowInPortal() {
    setErrorMessage(null);
    setIsTogglingVisibility(true);
    try {
      const result = await toggleDocumentPortalVisibilityAction({
        id: docState.id,
        showInPortal: !docState.showInPortal,
      });
      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }
      setDocState(result.data);
      router.refresh();
    } finally {
      setIsTogglingVisibility(false);
    }
  }

  async function handleDelete() {
    if (isLocked) {
      return;
    }
    setErrorMessage(null);
    setIsDeleting(true);
    try {
      const result = await deleteClientDocumentAction({ id: docState.id });
      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }
      router.push(`/clients/${client.id}`);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleCopyAsText() {
    const currentDoc = latestRef.current.doc;
    const plain = tiptapToText(currentDoc);
    const html = tiptapToHtml(currentDoc);

    let copied = false;
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/plain": new Blob([plain], { type: "text/plain" }),
            "text/html": new Blob([html], { type: "text/html" }),
          }),
        ]);
        copied = true;
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(plain);
        copied = true;
      }
    } catch {
      copied = false;
    }

    void recordDocumentTextExportAction({ id: docState.id, format: "text" }).catch(() => {});

    if (copied) {
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
      return;
    }

    setFallbackPlainText(plain);
    setCopyFallbackOpen(true);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white p-4 shadow-xs">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
          <Link
            href={`/clients/${client.id}`}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <ArrowLeft className="size-3.5" />
            {client.clientName}
          </Link>

          <Input
            aria-label="Document title"
            value={title}
            disabled={isLocked}
            onChange={(event) => setTitle(event.target.value)}
            className="max-w-sm font-medium"
            maxLength={160}
          />

          <Badge variant="secondary">{TEMPLATE_KIND_LABELS[docState.kind]}</Badge>
          {isLocked ? (
            <Badge
              variant="outline"
              className="border-blue-200 bg-blue-50 text-blue-800"
              data-testid="document-locked-badge"
            >
              <Lock className="mr-1 size-3" />
              Locked
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/documents/${docState.id}/pdf`}
            download
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <Download className="size-3.5" />
            Download PDF
          </a>
          <a
            href={`/api/documents/${docState.id}/docx`}
            download
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <Download className="size-3.5" />
            Download Word
          </a>
          <Button type="button" variant="outline" size="sm" onClick={() => void handleCopyAsText()}>
            {copiedText ? (
              <>
                <Check className="size-3.5 text-emerald-600" />
                Copied text
              </>
            ) : (
              <>
                <Copy className="size-3.5" />
                Copy as text
              </>
            )}
          </Button>
          <Button
            type="button"
            variant={docState.showInPortal ? "secondary" : "outline"}
            size="sm"
            disabled={isTogglingVisibility}
            onClick={() => void handleToggleShowInPortal()}
          >
            {docState.showInPortal ? (
              <>
                <Eye className="size-3.5 text-emerald-700" />
                Shown in portal
              </>
            ) : (
              <>
                <EyeOff className="size-3.5" />
                Hidden from portal
              </>
            )}
          </Button>

          {!isLocked ? (
            <>
              <Button
                type="button"
                size="sm"
                disabled={isSaving}
                onClick={() => {
                  void saveDocument().catch(() => {});
                }}
              >
                <Save className="size-3.5" />
                {isSaving ? "Saving..." : "Save"}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="size-3.5" />
                Delete
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {isLocked ? (
        <div
          role="status"
          data-testid="locked-document-banner"
          className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-950"
        >
          <Lock className="mt-0.5 size-4 shrink-0 text-blue-700" />
          <div>
            <p className="font-medium">This document is locked (read-only).</p>
            <p className="mt-0.5 text-xs text-blue-800">
              {docState.acceptedByName && docState.acceptedAt
                ? `Accepted by ${docState.acceptedByName} on ${formatIstDateTime(docState.acceptedAt)}. Exports remain available; create a new document from template if revisions are needed.`
                : "Locked documents cannot be edited or deleted. Exports remain available."}
            </p>
          </div>
        </div>
      ) : null}

      {!isLocked && docState.missingCount > 0 ? (
        <div
          role="status"
          data-testid="document-missing-markers-banner"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
          <div>
            <p className="font-medium">
              {docState.missingCount} missing marker{docState.missingCount === 1 ? "" : "s"} in this
              document
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              Highlighted markers ({docState.missingLabels.join(", ")}) can be edited directly below
              or filled via client fields.
            </p>
          </div>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      ) : null}

      {statusMessage ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          {statusMessage}
        </div>
      ) : null}

      <TiptapEditor
        initialContent={doc}
        editable={!isLocked}
        highlightMissingMarkers={true}
        draftStorageKey={isLocked ? undefined : getDocumentDraftStorageKey(docState.id)}
        autosaveMs={2000}
        onChange={setDoc}
        onAutosave={isLocked ? undefined : handleAutosave}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {docState.title}?</DialogTitle>
            <DialogDescription>
              This removes this generated document permanently from {client.clientName}. You can
              always add a fresh copy from its template later.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={() => void handleDelete()}
            >
              {isDeleting ? "Deleting..." : "Delete document"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={copyFallbackOpen} onOpenChange={setCopyFallbackOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Copy document text</DialogTitle>
            <DialogDescription>
              Clipboard access was blocked by your browser. Select and copy the formatted plain text
              below.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            readOnly
            data-testid="copy-fallback-textarea"
            value={fallbackPlainText}
            rows={10}
            className="font-mono text-xs"
            onFocus={(event) => event.currentTarget.select()}
          />
          <DialogFooter>
            <Button type="button" onClick={() => setCopyFallbackOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
