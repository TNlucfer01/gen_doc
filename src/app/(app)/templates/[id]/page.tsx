import { notFound } from "next/navigation";
import { TemplateEditorClient } from "@/components/templates/template-editor-client";
import { requireFounderSession } from "@/server/auth-session";
import { listFields } from "@/server/dal/fields";
import { getSettings } from "@/server/dal/settings";
import { getTemplateById } from "@/server/dal/templates";

interface TemplateEditorPageProps {
  params: Promise<{ id: string }>;
}

export default async function TemplateEditorPage({ params }: TemplateEditorPageProps) {
  await requireFounderSession();
  const { id } = await params;

  const [templateRow, fields, currentSettings] = await Promise.all([
    getTemplateById(id),
    listFields(true),
    getSettings(),
  ]);

  if (!templateRow) {
    notFound();
  }

  return (
    <TemplateEditorClient
      initialTemplate={templateRow}
      fields={fields}
      settings={currentSettings}
    />
  );
}
