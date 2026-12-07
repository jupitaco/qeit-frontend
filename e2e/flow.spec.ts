import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFileSync, mkdirSync } from "node:fs";

/**
 * One assessment cycle through the screens, by the people who do each step: the lead starts it
 * and assigns owners, an owner answers with evidence, the reviewer approves in a batch, the
 * authority signs off, the lead closes it, and the executive sees the official result.
 */
const PASSWORD = process.env.QEIT_DEMO_PASSWORD ?? "Training-2027";
const shots = process.env.QEIT_SHOTS ?? "/tmp/qeit-shots";
mkdirSync(shots, { recursive: true });

/** Sign in as one of the demonstration team. Sign-in is limited to 10 tries a minute, so wait out the limit if it is hit. */
const signIn = async (page: Page, email: string) => {
  await page.context().clearCookies();
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await page.goto("/sign-in");
    await page.getByLabel(/^Email/).fill(email);
    await page.getByLabel(/^Password/).fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    const limited = page.getByRole("alert").filter({ hasText: /Rate limit/ });
    const welcome = page.getByRole("heading", { name: /Welcome/ });
    await expect(welcome.or(limited)).toBeVisible();
    if (await welcome.isVisible()) return;
    await page.waitForTimeout(30_000);
  }
  throw new Error(`Could not sign in as ${email}`);
};
const shot = (page: Page, name: string) => page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
const axe = async (page: Page, name: string) => {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const serious = result.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
  writeFileSync(`${shots}/axe-${name}.json`, JSON.stringify(serious.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => n.target) })), null, 2));
  expect(serious, `${name}: ${serious.map((v) => v.id).join(", ")}`).toEqual([]);
};

test("a full cycle through the screens", async ({ page }) => {
  // Wrong passwords are refused with a plain message.
  await page.goto("/sign-in");
  await axe(page, "sign-in");
  await page.getByLabel(/^Email/).fill("lead@demo.qeit");
  await page.getByLabel(/^Password/).fill("wrong-password-1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "do not match" })).toBeVisible();

  // ---- the lead starts a full cycle, then an interim update to it
  await signIn(page, "lead@demo.qeit");
  await page.getByRole("link", { name: "Assessments" }).first().click();
  await page.getByRole("button", { name: "New assessment" }).click();
  await page.getByLabel("Title").fill("E2E full cycle 2027");
  await expect(page.getByRole("button", { name: "Start the assessment" })).toBeDisabled();
  await page.getByLabel("Criteria library version").selectOption("2.0");
  await page.getByLabel("Start date").fill("2027-01-04");
  await page.getByLabel("End date").fill("2027-06-30");
  await page.getByRole("button", { name: "Start the assessment" }).click();
  await expect(page.getByRole("heading", { name: /E2E full cycle 2027/ })).toBeVisible();
  await page.goto("/assessments/new");
  await page.getByLabel("Title").fill("E2E interim update");
  await page.getByLabel("Criteria library version").selectOption("2.0");
  await page.getByText("Interim update", { exact: true }).click();
  await page.getByLabel("Full cycle this update belongs to").selectOption({ label: "E2E full cycle 2027" });
  await page.getByLabel("Start date").fill("2027-07-01");
  await page.getByLabel("End date").fill("2027-09-30");
  await page.getByLabel("Review").selectOption("maker-checker");
  await page.getByRole("button", { name: "Start the assessment" }).click();
  await expect(page.getByRole("heading", { name: /E2E interim update/ })).toBeVisible();
  const assessmentUrl = page.url();
  const assessmentId = assessmentUrl.split("/").pop()!;
  await shot(page, "01-criteria");
  await axe(page, "criteria");

  // Assign the first domain to the owner.
  await page.getByRole("link", { name: "Team" }).click();
  const firstDomain = page.getByLabel(/^Owner: Legal Basis and Governance/);
  await firstDomain.selectOption({ label: "Demo criterion owner" });
  await page.getByRole("button", { name: "Save assignments" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  await shot(page, "02-team");

  // ---- the owner answers 1.1.1 with step evidence and a file
  await signIn(page, "owner@demo.qeit");
  await page.goto(assessmentUrl);
  await expect(page.getByRole("tab", { name: "My dimensions", selected: true })).toBeVisible();
  await page.getByRole("link", { name: /1\.1\.1/ }).click();
  await expect(page.getByRole("heading", { name: /Policy, mandate and accountability/ })).toBeVisible();
  const yes = (level: number) => page.getByRole("radiogroup", { name: new RegExp(`For Level ${level}`) }).getByLabel("Yes");
  await yes(2).check();
  await page.locator("#step-evidence-0").fill("Scheme rulebook, clause 4 (draft 2026)");
  await yes(3).check();
  await page.locator("#step-evidence-1").fill("Board minute 2026/14 approving the rulebook");
  await page.getByRole("radiogroup", { name: /For Level 4/ }).getByLabel("No").check();
  await page.getByLabel("Evidence class", { exact: true }).selectOption("documented");
  await expect(page.locator("dd").filter({ hasText: /^3$/ }).first()).toBeVisible();
  await page.getByRole("button", { name: "Add a file" }).click();
  await page.setInputFiles("#evidence-file", { name: "board-minute-2026-14.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n% QEIT e2e sample\n") });
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("board-minute-2026-14.pdf")).toBeVisible();
  await page.getByRole("button", { name: "Mark complete for review" }).click();
  await page.waitForURL(/criteria\/1\.2\.1/);
  // The owner cannot answer a dimension outside their assignment.
  await page.goto(`${assessmentUrl}/criteria/7.1.1`);
  await expect(page.getByText(/not assigned to this dimension/)).toBeVisible();
  await page.goto(`${assessmentUrl}/criteria/1.1.1`);
  await expect(page.getByText("Awaiting review").first()).toBeVisible();
  await shot(page, "03-entry");
  await axe(page, "entry");

  // ---- the lead answers the rest (through the API, as the workbook or a long session would)
  await signIn(page, "lead@demo.qeit");
  const library = await (await page.request.get(`/api/v1/library/2.0`)).json();
  const asked: string[] = library.library.dimensions.map((d: { criteria: { id: string }[] }) => d.criteria[0].id).filter((id: string) => id !== "1.1.1");
  for (const [i, id] of asked.entries()) {
    const level = 1 + (i % 5);
    const steps = [0, 1, 2, 3].map((s) => (s < level - 1 ? { inPlace: true, evidence: `Evidence ${s}` } : s === level - 1 ? { inPlace: false, evidence: "" } : null));
    const response = await page.request.put(`/api/v1/assessments/${assessmentId}/entries/${id}`, {
      data: { version: 0, steps, evidenceClass: i % 3 === 0 ? "independently-verified" : "documented", complete: true, segments: [], findings: [], comment: "" },
    });
    expect(response.status(), id).toBe(200);
  }
  // Under maker-checker the lead cannot approve; submitting is blocked until all are approved.
  await page.goto(assessmentUrl);
  await expect(page.getByRole("button", { name: "Submit for validation" })).toBeDisabled();

  // ---- the reviewer approves everything in one batch
  await signIn(page, "reviewer@demo.qeit");
  await page.goto(`${assessmentUrl}/review`);
  await page.getByText("Select all").click();
  await shot(page, "04-review");
  await axe(page, "review");
  await page.getByRole("button", { name: "Approve selected" }).click();
  await expect(page.getByText(/35 actioned, 0 skipped/)).toBeVisible();

  // ---- the lead submits
  await signIn(page, "lead@demo.qeit");
  await page.goto(assessmentUrl);
  await page.getByRole("button", { name: "Submit for validation" }).click();
  await expect(page.getByText(/Submitted for validation\. The review authority/)).toBeVisible();

  // ---- the authority signs off
  await signIn(page, "authority@demo.qeit");
  await page.goto(assessmentUrl);
  await page.getByRole("button", { name: "Sign off" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign off" }).click();
  await expect(page.getByText(/Signed off\. Results are now official/)).toBeVisible();

  // ---- the lead sets a plan owner and closes the cycle
  await signIn(page, "lead@demo.qeit");
  await page.goto(`${assessmentUrl}/results`);
  await expect(page.getByText("Official result: signed off").first()).toBeVisible();
  const owner = page.getByLabel("Owner CA-01");
  await owner.fill("Head of Operations");
  await owner.blur();
  await expect(page.getByLabel("Owner CA-01")).toHaveValue("Head of Operations");
  await shot(page, "05-results");
  await axe(page, "results");
  await page.goto(assessmentUrl);
  await page.getByRole("button", { name: "Close the cycle" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Close the cycle" }).click();
  await expect(page.getByText(/Closed\. The results are frozen/)).toBeVisible();

  // ---- exports: the lead asks for a PDF in Portuguese and it renders
  await page.goto(`${assessmentUrl}/files`);
  await page.getByLabel("Exports").selectOption("pdf");
  await page.getByLabel("Language").last().selectOption("pt");
  await page.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("link", { name: "Download" }).first()).toBeVisible({ timeout: 60_000 });
  await shot(page, "06-files");

  // ---- the executive sees the official result on the dashboard, and no raw entries
  await signIn(page, "executive@demo.qeit");
  await expect(page.getByText("Latest official result")).toBeVisible();
  await expect(page.getByRole("link", { name: "E2E interim update" }).first()).toBeVisible();
  await shot(page, "07-executive-dashboard");
  await axe(page, "dashboard");
  const raw = await page.request.get(`/api/v1/assessments/${assessmentId}/entries`);
  expect(raw.status()).toBe(403);

  // ---- the same screens in French
  await page.getByLabel("Language").selectOption("fr");
  await expect(page.getByText("Dernier résultat officiel")).toBeVisible();
  await page.goto(`${assessmentUrl}/results`);
  await expect(page.getByText("Score composite de qualité").first()).toBeVisible();
  await shot(page, "08-results-fr");
  await page.getByLabel("Langue").selectOption("en");

  // ---- the administrator manages people and settings
  await signIn(page, "admin@demo.qeit");
  await page.getByRole("link", { name: "People" }).first().click();
  await page.getByLabel("Name", { exact: true }).fill("Nadia Owner");
  await page.getByLabel("Email", { exact: true }).fill(`nadia-${Date.now()}@demo.qeit`);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(/Send this link to Nadia Owner/)).toBeVisible();
  const link = (await page.locator("p.font-mono").textContent())!;
  await shot(page, "09-people");
  await axe(page, "people");
  await page.getByRole("link", { name: "Settings" }).first().click();
  await expect(page.getByText("Clarification log #8")).toBeVisible();
  await shot(page, "10-settings");
  await axe(page, "settings");

  // ---- the invited person sets a password and lands on the dashboard
  await page.context().clearCookies();
  await page.goto(new URL(link).pathname);
  await expect(page.getByText(/Nadia Owner, you have been invited/)).toBeVisible();
  await page.getByLabel("New password").fill("Owner-password-2027");
  await page.getByLabel("Confirm password").fill("Owner-password-2027");
  await page.getByRole("button", { name: "Set password and sign in" }).click();
  await expect(page.getByRole("heading", { name: /Welcome, Nadia Owner/ })).toBeVisible();
});
