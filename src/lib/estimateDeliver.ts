/*
 * Static build: this site has no backend, so delivery stays in the browser.
 * The modal and the contact form keep their full UI (validation, sending and
 * success states); nothing is sent anywhere.
 */

export interface EstimateCollected {
  trip: string;
  zip: string;
  home: string;
  age: string;
  timing: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  claim: boolean;
  website: string;
  elapsed: number;
}

/** No-op in the static build (kept for the modal's UI contract). */
export function resetEstimateDeliverKey(): void {}

/**
 * Advanced package: replace with API call that sends the lead to Telegram/email.
 * Called with the validated form data right before the WhatsApp summary link
 * opens; intentionally does nothing in this static demo (there is no backend).
 */
export function submitLead(_data: EstimateCollected): void {}

/** Resolves like a successful server answer, without a network request. */
export async function estimateDeliver(
  _data: EstimateCollected,
  _slug: string,
): Promise<Record<string, unknown>> {
  return { ok: true };
}
