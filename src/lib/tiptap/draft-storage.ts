import { sanitizeTiptapDoc, validateTiptapDoc, type TiptapDoc } from "@/lib/tiptap/schema";

export interface StoredLocalDraft {
  content: TiptapDoc;
  savedAt: number;
}

const draftListeners = new Map<string, Set<() => void>>();

function notifyDraftListeners(key: string) {
  const listeners = draftListeners.get(key);
  if (!listeners) return;
  for (const listener of listeners) {
    listener();
  }
}

export function getDocumentDraftStorageKey(documentId: string): string {
  return `doc-draft:${documentId}`;
}

export function subscribeLocalDraft(key: string | undefined, callback: () => void): () => void {
  if (!key || typeof window === "undefined") {
    return () => {};
  }

  let listeners = draftListeners.get(key);
  if (!listeners) {
    listeners = new Set();
    draftListeners.set(key, listeners);
  }
  listeners.add(callback);

  function handleStorage(event: StorageEvent) {
    if (event.key === key) {
      callback();
    }
  }
  window.addEventListener("storage", handleStorage);

  return () => {
    listeners?.delete(callback);
    if (listeners && listeners.size === 0) {
      draftListeners.delete(key);
    }
    window.removeEventListener("storage", handleStorage);
  };
}

export function readRawLocalDraft(key: string | undefined): string | null {
  if (!key || typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function parseLocalDraft(raw: string | null): StoredLocalDraft | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as { content?: unknown; savedAt?: unknown };
    const validated = validateTiptapDoc(parsed.content);
    if (!validated.ok) {
      return null;
    }
    return {
      content: sanitizeTiptapDoc(validated.doc),
      savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function readLocalDraft(key: string | undefined): StoredLocalDraft | null {
  return parseLocalDraft(readRawLocalDraft(key));
}

export function writeLocalDraft(key: string | undefined, doc: TiptapDoc): void {
  if (!key || typeof window === "undefined") {
    return;
  }
  try {
    const payload: StoredLocalDraft = {
      content: sanitizeTiptapDoc(doc),
      savedAt: Date.now(),
    };
    window.localStorage.setItem(key, JSON.stringify(payload));
    notifyDraftListeners(key);
  } catch {
    // Ignore storage quota or disabled storage errors cleanly.
  }
}

export function clearLocalDraft(key: string | undefined): void {
  if (!key || typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(key);
    notifyDraftListeners(key);
  } catch {
    // Ignore cleanup errors cleanly.
  }
}
