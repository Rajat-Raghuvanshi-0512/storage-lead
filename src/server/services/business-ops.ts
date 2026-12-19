import "server-only";
import { leadUpdateInputSchema } from "@/domain/leads/schema";
import {
  notificationDestinationCreateSchema,
  notificationDestinationToggleSchema,
  usageLimitUpdateSchema,
} from "@/domain/usage/schema";
import type { AppRepository } from "@/server/repository/types";
import { ServiceHttpError } from "@/server/services/widget-chat";

export async function updateBusinessLead(params: {
  businessId: string;
  leadId: string;
  rawInput: unknown;
  repository: AppRepository;
}) {
  const { businessId, leadId, rawInput, repository } = params;

  const parsed = leadUpdateInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ServiceHttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid lead update payload.",
    );
  }

  const updated = await repository.updateLeadForBusiness(
    businessId,
    leadId,
    parsed.data,
  );
  if (!updated) {
    throw new ServiceHttpError(404, "Lead not found for this business.");
  }

  return updated;
}

export async function addBusinessNotificationDestination(params: {
  businessId: string;
  rawInput: unknown;
  repository: AppRepository;
}) {
  const { businessId, rawInput, repository } = params;

  const parsed = notificationDestinationCreateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ServiceHttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid notification email.",
    );
  }

  const business = await repository.getBusinessById(businessId);
  if (!business) {
    throw new ServiceHttpError(404, "Business not found.");
  }

  if (parsed.data.locationId) {
    const locations = await repository.listLocationsForBusiness(businessId);
    if (!locations.some((loc) => loc.id === parsed.data.locationId)) {
      throw new ServiceHttpError(
        403,
        "Selected location does not belong to this business.",
      );
    }
  }

  return repository.createNotificationDestination({
    agencyId: business.agencyId,
    businessId: business.id,
    locationId: parsed.data.locationId,
    recipientEmail: parsed.data.recipientEmail,
  });
}

export async function toggleBusinessNotificationDestination(params: {
  businessId: string;
  destinationId: string;
  rawInput: unknown;
  repository: AppRepository;
}) {
  const { businessId, destinationId, rawInput, repository } = params;

  const parsed = notificationDestinationToggleSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ServiceHttpError(400, "Invalid notification status update.");
  }

  const updated = await repository.toggleNotificationDestination(
    businessId,
    destinationId,
    parsed.data.isActive,
  );
  if (!updated) {
    throw new ServiceHttpError(
      404,
      "Notification destination not found for this business.",
    );
  }

  return updated;
}

export async function removeBusinessNotificationDestination(params: {
  businessId: string;
  destinationId: string;
  repository: AppRepository;
}) {
  const { businessId, destinationId, repository } = params;
  const deleted = await repository.deleteNotificationDestination(
    businessId,
    destinationId,
  );
  if (!deleted) {
    throw new ServiceHttpError(
      404,
      "Notification destination not found for this business.",
    );
  }
  return { deleted: true };
}

export async function setBusinessUsageLimit(params: {
  businessId: string;
  rawInput: unknown;
  repository: AppRepository;
}) {
  const { businessId, rawInput, repository } = params;

  const parsed = usageLimitUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ServiceHttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid monthly conversation limit.",
    );
  }

  const updated = await repository.updateMonthlyConversationLimit(
    businessId,
    parsed.data.monthlyConversationLimit,
  );
  if (!updated) {
    throw new ServiceHttpError(404, "Business not found.");
  }

  const usage = await repository.getBusinessUsageSummary(businessId);
  return { business: updated, usage };
}
