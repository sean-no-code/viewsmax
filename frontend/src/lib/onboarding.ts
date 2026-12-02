// The onboarding goals step: who the user is, what they want from ViewsMax,
// roughly how big their audience is. The slugs are the contract with the
// backend (App\Models\OnboardingProfile) — labels live in the locale files
// under onboarding.goals.* — and the persona picks the first page a new user
// lands on once onboarding is complete.

export const PERSONAS = ["creator", "clipper", "affiliate", "business", "agency", "other"] as const;
export type OnboardingPersona = (typeof PERSONAS)[number];

export const GOALS = [
  "grow_audience",
  "proven_ideas",
  "post_consistently",
  "monetize_deals",
  "sell_product",
  "get_leads",
  "manage_accounts",
  "other",
] as const;
export type OnboardingGoal = (typeof GOALS)[number];

export const STAGES = ["starting", "growing", "established", "large"] as const;
export type OnboardingStage = (typeof STAGES)[number];

export const MAX_GOALS = 3;
export const NOTE_MAX_LENGTH = 300;

/** What the user payload carries once the step is answered (User.onboarding_profile). */
export interface OnboardingProfile {
  persona: OnboardingPersona;
  goals: OnboardingGoal[];
  stage?: OnboardingStage | null;
}

/** What the step submits (POST /api/onboarding/profile). */
export interface OnboardingProfileInput extends OnboardingProfile {
  persona_other?: string;
  goals_other?: string;
  note?: string;
}

/**
 * Where a new user lands after onboarding. Creators and clippers came for
 * ideas (Outliers), affiliates for tracked offers; everyone else starts by
 * posting, the app's default page.
 */
export const landingFor = (persona?: string | null): string => {
  switch (persona) {
    case "creator":
    case "clipper":
      return "/dashboard/outliers";
    case "affiliate":
      return "/dashboard/monetization/offers";
    default:
      return "/dashboard/post";
  }
};
