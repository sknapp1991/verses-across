/**
 * "Support Verses Across": a plain link to a Stripe Payment Link (the owner's choice, Dec 28: easiest for the person
 * giving, no account needed; Apple Pay, Google Pay or a card; paid out to the LLC's business account). Wording says
 * "support", not "donate": the site belongs to an LLC, not a charity, so gifts aren't tax-deductible.
 *
 * Empty = nothing is shown anywhere. Set it to the Payment Link (https://buy.stripe.com/...) to switch it on.
 * KEEP IT EMPTY (owner's decision, Dec 29 2026: he doesn't want it). Several texts here are licensed non-commercial
 * and are shown on the ground of "no ads, no purchases"; asking for money would weaken that, and an LLC asking for
 * support may need South Carolina charity registration. Don't switch it on without a new decision from the owner.
 *
 * Never shown inside the Android app: Google Play's payments policy doesn't let an app take money for its developer
 * outside Play's billing (only registered charities are exempt). The app is a Trusted Web Activity whose first page
 * arrives with an android-app:// referrer; the pre-paint script (theme-script.ts) keeps that in sessionStorage
 * ("va-twa") so later pages in the same app session know it too.
 */
export const SUPPORT_URL = "";

export const TWA_KEY = "va-twa";

/** In the Play app (client only): the launch referrer, kept for the session. */
export function inPlayApp(): boolean {
  try {
    if (document.referrer.startsWith("android-app://")) return true;
    return sessionStorage.getItem(TWA_KEY) === "1";
  } catch {
    return false;
  }
}
