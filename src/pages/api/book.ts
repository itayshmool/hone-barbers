import type { APIRoute } from 'astro';
import { createBookingRedirect } from '../../lib/bookings';

const TZ = 'Europe/London';

export const POST: APIRoute = async ({ request, redirect }) => {
  const form = await request.formData();

  const slotJson = String(form.get('slot') ?? '');
  if (!slotJson) {
    return new Response('Missing slot details', { status: 400 });
  }

  let slotAvailability: any;
  try {
    slotAvailability = JSON.parse(slotJson);
  } catch {
    return new Response('Invalid slot payload', { status: 400 });
  }

  const returnTo = String(form.get('returnTo') ?? '/services');
  const postFlowUrl = new URL(returnTo, request.url).toString();

  try {
    const fullUrl = await createBookingRedirect(slotAvailability, postFlowUrl, TZ);
    return redirect(fullUrl, 303);
  } catch (e) {
    console.error('[api/book] redirect creation failed:', e);
    return new Response('Could not start checkout. Please try again.', { status: 500 });
  }
};
