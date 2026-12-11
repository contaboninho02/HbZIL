export type SeasonalTheme = "black-friday" | "christmas";
export type SeasonalCampaign = { enabled: boolean; theme: SeasonalTheme };

export const DEFAULT_SEASONAL_CAMPAIGN: SeasonalCampaign = {
  enabled: false,
  theme: "black-friday",
};

export function parseSeasonalCampaign(raw: unknown): SeasonalCampaign {
  if (!raw || typeof raw !== "object" || !("enabled" in raw) || !("theme" in raw)) {
    return DEFAULT_SEASONAL_CAMPAIGN;
  }
  if (raw.theme !== "black-friday" && raw.theme !== "christmas") {
    return DEFAULT_SEASONAL_CAMPAIGN;
  }
  return { enabled: raw.enabled === true, theme: raw.theme };
}

export function activeSeasonalTheme(campaign: SeasonalCampaign, available: boolean): SeasonalTheme | null {
  return campaign.enabled && available ? campaign.theme : null;
}