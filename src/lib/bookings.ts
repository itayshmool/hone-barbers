import { services, availabilityCalendar } from "@wix/bookings";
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
  startTimeLabel: string;
  bookable: boolean;
  resourceName?: string;
  entry: any;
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

function getTzOffsetMs(date: Date, timezone: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = dtf.formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const localAsUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour") % 24,
    get("minute"),
    get("second"),
  );
  return localAsUtc - date.getTime();
}

function localDateToUtcRange(localDate: string, timezone: string): { start: string; end: string } {
  const [y, m, d] = localDate.split("-").map(Number);
  const naiveUtc = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
  const offsetMs = getTzOffsetMs(naiveUtc, timezone);
  const start = new Date(naiveUtc.getTime() - offsetMs);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

function formatStartTime(isoUtc: string, timezone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(isoUtc));
}

export async function listSlotsForDay(
  serviceId: string,
  localDate: string,
  timezone = "Europe/London",
): Promise<BookingSlot[]> {
  const { start, end } = localDateToUtcRange(localDate, timezone);

  const response: any = await availabilityCalendar.queryAvailability(
    {
      filter: {
        serviceId: [serviceId],
        startDate: start,
        endDate: end,
      },
    },
    { timezone },
  );

  const entries = (response.availabilityEntries ?? []) as any[];
  return entries.map((entry) => ({
    startTimeLabel: formatStartTime(entry.slot.startDate, timezone),
    bookable: entry.bookable === true,
    resourceName: entry.slot?.resource?.name,
    entry,
  }));
}

export async function createBookingRedirect(
  slotAvailability: any,
  postFlowUrl: string,
  timezone = "Europe/London",
): Promise<string> {
  const result: any = await redirects.createRedirectSession({
    bookingsCheckout: { slotAvailability, timezone },
    callbacks: { postFlowUrl },
  });
  return result.redirectSession.fullUrl;
}
