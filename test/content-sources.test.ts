import { readFile } from "node:fs/promises";

import { expect, it } from "vitest";

import {
  clientRelease,
  creditPricingRates,
  creditPricingTable,
} from "../scripts/platform-inputs.mjs";
import {
  CTA_PROMPT,
  checkedLine,
  creditMicros,
  creditValueUsd,
  credits,
  number,
  price,
  priceLine,
  priceWorkload,
  rate,
  scenarioUsd,
  shortRate,
  sourcesSection,
  usd,
  workloadTable,
} from "../src/content/format.js";
import {
  PLANS,
  SCENARIOS,
  VENDORS,
  WORKLOADS,
} from "../src/content/sources.js";
import { CREDIT_RATES } from "../src/generated-pricing.js";
import {
  PRIVACY_UI,
  START_PROMPT_DIALOG,
} from "../src/generated-site-frame.js";

const root = new URL("../", import.meta.url);

it("generates the typed rate card from the published inputs and prices workloads by its rules", async () => {
  const rates = creditPricingRates() as Record<
    string,
    { quantity: number; unit: string; credits: string }
  >;
  expect(rates).toEqual(CREDIT_RATES);
  expect(Object.keys(rates).some((meter) => meter.startsWith("neon."))).toBe(
    false,
  );
  expect(rates["pgcf.memory.active"]).toMatchObject({
    quantity: 256,
    credits: "10",
  });
  expect(rates).not.toHaveProperty(["route53.zone"]);
  expect(rates["wfp.requests"]).toEqual({
    quantity: 1_000_000,
    unit: "requests",
    credits: "98.571429",
  });
  expect(creditMicros("98.571429")).toBe(98_571_429);
  expect(creditMicros("115")).toBe(115_000_000);
  expect(priceLine("build.sandbox.standard-3", 1200)).toBe(24_098_743);
  expect(priceLine("wfp.requests", 100_000)).toBe(9_857_143);
  expect(priceLine("pgcf.memory.active", 512)).toBe(20_000_000);
  const small = priceWorkload(WORKLOADS.smallApp);
  expect(small.microcredits).toBe(567_098_744);
  expect(small.lines.map((line) => line.microcredits)).toEqual([
    24_098_743, 9_857_143, 6_571_429, 160_000_000, 360_000_000, 6_571_429,
  ]);
  expect(scenarioUsd(SCENARIOS.threeSubscriptions)).toBe(65);
  expect(scenarioUsd(SCENARIOS.fiveProjects)).toBe(105);
  expect(scenarioUsd(SCENARIOS.railwayStack)).toBe(40);
});

it("includes retained hosting charges, meters mail per sent recipient and adds the same five-project workload", () => {
  const smallMeters = Object.fromEntries(
    WORKLOADS.smallApp.lines.map((line) => [line.meter, line.quantity]),
  );
  expect(smallMeters["wfp.script"]).toBe(1);
  expect(smallMeters["mail.sent"]).toBe(2000);
  expect(smallMeters["route53.zone"]).toBeUndefined();

  const combinedMeters = new Map<string, number>();
  for (const [workload, count] of [
    [WORKLOADS.quietProject, 4],
    [WORKLOADS.smallApp, 1],
  ] as const) {
    for (const line of workload.lines) {
      combinedMeters.set(
        line.meter,
        (combinedMeters.get(line.meter) ?? 0) + line.quantity * count,
      );
    }
  }
  expect(
    Object.fromEntries(
      WORKLOADS.fiveSideProjects.lines.map((line) => [
        line.meter,
        line.quantity,
      ]),
    ),
  ).toEqual(Object.fromEntries(combinedMeters));
  const five = priceWorkload(WORKLOADS.fiveSideProjects);
  expect(credits(five.microcredits)).toBe("646.31 credits");
  expect(five.microcredits).toBeLessThan(PLANS.paidCredits * 1_000_000);
});

it("formats prices, credits, rates and source lines the way pages quote them", () => {
  expect(usd(20)).toBe("$20");
  expect(usd(0.15)).toBe("$0.15");
  expect(usd(0.125)).toBe("$0.125");
  expect(usd(1234.5)).toBe("$1,234.50");
  expect(number(1_000_000)).toBe("1,000,000");
  // A vendor's price is quoted in the currency its own pricing page shows.
  expect(price(VENDORS.vercel.facts.pro)).toBe("$20");
  expect(price(VENDORS.lovable.facts.pro)).toBe("\u20ac25");
  expect(price(VENDORS.lovable.facts.landingPageCredits)).toBe("1.70");
  expect(price(VENDORS.lovable.facts.proCredits)).toBe("100");
  expect(credits(552_441_601)).toBe("552.44 credits");
  expect(credits(36_471_429, 0)).toBe("36 credits");
  expect(creditValueUsd(552_441_601)).toBe("$5.52");
  expect(rate("wfp.requests")).toBe("98.571429 credits per 1,000,000 requests");
  expect(shortRate("wfp.requests")).toBe(
    "about 98.57 credits per 1,000,000 requests",
  );
  expect(shortRate("domain.custom_hostname")).toBe(
    "about 32.86 credits per custom hostname per month",
  );
  expect(shortRate("mail.sent")).toBe("0.18 credits per 1 sent recipient");
  expect(checkedLine(VENDORS.vercel)).toBe(
    "List prices checked on 2026-09-28 — [Vercel pricing](https://vercel.com/pricing).",
  );
  expect(sourcesSection(VENDORS.vercel, VENDORS.resend)).toContain(
    "- List prices checked on 2026-09-28 — [Resend pricing]",
  );
  const table = workloadTable(WORKLOADS.smallApp);
  expect(table).toContain("| 20 build minutes | 24.10 |");
  expect(table).toContain(
    "| **Total: A small app for one month** | **about 567.10** |",
  );
  expect(table).toContain("About $5.67 of credit value");
});

it("keeps the plan constants and the agent prompt equal to their sources", async () => {
  // The platform publishes the rate card; the plan constants a page quotes must match it.
  const table = creditPricingTable();
  expect(table).toContain(`${number(PLANS.paidCredits)}`);
  expect(clientRelease().version).toMatch(/^\d+\.\d+\.\d+$/u);
  expect(PLANS.graceDays).toBe(7);
  const prompt = (
    await readFile(new URL("site/start-prompt.md", root), "utf8")
  ).trim();
  expect(CTA_PROMPT).toContain("https://ohmyho.st/start-prompt.md");
  expect(START_PROMPT_DIALOG).toContain(`readonly>${CTA_PROMPT}</textarea>`);
  expect(START_PROMPT_DIALOG).not.toContain(prompt);
  expect(prompt.split("\n\n")).toHaveLength(16);
  expect(prompt).toContain("If you are running inside ChatGPT");
  expect(prompt).toContain("What would you like to build or host?");
  expect(prompt).toContain("If I explicitly want to start over");
  expect(prompt).toContain("https://ohmyho.st/skills/ohmyhost-deploy/SKILL.md");
  // The affiliate guide explains both benefits; this tab advertises the referral credit amount.
  const flagReward = `${PLANS.flagReferralCredits} credits for free - affiliate`;
  expect(PRIVACY_UI).toContain(flagReward);
  expect(PRIVACY_UI).toContain('href="https://docs.ohmyho.st/affiliate"');
  expect((100 * PLANS.flagPaidBonusCredits) / PLANS.paidCredits).toBe(25);
  for (const vendor of Object.values(VENDORS)) {
    expect(vendor.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
    expect(vendor.sourceUrl.startsWith("https://")).toBe(true);
    expect(vendor.evidence.startsWith("evidence/")).toBe(true);
  }
});
