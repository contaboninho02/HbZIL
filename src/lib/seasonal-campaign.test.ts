import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { activeSeasonalTheme, parseSeasonalCampaign } from "./seasonal-campaign";

describe("campanha sazonal", () => {
  it("ativar Black Friday mostra a campanha nos produtos disponíveis", () => {
    assert.equal(activeSeasonalTheme(parseSeasonalCampaign({ enabled: true, theme: "black-friday" }), true), "black-friday");
  });
  it("desativar remove o destaque sem perder o tema escolhido", () => {
    const campaign = parseSeasonalCampaign({ enabled: false, theme: "christmas" });
    assert.equal(activeSeasonalTheme(campaign, true), null);
    assert.equal(campaign.theme, "christmas");
  });
  it("trocar para Natal usa o novo tema", () => {
    assert.equal(activeSeasonalTheme(parseSeasonalCampaign({ enabled: true, theme: "christmas" }), true), "christmas");
  });
  it("não promove produto esgotado", () => {
    assert.equal(activeSeasonalTheme({ enabled: true, theme: "black-friday" }, false), null);
  });
  it("configuração ausente ou inválida não ativa campanha", () => {
    for (const raw of [null, {}, { enabled: true, theme: "unknown" }, { enabled: "true", theme: "christmas" }]) {
      assert.equal(parseSeasonalCampaign(raw).enabled, false);
    }
  });
});