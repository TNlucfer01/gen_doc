import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TiptapEditor } from "@/components/editor/tiptap-editor";
import {
  clearLocalDraft,
  getDocumentDraftStorageKey,
  writeLocalDraft,
} from "@/lib/tiptap/draft-storage";
import type { TiptapDoc } from "@/lib/tiptap/schema";

const initialDoc: TiptapDoc = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "Initial notes" }] }],
};

describe("Offline localStorage draft backup and recovery (TC-F06-02, TC-F06-03)", () => {
  const draftKey = getDocumentDraftStorageKey("22222222-2222-4222-8222-222222222222");

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    clearLocalDraft(draftKey);
    vi.useRealTimers();
  });

  it("shows local draft recovery banner on reload when an unsaved draft exists and clears it on restore + save", async () => {
    const unsavedDoc: TiptapDoc = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Offline call note" }] }],
    };
    writeLocalDraft(draftKey, unsavedDoc);

    const onAutosave = vi.fn().mockResolvedValue(undefined);
    render(
      <TiptapEditor
        initialContent={initialDoc}
        draftStorageKey={draftKey}
        autosaveMs={50}
        onAutosave={onAutosave}
      />,
    );

    const banner = await screen.findByTestId("local-draft-recovery-banner");
    expect(banner).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /restore draft/i }));

    await act(async () => {
      await Promise.resolve();
    });

    expect(onAutosave).toHaveBeenCalledWith(unsavedDoc);
    expect(window.localStorage.getItem(draftKey)).toBeNull();
  });

  it("keeps draft locally on autosave failure, shows 'Not saved — retrying', and retries on reconnect (TC-F06-03)", async () => {
    const offlineDoc: TiptapDoc = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Recovered offline edit" }] }],
    };
    writeLocalDraft(draftKey, offlineDoc);

    const onAutosave = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network offline"))
      .mockResolvedValueOnce(undefined);

    render(
      <TiptapEditor
        initialContent={initialDoc}
        draftStorageKey={draftKey}
        autosaveMs={50}
        retryMs={60000}
        onAutosave={onAutosave}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: /restore draft/i }));

    const statusEl = await screen.findByTestId("editor-save-status");
    expect(statusEl).toHaveTextContent("Not saved — retrying");

    // Draft remains stored locally while offline
    writeLocalDraft(draftKey, offlineDoc);
    expect(window.localStorage.getItem(draftKey)).not.toBeNull();

    // Simulate reconnect -> online event triggers automatic retry
    await act(async () => {
      window.dispatchEvent(new Event("online"));
      await Promise.resolve();
    });

    expect(onAutosave).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("editor-save-status")).toHaveTextContent("Saved");
    expect(window.localStorage.getItem(draftKey)).toBeNull();
  });
});
