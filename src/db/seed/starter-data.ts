import type { TiptapDoc, TiptapMark, TiptapNode } from "../../lib/tiptap/schema";
import type { ChecklistSection, FieldType, TemplateKind } from "../../server/dal/dto";

export interface StarterFieldSeed {
  id: string;
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  defaultValue: string | null;
  system: boolean;
  sort: number;
}

export interface StarterTemplateSeed {
  id: string;
  name: string;
  kind: TemplateKind;
  autoCreate: boolean;
  defaultShowInPortal: boolean;
  sort: number;
  content: TiptapDoc;
}

export interface StarterChecklistItemSeed {
  id: string;
  section: ChecklistSection;
  groupLabel: string;
  label: string;
  dueOffsetMinutes: number;
  templateId: string | null;
  sort: number;
  marker?: "agreement_signed" | "deposit_paid";
}

export interface StarterTimelineItemSeed {
  id: string;
  label: string;
  dayOffset: number;
  sort: number;
}

function t(text: string, marks?: TiptapMark[]): TiptapNode {
  return marks ? { type: "text", text, marks } : { type: "text", text };
}

function b(text: string): TiptapNode {
  return t(text, [{ type: "bold" }]);
}

function f(key: string): TiptapNode {
  return { type: "field", attrs: { key } };
}

function p(...children: TiptapNode[]): TiptapNode {
  return children.length > 0 ? { type: "paragraph", content: children } : { type: "paragraph" };
}

function h(level: 1 | 2 | 3, ...children: TiptapNode[]): TiptapNode {
  return { type: "heading", attrs: { level }, content: children };
}

function ul(...items: TiptapNode[][]): TiptapNode {
  return {
    type: "bulletList",
    content: items.map((nodes) => ({
      type: "listItem",
      content: [p(...nodes)],
    })),
  };
}

function ol(...items: TiptapNode[][]): TiptapNode {
  return {
    type: "orderedList",
    content: items.map((nodes) => ({
      type: "listItem",
      content: [p(...nodes)],
    })),
  };
}

function table(headers: string[], rows: TiptapNode[][][]): TiptapNode {
  return {
    type: "table",
    content: [
      {
        type: "tableRow",
        content: headers.map((header) => ({
          type: "tableHeader",
          content: [p(b(header))],
        })),
      },
      ...rows.map((cells) => ({
        type: "tableRow",
        content: cells.map((cellNodes) => ({
          type: "tableCell",
          content: [p(...cellNodes)],
        })),
      })),
    ],
  };
}

export const STARTER_SETTINGS = {
  id: "00000000-0000-4000-8000-000000000001",
  companyName: "Your Company",
  brandColor: "#2563eb",
} as const;

export const STARTER_TEMPLATE_IDS = {
  agreement: "00000000-0000-4000-8000-000000000201",
  invoice: "00000000-0000-4000-8000-000000000202",
  welcome: "00000000-0000-4000-8000-000000000203",
  portalIntro: "00000000-0000-4000-8000-000000000204",
  bookingMsg: "00000000-0000-4000-8000-000000000205",
  confirmationMsg: "00000000-0000-4000-8000-000000000206",
  strategyAgenda: "00000000-0000-4000-8000-000000000207",
  strategyNotes: "00000000-0000-4000-8000-000000000208",
  recapMsg: "00000000-0000-4000-8000-000000000209",
  projectPlan: "00000000-0000-4000-8000-000000000210",
  assetRequestMsg: "00000000-0000-4000-8000-000000000211",
  progressUpdate: "00000000-0000-4000-8000-000000000212",
} as const;

export const STARTER_FIELDS: readonly StarterFieldSeed[] = [
  {
    id: "00000000-0000-4000-8000-000000000101",
    key: "client_name",
    label: "Client Name",
    type: "text",
    required: true,
    defaultValue: null,
    system: true,
    sort: 10,
  },
  {
    id: "00000000-0000-4000-8000-000000000102",
    key: "project_name",
    label: "Project Name",
    type: "text",
    required: true,
    defaultValue: null,
    system: true,
    sort: 20,
  },
  {
    id: "00000000-0000-4000-8000-000000000103",
    key: "said_yes_at",
    label: "Said Yes Date",
    type: "datetime",
    required: true,
    defaultValue: null,
    system: true,
    sort: 30,
  },
  {
    id: "00000000-0000-4000-8000-000000000104",
    key: "start_date",
    label: "Start Date",
    type: "date",
    required: true,
    defaultValue: null,
    system: true,
    sort: 40,
  },
  {
    id: "00000000-0000-4000-8000-000000000105",
    key: "portal_link",
    label: "Portal Link",
    type: "url",
    required: false,
    defaultValue: null,
    system: true,
    sort: 50,
  },
  {
    id: "00000000-0000-4000-8000-000000000106",
    key: "contact_person",
    label: "Contact Person",
    type: "text",
    required: false,
    defaultValue: null,
    system: false,
    sort: 60,
  },
  {
    id: "00000000-0000-4000-8000-000000000107",
    key: "client_email",
    label: "Client Email",
    type: "email",
    required: false,
    defaultValue: null,
    system: false,
    sort: 70,
  },
  {
    id: "00000000-0000-4000-8000-000000000108",
    key: "client_phone",
    label: "Client Phone",
    type: "phone",
    required: false,
    defaultValue: null,
    system: false,
    sort: 80,
  },
  {
    id: "00000000-0000-4000-8000-000000000109",
    key: "scope",
    label: "Scope of Work",
    type: "long_text",
    required: true,
    defaultValue: null,
    system: false,
    sort: 90,
  },
  {
    id: "00000000-0000-4000-8000-000000000110",
    key: "fee_total",
    label: "Total Project Fee",
    type: "currency_inr",
    required: true,
    defaultValue: null,
    system: false,
    sort: 100,
  },
  {
    id: "00000000-0000-4000-8000-000000000111",
    key: "deposit_amount",
    label: "Deposit Amount",
    type: "currency_inr",
    required: true,
    defaultValue: null,
    system: false,
    sort: 110,
  },
  {
    id: "00000000-0000-4000-8000-000000000112",
    key: "invoice_number",
    label: "Invoice Number",
    type: "text",
    required: false,
    defaultValue: null,
    system: false,
    sort: 120,
  },
  {
    id: "00000000-0000-4000-8000-000000000113",
    key: "invoice_date",
    label: "Invoice Date",
    type: "date",
    required: false,
    defaultValue: null,
    system: false,
    sort: 130,
  },
  {
    id: "00000000-0000-4000-8000-000000000114",
    key: "gst_details",
    label: "GST Details",
    type: "long_text",
    required: false,
    defaultValue: "GST not applicable (edit before sending if GST registered)",
    system: false,
    sort: 140,
  },
  {
    id: "00000000-0000-4000-8000-000000000115",
    key: "bank_upi_details",
    label: "Bank / UPI Details",
    type: "long_text",
    required: false,
    defaultValue:
      "Bank Name: [Update in Settings -> Fields]\nAccount Name: [Update]\nAccount No: [Update]\nIFSC: [Update]\nUPI ID: [Update]",
    system: false,
    sort: 150,
  },
  {
    id: "00000000-0000-4000-8000-000000000116",
    key: "booking_link",
    label: "Booking Link",
    type: "url",
    required: false,
    defaultValue: null,
    system: false,
    sort: 160,
  },
  {
    id: "00000000-0000-4000-8000-000000000117",
    key: "call_time",
    label: "Strategy Call Time",
    type: "datetime",
    required: false,
    defaultValue: null,
    system: false,
    sort: 170,
  },
  {
    id: "00000000-0000-4000-8000-000000000118",
    key: "assets_needed",
    label: "Assets & Access Needed",
    type: "long_text",
    required: false,
    defaultValue:
      "Brand assets & design files\nHosting / cloud / repository invite (never send passwords via plain email)\nKey product documentation or existing user flows",
    system: false,
    sort: 180,
  },
];

export const STARTER_TEMPLATES: readonly StarterTemplateSeed[] = [
  {
    id: STARTER_TEMPLATE_IDS.agreement,
    name: "Service Agreement",
    kind: "agreement",
    autoCreate: true,
    defaultShowInPortal: true,
    sort: 10,
    content: {
      type: "doc",
      content: [
        h(1, t("Service Agreement")),
        p(
          b("Client: "),
          f("client_name"),
          t(" · "),
          b("Project: "),
          f("project_name"),
          t(" · "),
          b("Start Date: "),
          f("start_date"),
        ),
        p(
          t("This Service Agreement is entered into as of "),
          f("said_yes_at"),
          t(" between our studio and "),
          f("client_name"),
          t(" ("),
          f("contact_person"),
          t(") for the "),
          f("project_name"),
          t(" engagement."),
        ),
        h(2, t("1. Scope of Work")),
        p(f("scope")),
        h(2, t("2. Fees & Deposit Schedule")),
        ul(
          [b("Total Project Fee: "), f("fee_total")],
          [b("Initial Deposit Due Before Kickoff: "), f("deposit_amount")],
          [t("Remaining milestones are billed upon delivery as agreed in the project plan.")],
        ),
        h(2, t("3. Collaboration & Revisions")),
        p(
          t(
            "Both parties agree to timely feedback and communication. Work begins once this agreement is accepted and the initial deposit is received.",
          ),
        ),
        h(2, t("4. Acceptance")),
        p(
          t(
            "Accepting this agreement in the private client portal records your typed signature, timestamp, and confirmation lock.",
          ),
        ),
      ],
    },
  },
  {
    id: STARTER_TEMPLATE_IDS.invoice,
    name: "Deposit Invoice",
    kind: "invoice",
    autoCreate: true,
    defaultShowInPortal: true,
    sort: 20,
    content: {
      type: "doc",
      content: [
        h(1, t("Deposit Invoice")),
        p(b("Invoice No: "), f("invoice_number"), t(" · "), b("Invoice Date: "), f("invoice_date")),
        p(
          b("Billed To: "),
          f("client_name"),
          t(" ("),
          f("contact_person"),
          t(") — "),
          f("client_email"),
        ),
        p(b("Project: "), f("project_name")),
        table(
          ["Description", "Amount"],
          [
            [[t("Project kickoff deposit for "), f("project_name")], [f("deposit_amount")]],
            [[b("Total Due Now")], [f("deposit_amount")]],
          ],
        ),
        h(2, t("Tax / GST Note")),
        p(f("gst_details")),
        h(2, t("Payment Instructions (Bank / UPI)")),
        p(f("bank_upi_details")),
      ],
    },
  },
  {
    id: STARTER_TEMPLATE_IDS.welcome,
    name: "Welcome Document",
    kind: "welcome",
    autoCreate: true,
    defaultShowInPortal: true,
    sort: 30,
    content: {
      type: "doc",
      content: [
        h(1, t("Welcome to "), f("project_name")),
        p(
          t("Hi "),
          f("client_name"),
          t(", we are excited to start working together on "),
          f("project_name"),
          t(" (kickoff scheduled for "),
          f("start_date"),
          t("). Here is everything you need for week one."),
        ),
        h(2, t("Your Private Client Portal")),
        p(
          t("All your project documents and live milestones are available in your portal: "),
          f("portal_link"),
        ),
        p(b("Security note: "), t("Your 6-digit portal PIN is sent separately.")),
        h(2, t("Book Your Strategy Call")),
        p(
          t("Please choose a slot that works for you using our calendar booking page: "),
          f("booking_link"),
        ),
        h(2, t("Project Timeline")),
        p(f("timeline")),
        h(2, t("What We Need From You")),
        p(f("assets_needed")),
      ],
    },
  },
  {
    id: STARTER_TEMPLATE_IDS.portalIntro,
    name: "Client Portal Welcome",
    kind: "portal_intro",
    autoCreate: true,
    defaultShowInPortal: true,
    sort: 40,
    content: {
      type: "doc",
      content: [
        h(2, t("Welcome, "), f("client_name")),
        p(
          t("This private portal is your single home for "),
          f("project_name"),
          t(
            ". Here you can review and accept your agreement, check invoices, track milestone dates, and follow weekly progress updates.",
          ),
        ),
        p(
          b("Need to book or reschedule a call? "),
          t("Use your booking link: "),
          f("booking_link"),
        ),
      ],
    },
  },
  {
    id: STARTER_TEMPLATE_IDS.bookingMsg,
    name: "Booking Message",
    kind: "message",
    autoCreate: true,
    defaultShowInPortal: false,
    sort: 50,
    content: {
      type: "doc",
      content: [
        p(t("Hi "), f("client_name"), t(",")),
        p(
          t("Excited to kick off "),
          f("project_name"),
          t("! Could you book our 45-minute strategy & kickoff call at a convenient slot here?"),
        ),
        p(f("booking_link")),
        p(
          t(
            "Once booked, we will confirm the agenda and send any pre-call questions ahead of time.",
          ),
        ),
      ],
    },
  },
  {
    id: STARTER_TEMPLATE_IDS.confirmationMsg,
    name: "Call Confirmation Message",
    kind: "message",
    autoCreate: true,
    defaultShowInPortal: false,
    sort: 60,
    content: {
      type: "doc",
      content: [
        p(t("Hi "), f("client_name"), t(",")),
        p(
          t("Confirming our strategy call for "),
          f("project_name"),
          t(" on "),
          b(""),
          f("call_time"),
          t("."),
        ),
        p(
          t(
            "On the call we will align on core goals, user flows, technical setup, and first-week milestones. Looking forward to speaking!",
          ),
        ),
      ],
    },
  },
  {
    id: STARTER_TEMPLATE_IDS.strategyAgenda,
    name: "Strategy Call Agenda & Discovery Questions",
    kind: "strategy_agenda",
    autoCreate: true,
    defaultShowInPortal: false,
    sort: 70,
    content: {
      type: "doc",
      content: [
        h(1, t("Strategy Call Agenda — "), f("project_name")),
        p(b("Client: "), f("client_name"), t(" · "), b("Call Time: "), f("call_time")),
        h(2, t("Agenda (45 min)")),
        ol(
          [t("Goals & definition of success (10 min)")],
          [t("Core users, workflows & priority scope review (15 min)")],
          [t("Technical architecture, integrations & constraints (10 min)")],
          [t("Access, assets, communication cadence & next steps (10 min)")],
        ),
        h(2, t("Discovery Questions")),
        ul(
          [t("What problem must the first launch solve immediately for users?")],
          [t("Are there existing systems, spreadsheets, or APIs we need to integrate with?")],
          [t("Who approves deliverables and who will test the staging builds?")],
          [t("Are there hard launch dates, compliance constraints, or brand guidelines?")],
        ),
      ],
    },
  },
  {
    id: STARTER_TEMPLATE_IDS.strategyNotes,
    name: "Strategy Call Notes",
    kind: "strategy_notes",
    autoCreate: true,
    defaultShowInPortal: false,
    sort: 80,
    content: {
      type: "doc",
      content: [
        h(1, t("Strategy Call Notes — "), f("project_name")),
        p(
          b("Client: "),
          f("client_name"),
          t(" ("),
          f("contact_person"),
          t(") · "),
          b("Call Time: "),
          f("call_time"),
        ),
        h(2, t("Key Takeaways & Goals")),
        p(t("• ")),
        h(2, t("Scope Clarifications & Priorities")),
        p(t("• ")),
        h(2, t("Risks, Blockers & Open Questions")),
        p(t("• ")),
        h(2, t("Immediate Action Items")),
        p(t("• ")),
      ],
    },
  },
  {
    id: STARTER_TEMPLATE_IDS.recapMsg,
    name: "Recap Message",
    kind: "message",
    autoCreate: true,
    defaultShowInPortal: false,
    sort: 90,
    content: {
      type: "doc",
      content: [
        p(t("Hi "), f("client_name"), t(",")),
        p(
          t("Thanks for a great strategy call on "),
          f("project_name"),
          t("! Here is a quick recap of what we agreed:"),
        ),
        ul(
          [b("Primary focus for Week 1: "), t("[Fill from strategy notes]")],
          [b("Decisions made: "), t("[Key decisions]")],
          [b("Waiting from your side: "), t("[Assets / invites needed]")],
        ),
        p(
          t("You can check your portal anytime for the updated project plan and timeline: "),
          f("portal_link"),
        ),
      ],
    },
  },
  {
    id: STARTER_TEMPLATE_IDS.projectPlan,
    name: "Project Plan & First Milestone",
    kind: "project_plan",
    autoCreate: true,
    defaultShowInPortal: false,
    sort: 100,
    content: {
      type: "doc",
      content: [
        h(1, t("Project Plan — "), f("project_name")),
        p(b("Client: "), f("client_name"), t(" · "), b("Kickoff: "), f("start_date")),
        h(2, t("Scope Summary")),
        p(f("scope")),
        h(2, t("Milestone 1 Deliverables")),
        ul(
          [t("Environment setup, architecture baseline & design alignment")],
          [t("Core user workflow implementation")],
          [t("Staging review walkthrough with "), f("client_name")],
        ),
        h(2, t("Target Schedule")),
        p(f("timeline")),
      ],
    },
  },
  {
    id: STARTER_TEMPLATE_IDS.assetRequestMsg,
    name: "Asset & Access Request Message",
    kind: "message",
    autoCreate: true,
    defaultShowInPortal: false,
    sort: 110,
    content: {
      type: "doc",
      content: [
        p(t("Hi "), f("client_name"), t(",")),
        p(
          t("To keep "),
          f("project_name"),
          t(" moving on schedule, could you share the following items this week?"),
        ),
        p(f("assets_needed")),
        p(
          b("Important security note: "),
          t(
            "Please never send passwords in plain email or WhatsApp. Share access via role-based team invites or a password manager (such as 1Password or Bitwarden).",
          ),
        ),
      ],
    },
  },
  {
    id: STARTER_TEMPLATE_IDS.progressUpdate,
    name: "Progress Update",
    kind: "progress_update",
    autoCreate: true,
    defaultShowInPortal: false,
    sort: 120,
    content: {
      type: "doc",
      content: [
        h(1, t("Progress Update — "), f("project_name")),
        p(b("Client: "), f("client_name")),
        h(2, t("Completed This Week")),
        ul([t("[Item 1]")], [t("[Item 2]")]),
        h(2, t("Planned Next")),
        ul([t("[Upcoming milestone work]")]),
        h(2, t("Needs Your Review / Input")),
        p(t("[None / List items waiting on client]")),
        p(t("Full documents and timeline: "), f("portal_link")),
      ],
    },
  },
];

export const STARTER_CHECKLIST_ITEMS: readonly StarterChecklistItemSeed[] = [
  // First-hour checklist (60 minutes)
  {
    id: "00000000-0000-4000-8000-000000000301",
    section: "first_hour",
    groupLabel: "1. Agreement signed",
    label: "Fill in the Agreement template with the scope and fee discussed",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.agreement,
    sort: 10,
  },
  {
    id: "00000000-0000-4000-8000-000000000302",
    section: "first_hour",
    groupLabel: "1. Agreement signed",
    label: "Send it for e-signature",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.agreement,
    sort: 20,
  },
  {
    id: "00000000-0000-4000-8000-000000000303",
    section: "first_hour",
    groupLabel: "1. Agreement signed",
    label: "Receive the signed copy",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.agreement,
    sort: 30,
    marker: "agreement_signed",
  },
  {
    id: "00000000-0000-4000-8000-000000000304",
    section: "first_hour",
    groupLabel: "1. Agreement signed",
    label: "Send the deposit invoice",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.invoice,
    sort: 40,
  },
  {
    id: "00000000-0000-4000-8000-000000000305",
    section: "first_hour",
    groupLabel: "1. Agreement signed",
    label: "Confirm the deposit is paid",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.invoice,
    sort: 50,
    marker: "deposit_paid",
  },
  {
    id: "00000000-0000-4000-8000-000000000306",
    section: "first_hour",
    groupLabel: "2. Welcome document sent",
    label: "Fill in the Welcome Document with the timeline and what we need from the client",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.welcome,
    sort: 60,
  },
  {
    id: "00000000-0000-4000-8000-000000000307",
    section: "first_hour",
    groupLabel: "2. Welcome document sent",
    label: "Add the portal link and the call booking link",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.welcome,
    sort: 70,
  },
  {
    id: "00000000-0000-4000-8000-000000000308",
    section: "first_hour",
    groupLabel: "2. Welcome document sent",
    label: "Send it (email or PDF)",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.welcome,
    sort: 80,
  },
  {
    id: "00000000-0000-4000-8000-000000000309",
    section: "first_hour",
    groupLabel: "3. Client portal ready",
    label: "Create the portal from the Client Portal template",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.portalIntro,
    sort: 90,
  },
  {
    id: "00000000-0000-4000-8000-000000000310",
    section: "first_hour",
    groupLabel: "3. Client portal ready",
    label: "Upload the signed agreement, invoice and welcome document",
    dueOffsetMinutes: 60,
    templateId: null,
    sort: 100,
  },
  {
    id: "00000000-0000-4000-8000-000000000311",
    section: "first_hour",
    groupLabel: "3. Client portal ready",
    label: "Fill in the timeline with real dates",
    dueOffsetMinutes: 60,
    templateId: null,
    sort: 110,
  },
  {
    id: "00000000-0000-4000-8000-000000000312",
    section: "first_hour",
    groupLabel: "3. Client portal ready",
    label: "Share access and test the link",
    dueOffsetMinutes: 60,
    templateId: null,
    sort: 120,
  },
  {
    id: "00000000-0000-4000-8000-000000000313",
    section: "first_hour",
    groupLabel: "4. Strategy call scheduled",
    label: "Send the booking message",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.bookingMsg,
    sort: 130,
  },
  {
    id: "00000000-0000-4000-8000-000000000314",
    section: "first_hour",
    groupLabel: "4. Strategy call scheduled",
    label: "Confirm the call time",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.confirmationMsg,
    sort: 140,
  },
  {
    id: "00000000-0000-4000-8000-000000000315",
    section: "first_hour",
    groupLabel: "4. Strategy call scheduled",
    label: "Prepare the agenda and discovery questions",
    dueOffsetMinutes: 60,
    templateId: STARTER_TEMPLATE_IDS.strategyAgenda,
    sort: 150,
  },
  // First-week follow-through (7 days = 10080 minutes)
  {
    id: "00000000-0000-4000-8000-000000000316",
    section: "first_week",
    groupLabel: "First-week follow-through",
    label: "Hold the strategy call and take notes in the Strategy Call tab",
    dueOffsetMinutes: 10080,
    templateId: STARTER_TEMPLATE_IDS.strategyNotes,
    sort: 160,
  },
  {
    id: "00000000-0000-4000-8000-000000000317",
    section: "first_week",
    groupLabel: "First-week follow-through",
    label: "Send the recap message the same day",
    dueOffsetMinutes: 10080,
    templateId: STARTER_TEMPLATE_IDS.recapMsg,
    sort: 170,
  },
  {
    id: "00000000-0000-4000-8000-000000000318",
    section: "first_week",
    groupLabel: "First-week follow-through",
    label: "Post the project plan and first milestone in the portal",
    dueOffsetMinutes: 10080,
    templateId: STARTER_TEMPLATE_IDS.projectPlan,
    sort: 180,
  },
  {
    id: "00000000-0000-4000-8000-000000000319",
    section: "first_week",
    groupLabel: "First-week follow-through",
    label: "Collect all assets and access from the client",
    dueOffsetMinutes: 10080,
    templateId: STARTER_TEMPLATE_IDS.assetRequestMsg,
    sort: 190,
  },
  {
    id: "00000000-0000-4000-8000-000000000320",
    section: "first_week",
    groupLabel: "First-week follow-through",
    label: "Send the first progress update",
    dueOffsetMinutes: 10080,
    templateId: STARTER_TEMPLATE_IDS.progressUpdate,
    sort: 200,
  },
  {
    id: "00000000-0000-4000-8000-000000000321",
    section: "first_week",
    groupLabel: "First-week follow-through",
    label: "Put the next check-in on the calendar",
    dueOffsetMinutes: 10080,
    templateId: null,
    sort: 210,
  },
];

export const STARTER_TIMELINE_ITEMS: readonly StarterTimelineItemSeed[] = [
  {
    id: "00000000-0000-4000-8000-000000000401",
    label: "Kickoff",
    dayOffset: 0,
    sort: 10,
  },
  {
    id: "00000000-0000-4000-8000-000000000402",
    label: "Strategy call",
    dayOffset: 1,
    sort: 20,
  },
  {
    id: "00000000-0000-4000-8000-000000000403",
    label: "Project plan shared",
    dayOffset: 3,
    sort: 30,
  },
  {
    id: "00000000-0000-4000-8000-000000000404",
    label: "First progress update",
    dayOffset: 7,
    sort: 40,
  },
];
