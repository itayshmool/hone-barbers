import { services, availabilityTimeSlots } from "@wix/bookings";
import { redirects } from "@wix/redirects";

export interface BookingService {
  id: string;
  slug: string;
  name: string;
  description: string;
  tagLine: string;
  price: string;
  priceValue: string;
  currency: string;
  duration: number;
  scheduleId: string;
  onlineBookingEnabled: boolean;
}

export interface BookingSlot {
  serviceId: string;
  scheduleId: string;
  localStartDate: string;
  localEndDate: string;
  startTimeLabel: string;
  bookable: boolean;
  resourceName?: string;
  resourceId?: string;
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  GBP: "£",
  USD: "$",
  EUR: "€",
  ILS: "₪",
};

function formatPrice(value: string | undefined, currency: string | undefined): string {
  const symbol = CURRENCY_SYMBOLS[currency ?? ""] ?? `${currency ?? ""} `;
  return `${symbol}${value ?? "—"}`;
}

function mapService(raw: any): BookingService {
  const fixed = raw.payment?.fixed?.price;
  const durationMinutes =
    raw.schedule?.availabilityConstraints?.sessionDurations?.[0] ??
    raw.schedule?.availabilityConstraints?.durations?.[0]?.minutes ??
    30;
  return {
    id: raw._id ?? raw.id,
    slug: raw.mainSlug?.name ?? raw.supportedSlugs?.[0]?.name ?? raw.id,
    name: raw.name,
    description: raw.description ?? "",
    tagLine: raw.tagLine ?? "",
    price: formatPrice(fixed?.value, fixed?.currency),
    priceValue: fixed?.value ?? "",
    currency: fixed?.currency ?? "",
    duration: durationMinutes,
    scheduleId: raw.schedule?.id ?? "",
    onlineBookingEnabled: raw.onlineBooking?.enabled === true,
  };
}

export async function listBookingServices(): Promise<BookingService[]> {
  const result = await services.queryServices().find();
  return result.items
    .filter((s: any) => s.type === "APPOINTMENT" && s.hidden !== true)
    .sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map(mapService);
}

export async function getBookingServiceBySlug(slug: string): Promise<BookingService | null> {
  const result = await services.queryServices().find();
  const match = result.items.find(
    (s: any) =>
      s.mainSlug?.name === slug ||
      s.supportedSlugs?.some((alt: any) => alt.name === slug),
  );
  return match ? mapService(match) : null;
}

export async function listSlotsForDay(
  serviceId: string,
  localDate: string,
  timezone = "Europe/London",
): Promise<BookingSlot[]> {
  const fromLocalDate = `${localDate}T00:00:00`;
  const toLocalDate = `${localDate}T23:59:59`;

  const response: any = await availabilityTimeSlots.listAvailabilityTimeSlots({
    serviceId,
    fromLocalDate,
    toLocalDate,
    timeZone: timezone,
    bookable: true,
  });

  const slots = (response.timeSlots ?? []) as any[];
  return slots.map((slot) => {
    const resource = slot.availableResources?.[0]?.resources?.[0];
    return {
      serviceId: slot.serviceId,
      scheduleId: slot.scheduleId,
      localStartDate: slot.localStartDate,
      localEndDate: slot.localEndDate,
      startTimeLabel: slot.localStartDate.slice(11, 16),
      bookable: slot.bookable === true,
      resourceName: resource?.name,
      resourceId: resource?._id,
    };
  });
}

export async function createBookingRedirect(
  slot: BookingSlot,
  postFlowUrl: string,
  timezone = "Europe/London",
): Promise<string> {
  const slotAvailability: any = {
    slot: {
      serviceId: slot.serviceId,
      scheduleId: slot.scheduleId,
      startDate: `${slot.localStartDate}Z`,
      endDate: `${slot.localEndDate}Z`,
      timezone,
    },
    bookable: true,
  };
  if (slot.resourceId || slot.resourceName) {
    slotAvailability.slot.resource = {
      _id: slot.resourceId,
      name: slot.resourceName,
    };
  }

  const result: any = await redirects.createRedirectSession({
    bookingsCheckout: { slotAvailability, timezone },
    callbacks: { postFlowUrl },
  });
  return result.redirectSession.fullUrl;
}
