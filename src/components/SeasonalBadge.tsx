import { Gift, Tag } from "lucide-react";
import { useSeasonalCampaign } from "@/lib/store-settings";
import { activeSeasonalTheme } from "@/lib/seasonal-campaign";

export function SeasonalBadge({ available = true }: { available?: boolean }) {
  const campaign = useSeasonalCampaign();
  const theme = activeSeasonalTheme(campaign, available);
  if (!theme) return null;
  const christmas = theme === "christmas";
  const Icon = christmas ? Gift : Tag;
  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 rounded border px-2.5 py-1 text-[10px] font-extrabold uppercase leading-4 tracking-normal text-seasonal-foreground sm:text-xs ${christmas ? "border-seasonal-christmas bg-seasonal-christmas" : "border-seasonal-black bg-seasonal-black"}`}>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      {christmas ? "Natal" : "Black Friday"}
    </span>
  );
}