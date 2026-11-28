import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";
import pdfmake from "pdfmake";
import { toDocxBuffer } from "@/lib/render/to-docx";
import { toPdfMakeDefinition } from "@/lib/render/to-pdfmake";
import { sanitizeExportFilename, type DocumentExportOptions } from "@/lib/render/types";
import { sanitizeTiptapDoc } from "@/lib/tiptap/schema";
import type { ClientDocumentSummaryDto } from "@/server/dal/documents";
import type { ClientDetailDto, SettingsDto } from "@/server/dal/dto";

let fontsInitialized = false;

function ensurePdfMakeInitialized() {
  if (fontsInitialized) {
    return;
  }

  const fontDir = path.join(process.cwd(), "node_modules", "pdfmake", "fonts", "Roboto");
  pdfmake.setUrlAccessPolicy(() => false);
  pdfmake.setLocalAccessPolicy(() => false);
  pdfmake.setFonts({
    Roboto: {
      normal: readFileSync(path.join(fontDir, "Roboto-Regular.ttf")) as unknown as string,
      bold: readFileSync(path.join(fontDir, "Roboto-Medium.ttf")) as unknown as string,
      italics: readFileSync(path.join(fontDir, "Roboto-Italic.ttf")) as unknown as string,
      bolditalics: readFileSync(path.join(fontDir, "Roboto-MediumItalic.ttf")) as unknown as string,
    },
  });
  fontsInitialized = true;
}

export function buildDocumentExportOptions(params: {
  document: Pick<ClientDocumentSummaryDto, "title" | "acceptedAt" | "acceptedByName"> & {
    acceptedIp?: string | null;
  };
  client: Pick<ClientDetailDto, "clientName" | "projectName">;
  settings: SettingsDto;
}): DocumentExportOptions {
  return {
    title: params.document.title,
    clientName: params.client.clientName,
    projectName: params.client.projectName,
    brand: {
      companyName: params.settings.companyName,
      logoDataUrl: params.settings.logoDataUrl,
      brandColor: params.settings.brandColor,
      contactEmail: params.settings.contactEmail,
      contactPhone: params.settings.contactPhone,
      address: params.settings.address,
    },
    acceptance:
      params.document.acceptedAt && params.document.acceptedByName
        ? {
            typedName: params.document.acceptedByName,
            acceptedAtIso: params.document.acceptedAt,
            ip: params.document.acceptedIp ?? null,
          }
        : null,
  };
}

export async function renderClientDocumentPdf(
  content: unknown,
  options: DocumentExportOptions,
): Promise<{ buffer: Buffer; filename: string }> {
  ensurePdfMakeInitialized();
  const doc = sanitizeTiptapDoc(content);
  const definition = toPdfMakeDefinition(doc, options);
  const created = pdfmake.createPdf(definition);
  const buffer = await created.getBuffer();
  return {
    buffer,
    filename: sanitizeExportFilename(options.clientName, options.title, "pdf"),
  };
}

export async function renderClientDocumentDocx(
  content: unknown,
  options: DocumentExportOptions,
): Promise<{ buffer: Buffer; filename: string }> {
  const doc = sanitizeTiptapDoc(content);
  const buffer = await toDocxBuffer(doc, options);
  return {
    buffer,
    filename: sanitizeExportFilename(options.clientName, options.title, "docx"),
  };
}
