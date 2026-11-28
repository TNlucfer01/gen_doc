import { z } from "zod";
import { NewClientForm } from "@/components/clients/new-client-form";
import { extractDuplicateClientFieldValues } from "@/lib/clients";
import { toIstDateInputString, toIstDateTimeLocalInputString } from "@/lib/time";
import { requireFounderSession } from "@/server/auth-session";
import { getClientById } from "@/server/dal/clients";
import { listFields } from "@/server/dal/fields";
import { getSettings } from "@/server/dal/settings";

interface NewClientPageProps {
  searchParams: Promise<{ from?: string }>;
}

export default async function NewClientPage({ searchParams }: NewClientPageProps) {
  await requireFounderSession();
  const { from } = await searchParams;
  const [fields, currentSettings] = await Promise.all([listFields(false), getSettings()]);

  let initialFieldValues: Record<string, string> | undefined;
  let duplicatedFromName: string | null = null;
  if (from && z.string().uuid().safeParse(from).success) {
    const sourceClient = await getClientById(from);
    if (sourceClient) {
      initialFieldValues = extractDuplicateClientFieldValues(sourceClient.fieldValues, fields);
      duplicatedFromName = sourceClient.clientName;
    }
  }

  const now = new Date();

  return (
    <NewClientForm
      fields={fields}
      defaultBookingUrl={currentSettings.defaultBookingUrl}
      defaultSaidYesAt={toIstDateTimeLocalInputString(now)}
      defaultStartDate={toIstDateInputString(now)}
      initialFieldValues={initialFieldValues}
      duplicatedFromName={duplicatedFromName}
    />
  );
}
