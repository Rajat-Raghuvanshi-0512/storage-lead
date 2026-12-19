import type { LeadRecord } from "@/domain/leads/schema";

const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

/**
 * Escapes a single CSV field per RFC 4180 and neutralizes spreadsheet formula
 * injection (`=`, `+`, `-`, `@`) so exported files are safe in Excel/Sheets.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (FORMULA_PREFIX_PATTERN.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatLeadsAsCsv(
  leads: LeadRecord[],
  locationNameById: Map<string, string>,
): string {
  const headers = [
    "Lead ID",
    "Created At",
    "Status",
    "Visitor Name",
    "Email",
    "Phone",
    "Preferred Contact",
    "Consent To Contact",
    "Consent Timestamp",
    "Location",
    "Storage Requirement",
    "Space / Property Size",
    "Move-In Date",
    "Expected Duration",
    "Budget Range",
    "Visitor Notes",
    "Internal Staff Notes",
  ];

  const rows = leads.map((lead) => [
    lead.id,
    lead.createdAt,
    lead.leadStatus,
    lead.visitorName,
    lead.email,
    lead.phone,
    lead.preferredContactMethod,
    lead.consentToContact ? "Yes" : "No",
    lead.consentTimestamp,
    lead.locationId ? (locationNameById.get(lead.locationId) ?? lead.locationId) : "",
    lead.storageRequirement,
    lead.propertyOrSpaceSize,
    lead.moveInDate,
    lead.expectedDuration,
    lead.budgetRange,
    lead.additionalNotes,
    lead.internalNotes,
  ]);

  return [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ].join("\r\n");
}
