import { INDIVIDUAL_MAX_REGISTRATIONS, TEAM_MAX_MEMBERS, TEAM_MIN_MEMBERS } from "../../shared/registration.mjs";
import type { D1Database, PagesContext, PublicEnv } from "../_shared/cloudflare.js";
import { getCampaignConfig, json } from "../_shared/http.js";

async function countIndividualRegistrations(db: D1Database, campaignCode: string): Promise<number | null> {
  try {
    const row = await db
      .prepare(
        "SELECT COUNT(*) AS total FROM registrations WHERE campaign_code = ? AND registration_type = 'individual'",
      )
      .bind(campaignCode)
      .first<{ total: number }>();
    return row ? Number(row.total) || 0 : 0;
  } catch {
    return null;
  }
}

export async function onRequestGet(context: PagesContext<PublicEnv>): Promise<Response> {
  const campaign = getCampaignConfig(context.env);
  const individualCount = campaign.configured
    ? await countIndividualRegistrations(context.env.DB, campaign.code)
    : null;
  return json({
    campaignCode: campaign.code,
    campaignTitle: campaign.title,
    opensAt: campaign.opensAt,
    closesAt: campaign.closesAt,
    activityStartsAt: campaign.activityStartsAt,
    activityEndsAt: campaign.activityEndsAt,
    isOpen: campaign.isOpen,
    status: campaign.status,
    teamMinMembers: TEAM_MIN_MEMBERS,
    teamMaxMembers: TEAM_MAX_MEMBERS,
    individualLimit: INDIVIDUAL_MAX_REGISTRATIONS,
    individualCount,
    individualRemaining:
      individualCount === null
        ? null
        : Math.max(INDIVIDUAL_MAX_REGISTRATIONS - individualCount, 0),
    individualFull: individualCount === null ? false : individualCount >= INDIVIDUAL_MAX_REGISTRATIONS,
    turnstileSiteKey: context.env.TURNSTILE_SITE_KEY ?? "",
  });
}
