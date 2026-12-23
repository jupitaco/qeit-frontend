import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";

/**
 * One assessment cycle through the screens against the real API, on the sample users of `qeit db:seed --dev`:
 * the lead creates and starts an assessment on the programme rules, answers with evidence (Observed with the loop
 * closed, Not applicable, an indicator with NA breakdowns, a material segment with its basis), the reviewer approves,
 * the lead writes the conclusions, the authority approves them, validates and signs off, actions arrive from the
 * corrective-action templates, an anonymised export is made, and the screens switch to French and Portuguese.
 */
const PASSWORD = process.env.QEIT_DEV_PASSWORD ?? "qeit-dev-password";
const shots = process.env.QEIT_SHOTS ?? "/tmp/qeit-shots";
mkdirSync(shots, { recursive: true });

const signIn = async (page: Page, email: string) => {
  await page.context().clearCookies();
  await page.goto("/sign-in");
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
};
const shot = (page: Page, name: string) => page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
const axe = async (page: Page, name: string) => {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const serious = result.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
  writeFileSync(`${shots}/axe-${name}.json`, JSON.stringify(serious.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => n.target) })), null, 2));
  expect(serious, `${name}: ${serious.map((v) => v.id).join(", ")}`).toEqual([]);
};
/** Test set-up through the API, as the signed-in page's session. */
const api = (page: Page) => page.request as APIRequestContext;
const origin = { origin: process.env.QEIT_URL ?? "http://localhost:3000" };

test("a cycle on the programme rules, in three languages", async ({ page }) => {
  await page.goto("/sign-in");
  await axe(page, "sign-in");
  await page.getByLabel("Work email").fill("lead@example.local");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password-1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toBeVisible();

  // ---- the administrator: settings show Qwen3.5 and the programme settings
  await signIn(page, "admin@example.local");
  const users = (await (await api(page).get("/api/v1/admin/users?limit=50")).json()).items as { id: string; email: string }[];
  const id = (email: string) => users.find((u) => u.email === email)!.id;
  await page.getByRole("link", { name: "Workspace settings" }).click();
  await expect(page.getByText(/Model qwen3\.5:9b/)).toBeVisible();
  await expect(page.getByLabel("Assessment cycle")).toHaveValue("annual");
  await shot(page, "10-settings");
  await axe(page, "settings");

  // ---- the lead creates an assessment on the defaults (library 0.2.0-demo, programme rules)
  await signIn(page, "lead@example.local");
  await shot(page, "01-dashboard-lead");
  await page.getByRole("link", { name: "Assessment", exact: true }).click();
  await page.getByRole("link", { name: "New assessment" }).first().click();
  await page.getByLabel("Title").fill("E2E Example Switch Operator 2027");
  await page.getByLabel("End date").fill("2027-06-30");
  await shot(page, "02-new-assessment");
  await axe(page, "new-assessment");
  await page.getByRole("button", { name: "Create assessment" }).click();
  await expect(page.getByRole("heading", { name: /E2E Example Switch Operator 2027/ })).toBeVisible();
  await expect(page.getByText(/equal 1\.0\.0 · programme 1\.0\.0/).first()).toBeVisible();
  const assessmentId = page.url().split("/assessments/")[1]!.split("/")[0]!;
  for (const [email, role] of [["owner@example.local", "criterion_owner"], ["reviewer@example.local", "quality_reviewer"], ["authority@example.local", "review_authority"]] as const) {
    const res = await api(page).post(`/api/v1/assessments/${assessmentId}/members`, { data: { userId: id(email), role }, headers: origin });
    expect(res.status(), await res.text()).toBe(201);
  }
  await page.getByRole("button", { name: "Start assessment" }).click();
  await expect(page.getByText("In progress").first()).toBeVisible();
  const permission = page.getByRole("button", { name: "Record permission" });
  if (await permission.isVisible()) {
    await permission.click();
    await page.getByRole("dialog").getByLabel("Permission reference").fill("CB/OVS/2026/114 (SAMPLE)");
    await page.getByRole("dialog").getByRole("button", { name: "Record permission" }).click();
    await expect(page.getByText(/CB\/OVS\/2026\/114/).first()).toBeVisible();
  }
  await shot(page, "03-criteria");
  await axe(page, "criteria");

  // ---- answers: Observed with the improvement loop closed and verified evidence → Level 5
  await page.goto(`/assessments/${assessmentId}/criteria/1.1-C01`);
  await page.getByRole("button", { name: "Record a reference" }).click();
  await page.getByLabel("Reference").fill("Board minutes on the operating rules, held by the company secretary (SAMPLE)");
  await page.getByLabel("Evidence class").selectOption("independently_verified");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText(/Board minutes on the operating rules/)).toBeVisible();
  await page.getByLabel("Or a qualitative finding").selectOption({ label: "Observed" });
  await page.getByText("The improvement loop is closed").click();
  await page.getByRole("radio", { name: "A Verified" }).check();
  await page.getByLabel("Conclusion", { exact: true }).fill("Rules are reviewed every year and the findings are fixed and re-checked (SAMPLE).");
  await shot(page, "04-answer-observed-closed-loop");
  await page.getByRole("button", { name: "Save and submit for review" }).click();
  await expect(page.getByText("Rated · 5")).toBeVisible();
  await axe(page, "answer");

  // Not applicable is left out of the rating
  await page.goto(`/assessments/${assessmentId}/criteria/2.1-C01`);
  await page.getByLabel("Or a qualitative finding").selectOption({ label: "Not applicable" });
  await page.getByRole("button", { name: "Save and submit for review" }).click();
  await expect(page.getByText("Not applicable").last()).toBeVisible();

  // An indicator with every breakdown recorded as NA, and a material segment that needs its basis
  await page.goto(`/assessments/${assessmentId}/criteria/1.1-C02`);
  await page.getByRole("button", { name: "Record a reference" }).click();
  await page.getByLabel("Reference").fill("Monthly availability report from the switch (SAMPLE)");
  await page.getByLabel("Evidence class").selectOption("operationally_evidenced");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByLabel("Value", { exact: true }).first().fill("96");
  await page.getByLabel("Period").first().fill("2026-Q4");
  await expect(page.getByText("NA", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Add a segment" }).click();
  await page.getByLabel("Group").last().fill("Rural north (SAMPLE)");
  await page.getByLabel("Level", { exact: true }).last().selectOption("2");
  await page.getByText("Material", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Save draft" })).toBeDisabled();
  await page.getByLabel("Why it is material").fill("Rural users are a policy priority (SAMPLE)");
  await shot(page, "05-answer-indicator-segment");
  await page.getByRole("button", { name: "Save and submit for review" }).click();
  await expect(page.getByText(/Saved/)).toBeVisible();

  // ---- the reviewer approves in one action
  await signIn(page, "reviewer@example.local");
  await page.goto(`/assessments/${assessmentId}/review`);
  await page.getByRole("checkbox", { name: "Select all" }).check({ force: true });
  await shot(page, "06-review");
  await axe(page, "review");
  await page.getByRole("button", { name: /^Approve/ }).click();
  await expect(page.getByText(/approved, 0 returned/)).toBeVisible();

  // ---- the lead submits for review and writes the conclusions
  await signIn(page, "lead@example.local");
  await page.goto(`/assessments/${assessmentId}`);
  await page.getByRole("button", { name: "Submit for review" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByText("In review").first()).toBeVisible();
  await page.getByRole("link", { name: "Reports" }).click();
  await expect(page.getByRole("heading", { name: /^Results · / })).toBeVisible();
  await page.getByRole("button", { name: "Write" }).click();
  await page.getByLabel("Ecosystem quality conclusion").fill("Example Switch Operator runs a reliable switch; reach outside cities is the weak point (SAMPLE).");
  await page.getByLabel(/Root-cause hypothesis · 2 /).fill("Settlement windows suit urban banks only (SAMPLE).");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Awaiting approval")).toBeVisible();
  await expect(page.getByText(/dimensions rated/)).toBeVisible();
  await expect(page.getByText("Dimensions not rated count as 0.")).toBeVisible();
  await shot(page, "07-results-lead");
  await axe(page, "results");

  // ---- actions arrive with the template's owner, RACI and target date
  await page.getByRole("link", { name: "Action plan" }).click();
  await page.getByRole("button", { name: "Generate from priorities" }).click();
  await expect(page.getByText(/Corrective action: DEMO/).first()).toBeVisible();
  await expect(page.getByText(/R: Operator:/).first()).toBeVisible();
  await shot(page, "08-actions");
  await axe(page, "actions");

  // ---- the authority approves the conclusions, validates and signs off
  await signIn(page, "authority@example.local");
  await page.goto(`/assessments/${assessmentId}/results`);
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText(/Approved by Sample Review Authority/).first()).toBeVisible();
  await page.goto(`/assessments/${assessmentId}/validation`);
  await page.getByRole("button", { name: "Validate" }).click();
  await page.getByLabel("Statement").fill("Every entry has been reviewed (SAMPLE).");
  await page.getByRole("dialog").getByRole("button", { name: "Validate" }).click();
  await expect(page.getByText("Validated").first()).toBeVisible();
  await page.getByRole("button", { name: "Sign off" }).click();
  await page.getByLabel("Statement").fill("Signed off for the central bank (SAMPLE).");
  await page.getByRole("dialog").getByRole("button", { name: "Sign off" }).click();
  await expect(page.getByText(/Signed off by Sample Review Authority/).first()).toBeVisible();

  // ---- the lead exports an anonymised report
  await signIn(page, "lead@example.local");
  await page.goto(`/assessments/${assessmentId}/reports`);
  await page.getByLabel("Format").selectOption("json");
  await page.getByText("Anonymise", { exact: true }).click();
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await expect(page.getByRole("link", { name: "Download" })).toBeVisible({ timeout: 60_000 });
  await shot(page, "09-files");
  const href = await page.getByRole("link", { name: "Download" }).getAttribute("href");
  const text = await (await api(page).get(href!)).text();
  expect(text).not.toContain("Example Switch Operator");
  expect(text).toContain("Institution ");

  // ---- French and Portuguese
  await page.goto(`/assessments/${assessmentId}/results`);
  await page.getByRole("button", { name: /^(Language|Langue|Idioma)\s?:/ }).click();
  await page.getByRole("radio", { name: /^Français/ }).click();
  await expect(page.getByText("Conclusion sur la qualité de l’écosystème", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Plan d’actions" })).toBeVisible();
  await shot(page, "11-results-fr");
  await page.getByRole("button", { name: /^(Language|Langue|Idioma)\s?:/ }).click();
  await page.getByRole("radio", { name: /^Português/ }).click();
  await expect(page.getByText("Conclusão sobre a qualidade do ecossistema", { exact: true })).toBeVisible();
  await shot(page, "12-results-pt");
  await page.goto(`/assessments/${assessmentId}/criteria/1.1-C01`);
  await expect(page.getByText("O ciclo de melhoria está fechado")).toBeVisible();
  await shot(page, "13-answer-pt");
  await page.getByRole("button", { name: /^(Language|Langue|Idioma)\s?:/ }).click();
  await page.getByRole("radio", { name: /^English/ }).click();
});

test("every API flow has a screen", async ({ page }) => {
  // ---- the IT administrator: API clients (token shown once, then revoked), institutions, the library read-only
  await signIn(page, "admin@example.local");
  await page.getByRole("link", { name: "Configuration" }).click();
  await page.getByRole("link", { name: "API clients" }).click();
  await expect(page.getByRole("heading", { name: "API clients" })).toBeVisible();
  await page.getByRole("button", { name: "Create a client" }).first().click();
  await page.getByLabel("Name").fill("E2E dashboard (SAMPLE)");
  await page.getByRole("dialog").getByRole("button", { name: "Create a client" }).click();
  await expect(page.getByText(/Token for E2E dashboard/)).toBeVisible();
  await page.getByRole("button", { name: "I have stored it" }).click();
  await axe(page, "api-clients");
  await page.getByRole("button", { name: "Revoke" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByText("Revoked").first()).toBeVisible();
  await shot(page, "20-api-clients");
  await page.getByRole("link", { name: "Team & roles" }).click();
  await expect(page.getByRole("heading", { name: "Users" })).toBeVisible();
  await page.getByRole("link", { name: "Institutions" }).click();
  await page.getByRole("button", { name: "Edit" }).first().click();
  await expect(page.getByRole("dialog").getByLabel("Name")).not.toHaveValue("");
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("link", { name: "Configuration" }).click();
  await expect(page.getByRole("heading", { name: "Criteria library" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Check a file" })).toHaveCount(0);
  await axe(page, "library");

  // ---- the library administrator: versions down to a criterion's rubric, the report catalogue, weights and rules
  await signIn(page, "library@example.local");
  await page.getByRole("link", { name: "Configuration" }).click();
  await page.getByRole("button", { name: "Open" }).first().click();
  await page.getByRole("button", { name: /^1\.1 / }).first().click();
  await expect(page.getByText("Rubric").first()).toBeVisible();
  await shot(page, "21-library");
  await page.getByRole("tab", { name: "Report catalogue" }).click();
  await page.getByRole("button", { name: "Add a report" }).click();
  await page.getByRole("dialog").getByLabel("Name").fill("E2E market report (SAMPLE)");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("E2E market report (SAMPLE)").first()).toBeVisible();
  for (const tab of ["Weight sets", "Scoring rules", "Principles", "Crosswalk", "Check a file"]) {
    await page.getByRole("tab", { name: tab }).click();
    await expect(page.getByRole("heading", { name: tab })).toBeVisible();
  }
  await axe(page, "library-check");

  // ---- the lead: edit the setup, evidence with its record and consent, results, trends, AI drafts, team, country
  await signIn(page, "lead@example.local");
  const created = await api(page).post("/api/v1/assessments", { data: { title: "E2E flows (SAMPLE)", startDate: "2027-01-04", endDate: "2027-06-30", mode: "assessment", scope: "ecosystem" }, headers: origin });
  expect(created.status(), await created.text()).toBe(201);
  const assessmentId = ((await created.json()) as { id: string }).id;
  await page.goto(`/assessments/${assessmentId}`);
  await page.getByRole("button", { name: "Edit setup" }).click();
  await page.getByRole("dialog").getByLabel("Cycle").fill("E2E-FLOWS");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Start assessment" }).click();
  await expect(page.getByText("In progress").first()).toBeVisible();
  const permission = page.getByRole("button", { name: "Record permission" });
  if (await permission.isVisible()) {
    await permission.click();
    await page.getByRole("dialog").getByLabel("Permission reference").fill("CB/OVS/2027/001 (SAMPLE)");
    await page.getByRole("dialog").getByRole("button", { name: "Record permission" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  const evidence = await api(page).post(`/api/v1/assessments/${assessmentId}/evidence`, { data: { kind: "reference", criterionId: "1.1-C01", evidenceClass: "documented", referenceText: "Board minutes, March 2027 (SAMPLE)" }, headers: origin });
  expect(evidence.status(), await evidence.text()).toBe(201);
  await page.goto(`/assessments/${assessmentId}/evidence`);
  await expect(page.getByText("Board minutes, March 2027 (SAMPLE)").first()).toBeVisible();
  await page.getByRole("button", { name: "Edit evidence" }).click();
  await page.getByRole("dialog").getByText(/personal data/i).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Personal data", { exact: true }).first()).toBeVisible();
  await page.getByRole("link", { name: "Consents" }).click();
  await page.getByRole("button", { name: "Record consent" }).click();
  await page.getByRole("dialog").getByLabel("What it covers").fill("Transaction statistics for 2026, this assessment only (SAMPLE).");
  await page.getByRole("dialog").getByRole("button", { name: "Record consent" }).click();
  await expect(page.getByText("Active", { exact: true }).first()).toBeVisible();
  await shot(page, "22-evidence");
  await axe(page, "evidence");
  await page.getByRole("link", { name: "Reports" }).click();
  await expect(page.getByRole("heading", { name: "Findings" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Live score and trace" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Score snapshots" })).toBeVisible();
  await axe(page, "results-more");
  await page.getByRole("link", { name: "Trends" }).click();
  await expect(page.getByRole("heading", { name: "Across cycles" })).toBeVisible();
  await axe(page, "trends");
  await page.getByRole("link", { name: "Action plan" }).click();
  await expect(page.getByRole("heading", { name: "AI drafts" })).toBeVisible();
  await page.getByRole("link", { name: "Team & roles" }).click();
  const person = page.getByLabel("Person");
  await expect(person.locator("option", { hasText: "owner@example.local" })).toHaveCount(1, { timeout: 15_000 });
  await person.selectOption({ label: (await person.locator("option", { hasText: "owner@example.local" }).textContent())!.trim() });
  await page.getByRole("button", { name: "Add to the team" }).click();
  await expect(page.getByText(/added as Criterion owner/)).toBeVisible();
  await axe(page, "team");
  await page.getByRole("link", { name: "Trends" }).click();
  await page.getByRole("link", { name: "Country report" }).click();
  await page.getByLabel("Cycle", { exact: true }).fill("E2E-FLOWS");
  await page.getByRole("button", { name: "Show", exact: true }).click();
  await expect(page.getByText(/Domains in E2E-FLOWS/)).toBeVisible();
  await shot(page, "23-country");
  await axe(page, "country");
});
