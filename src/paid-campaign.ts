/** This exact public registry is also inlined by prepare-pages. Keep it self-contained. */
export function creatorCampaign(source?: string) {
  const placements = [
    "sp-j27-zac-yt-desc",
    "sp-j27-zac-yt-pin",
    "sp-j27-zac-skool",
    "sp-j27-pe48-yt-desc",
    "sp-j27-josh-yt-desc",
    "sp-j27-vibebauer-nl",
    "sp-j27-vibebauer-x1",
    "sp-j27-vibebauer-x2",
    "sp-j27-dhruvam-x1",
    "sp-j27-jeff-x1",
    "sp-j27-maurice-x1",
    "sp-j27-zain-yt-desc",
  ];
  if (!source || !placements.includes(source)) return undefined;
  const [, , alias, ...placement] = source.split("-");
  if (!alias || !placement.length) return undefined;
  return {
    utm_source: alias,
    utm_medium: "paid_creator",
    utm_campaign: "omh_jan27",
    utm_content: placement.join("-"),
  };
}

/** Shared by the Worker and the browser. Only public labels from the paid campaign may leave the page. */
export function appendPaidCampaign(
  source: URLSearchParams,
  target: URLSearchParams,
  scope: "campaign" | "cohort" = "campaign",
): void {
  const single = (key: string) => {
    const values = source.getAll(key);
    return values.length === 1 ? values[0] : undefined;
  };
  const campaign = {
    utm_source: "chatgpt",
    utm_medium: "paid",
    utm_campaign: "ohmyho_kampagne",
  };
  if (scope === "campaign") {
    if (
      !Object.entries(campaign).every(([key, value]) => single(key) === value)
    )
      return;
    for (const [key, value] of Object.entries(campaign)) target.set(key, value);
  }
  const labels = {
    utm_content: [
      "vercel_supabase_alternative",
      "keep_nextjs_leave_vercel",
      "one_tiny_app_three_bills",
      "publish_with_ohmyhost",
      "supabase_just_for_postgres",
    ],
    utm_term: [
      "stack_switchers",
      "business_apps",
      "indie_builders",
      "broad_control",
    ],
  };
  for (const [key, allowed] of Object.entries(labels)) {
    const value = single(key);
    if (value && allowed.includes(value)) target.set(key, value);
  }
  if (scope === "cohort") return;
  const campaignId = single("utm_id");
  if (campaignId?.length === 37 && /^cmpn_[a-f0-9]{32}$/u.test(campaignId))
    target.set("utm_id", campaignId);
  if (single("utm_source_platform") === "chatgpt_ads")
    target.set("utm_source_platform", "chatgpt_ads");
}
