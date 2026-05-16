import type { APIRoute } from 'astro';
import { createBookingRedirect, type BookingSlot } from '../../lib/bookings';

const TZ = 'Europe/London';

export const POST: APIRoute = async ({ request, redirect }) => {
  const form = await request.formData();

  const slot: BookingSlot = {
    serviceId: String(form.get('serviceId') ?? ''),
    scheduleId: String(form.get('scheduleId') ?? ''),
    localStartDate: String(form.get('localStartDate') ?? ''),
    localEndDate: String(form.get('localEndDate') ?? ''),
    startTimeLabel: '',
    bookable: true,
    resourceId: String(form.get('resourceId') ?? '') || undefined,
    resourceName: String(form.get('resourceName') ?? '') || undefined,
  };

  if (!slot.serviceId || !slot.scheduleId || !slot.localStartDate) {
    return new Response('Missing slot details', { status: 400 });
  }

  const returnTo = String(form.get('returnTo') ?? '/services');
  const postFlowUrl = new URL(returnTo, request.url).toString();

  try {
    const fullUrl = await createBookingRedirect(slot, postFlowUrl, TZ);
    return redirect(fullUrl, 303);
  } catch (e) {
    console.error('[api/book] redirect creation failed:', e);
    return new Response('Could not start checkout. Please try again.', { status: 500 });
  }
};
