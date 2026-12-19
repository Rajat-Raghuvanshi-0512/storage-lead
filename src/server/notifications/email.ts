import "server-only";
import { Resend } from "resend";
import type { LeadRecord } from "@/domain/leads/schema";
import type { Business } from "@/domain/tenant/types";
import {
  getEmailRuntimeMode,
  parseServerEnv,
  type EmailRuntimeMode,
} from "@/server/env";
import { logSafeEvent } from "@/server/observability/logger";

export type NotificationDeliveryStatus = "sent" | "dev_logged" | "failed";

export interface NotificationResult {
  status: NotificationDeliveryStatus;
  runtimeMode: EmailRuntimeMode;
  recipientCount: number;
}

export interface EmailSender {
  send(payload: {
    from: string;
    to: string[];
    subject: string;
    text: string;
    html?: string;
  }): Promise<{ error: unknown | null }>;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatLeadEmailText(
  business: Business,
  locationName: string | null,
  lead: LeadRecord,
  dashboardUrl: string,
): string {
  return [
    `New self-storage enquiry for ${business.name}`,
    `Location: ${locationName ?? "Not specified"}`,
    `Lead ID: ${lead.id}`,
    "",
    "Visitor details:",
    `- Name: ${lead.visitorName ?? "Not provided"}`,
    `- Email: ${lead.email ?? "Not provided"}`,
    `- Phone: ${lead.phone ?? "Not provided"}`,
    `- Preferred contact: ${lead.preferredContactMethod ?? "Not specified"}`,
    `- Contact consent: ${lead.consentToContact ? `Yes (${lead.consentTimestamp ?? "recorded"})` : "No"}`,
    "",
    "Storage requirements:",
    `- Requirement: ${lead.storageRequirement ?? "Not specified"}`,
    `- Space / property size: ${lead.propertyOrSpaceSize ?? "Not specified"}`,
    `- Move-in timing: ${lead.moveInDate ?? "Not specified"}`,
    `- Expected duration: ${lead.expectedDuration ?? "Not specified"}`,
    `- Budget range: ${lead.budgetRange ?? "Not specified"}`,
    `- Visitor notes: ${lead.additionalNotes ?? "None"}`,
    "",
    `Review lead and conversation history: ${dashboardUrl}`,
  ].join("\n");
}

function formatLeadEmailHtml(
  business: Business,
  locationName: string | null,
  lead: LeadRecord,
  dashboardUrl: string,
  accentHex: string,
): string {
  const safeAccent = /^#[0-9A-Fa-f]{6}$/.test(accentHex)
    ? accentHex
    : "#3878EE";

  const rows: Array<[string, string]> = [
    ["Location", locationName ?? "Not specified"],
    ["Visitor name", lead.visitorName ?? "Not provided"],
    ["Email", lead.email ?? "Not provided"],
    ["Phone", lead.phone ?? "Not provided"],
    ["Preferred contact", lead.preferredContactMethod ?? "Not specified"],
    [
      "Contact consent",
      lead.consentToContact
        ? `Confirmed (${lead.consentTimestamp ?? "recorded"})`
        : "No",
    ],
    ["Storage requirement", lead.storageRequirement ?? "Not specified"],
    ["Space / property size", lead.propertyOrSpaceSize ?? "Not specified"],
    ["Move-in timing", lead.moveInDate ?? "Not specified"],
    ["Expected duration", lead.expectedDuration ?? "Not specified"],
    ["Budget range", lead.budgetRange ?? "Not specified"],
    ["Notes", lead.additionalNotes ?? "None"],
  ];

  const tableRows = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #DCE4F0;color:#526784;font-size:13px;width:38%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #DCE4F0;color:#182C46;font-size:13px;font-weight:500;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join("");

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#F5F8FC;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#182C46;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #DCE4F0;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="background:#182C46;padding:18px 24px;color:#FFFFFF;">
          <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#F18B55;font-weight:600;">New Storage Enquiry</div>
          <div style="font-size:18px;font-weight:600;margin-top:4px;">${escapeHtml(business.name)}</div>
        </td>
      </tr>
      <tr>
        <td style="padding:20px 24px;">
          <p style="margin:0 0 16px;font-size:14px;color:#526784;line-height:1.5;">
            A website visitor submitted a consented enquiry. Review their storage details below and follow up directly using your standard booking process.
          </p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #DCE4F0;border-radius:8px;">
            ${tableRows}
          </table>
          <div style="margin-top:20px;">
            <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;background:${safeAccent};color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:10px 18px;border-radius:8px;">
              Open lead &amp; conversation history
            </a>
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:14px 24px;background:#F5F8FC;border-top:1px solid #DCE4F0;font-size:11px;color:#526784;">
          Lead reference: ${escapeHtml(lead.id)} · Sent via StorageLead AI
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/**
 * Sends branded transactional lead notification emails via Resend when configured,
 * or safely logs a PII-redacted notification event in local development.
 */
export async function sendLeadNotification(params: {
  business: Business;
  locationName: string | null;
  lead: LeadRecord;
  recipients: string[];
  brandColor?: string;
  envOverride?: Record<string, string | undefined>;
  senderOverride?: EmailSender;
}): Promise<NotificationResult> {
  const {
    business,
    locationName,
    lead,
    recipients,
    brandColor = "#3878EE",
    envOverride,
    senderOverride,
  } = params;

  const runtimeMode = getEmailRuntimeMode(envOverride);
  const env = parseServerEnv(envOverride);

  if (recipients.length === 0) {
    return { status: "dev_logged", runtimeMode, recipientCount: 0 };
  }

  if (runtimeMode === "dev_log" && !senderOverride) {
    logSafeEvent("info", "lead_notification_dev_logged", {
      leadId: lead.id,
      businessId: business.id,
      locationId: lead.locationId,
      recipientCount: recipients.length,
      consentRecorded: lead.consentToContact,
    });
    return {
      status: "dev_logged",
      runtimeMode: "dev_log",
      recipientCount: recipients.length,
    };
  }

  const dashboardUrl = business.isDemo
    ? `${env.NEXT_PUBLIC_APP_URL}/demo/dashboard`
    : `${env.NEXT_PUBLIC_APP_URL}/portal/${business.id}/leads`;

  try {
    const sender: EmailSender = senderOverride ?? {
      send: async (payload) => {
        const resend = new Resend(env.RESEND_API_KEY);
        const result = await resend.emails.send(payload);
        return { error: result.error };
      },
    };

    const { error } = await sender.send({
      from: env.EMAIL_FROM,
      to: recipients,
      subject: `New storage enquiry — ${business.name}${locationName ? ` (${locationName})` : ""}`,
      text: formatLeadEmailText(business, locationName, lead, dashboardUrl),
      html: formatLeadEmailHtml(
        business,
        locationName,
        lead,
        dashboardUrl,
        brandColor,
      ),
    });

    if (error) {
      logSafeEvent("error", "lead_notification_provider_error", {
        leadId: lead.id,
        businessId: business.id,
      });
      return { status: "failed", runtimeMode: "resend", recipientCount: 0 };
    }

    return {
      status: "sent",
      runtimeMode: "resend",
      recipientCount: recipients.length,
    };
  } catch {
    logSafeEvent("error", "lead_notification_exception", {
      leadId: lead.id,
      businessId: business.id,
    });
    return { status: "failed", runtimeMode: "resend", recipientCount: 0 };
  }
}
