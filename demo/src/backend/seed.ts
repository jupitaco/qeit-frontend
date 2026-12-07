/**
 * The demo's sample market: a team, a signed-off full assessment and an interim update under
 * way. Everything is entered through QEIT's own routes, as people would enter it, so the
 * scores, reviews and audit trail are worked out by QEIT itself. All names are invented.
 */
import { sessions, users } from "@qeit-backend/packages/db/src/schema";
import { hashPassword } from "@qeit-backend/apps/api/src/lib/auth";
import type { Server } from "./server";

export const DEMO_PASSWORD = "Demo-password-2027";
export const TEAM = [
  { key: "admin", email: "admin@demo.qeit", name: "Demo administrator", role: "admin" },
  { key: "lead", email: "lead@demo.qeit", name: "Amara Nwosu", role: "lead" },
  { key: "owner", email: "owner@demo.qeit", name: "Kofi Mensah", role: "owner" },
  { key: "owner2", email: "owner2@demo.qeit", name: "Fatima Diallo", role: "owner" },
  { key: "reviewer", email: "reviewer@demo.qeit", name: "Lindiwe Dube", role: "reviewer" },
  { key: "authority", email: "authority@demo.qeit", name: "Joseph Mwangi", role: "authority" },
  { key: "supervisor", email: "supervisor@demo.qeit", name: "Sipho Ndlovu", role: "supervisor" },
  { key: "executive", email: "executive@demo.qeit", name: "Grace Banda", role: "executive" },
] as const;

type Step = { inPlace: boolean; evidence: string } | null;
type Criterion = { id: string; metric: boolean; measure?: { bands: number[]; higherIsBetter: boolean }; retired?: boolean };
type Dimension = { code: string; name: string; domain: number; statements: string[]; criteria: Criterion[] };

const DOCS = ["Scheme rulebook", "Board minutes", "Operations dashboard", "External audit report", "Incident register", "Participant survey", "Oversight letter", "Test report"];
const stepsFor = (level: number, seed: number): Step[] =>
  [0, 1, 2, 3].map((i) => (i < level - 1 ? { inPlace: true, evidence: `${DOCS[(seed + i) % DOCS.length]} (sample)` } : i === level - 1 ? { inPlace: false, evidence: "" } : null));
const measureFor = (measure: Criterion["measure"], level: number) => {
  if (!measure) return null;
  const { bands, higherIsBetter } = measure;
  if (level <= 1) return higherIsBetter ? bands[0] - Math.abs(bands[0]) * 0.1 - 1 : bands[0] + Math.abs(bands[0]) * 0.1 + 1;
  return bands[Math.min(level, 5) - 2];
};
const CLASSES = ["independently-verified", "independently-verified", "operationally-evidenced", "operationally-evidenced", "operationally-evidenced", "operationally-evidenced", "documented", "documented", "documented", "self-declared"];
// A believable spread: some domains ahead, some behind.
const DOMAIN_BASE = [4, 4, 3, 3, 4, 3, 3];

export const seedDemo = async (server: Server, progress: (done: number, total: number) => void) => {
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const ids: Record<string, string> = {};
  for (const person of TEAM) {
    const [row] = await server.db.insert(users).values({ email: person.email, name: person.name, role: person.role, status: "active", passwordHash, language: "en" }).returning();
    ids[person.key] = row.id;
  }
  const sessionsOf: Record<string, Server["request"]> = {};
  const as = async (key: string) => {
    if (!sessionsOf[key]) {
      const jar: Record<string, string> = {};
      sessionsOf[key] = server.as(jar);
      const person = TEAM.find((p) => p.key === key)!;
      const r = await sessionsOf[key]({ method: "POST", path: "/auth/sign-in", body: { email: person.email, password: DEMO_PASSWORD } });
      if (r.status !== 200) throw new Error(`Demo sign-in failed for ${key}: ${JSON.stringify(r.data)}`);
    }
    return sessionsOf[key];
  };
  const call = async (key: string, method: string, path: string, body?: unknown) => {
    const r = await (await as(key))({ method, path, body });
    if (r.status >= 300) throw new Error(`${method} ${path} as ${key}: ${r.status} ${JSON.stringify(r.data)}`);
    return r.data as any;
  };

  // Market settings: the AI reading runs on the installed server only.
  await call("admin", "PUT", "/settings/ai.enabled", { value: false });
  const institutions: Record<string, string> = {};
  for (const [key, name, kind] of [["switch", "Sample national switch", "operator"], ["bank", "Sample central bank", "central-bank"], ["participant", "Sample Bank A", "participant"]]) {
    institutions[key] = (await call("admin", "POST", "/institutions", { name, kind })).institution.id;
  }
  await call("lead", "PUT", "/settings/evidence.marketReports", { value: ["Monthly switch performance report", "Annual oversight return", "Incident register"] });

  const { library } = await call("lead", "GET", "/library/2.0");
  const dimensions = library.dimensions as Dimension[];
  const fullCriteria = dimensions.flatMap((d) => d.criteria.filter((c) => !c.retired).map((c) => ({ c, d })));
  const interimCriteria = dimensions.map((d) => ({ c: d.criteria.filter((c) => !c.retired)[0], d }));
  const total = fullCriteria.length + interimCriteria.length + 12;
  let done = 0;
  const tick = () => progress(++done, total);

  // ---- a full cycle, answered, reviewed and signed off
  const full = (
    await call("lead", "POST", "/assessments", {
      title: "Sample market · 2027 annual assessment", libraryVersion: "2.0", cycleType: "full", startDate: "2027-01-11", endDate: "2027-05-28",
      reviewMode: "maker-checker", signoffBody: "central-bank", permissionRequired: false, institutionId: institutions.switch,
    })
  ).assessment;
  const half = Math.ceil(dimensions.length / 2);
  await call("lead", "PUT", `/assessments/${full.id}/assignments`, {
    assignments: dimensions.map((d, i) => ({ dimensionCode: d.code, userId: i < half ? ids.owner : ids.owner2 })),
  });
  tick();
  for (const [index, { c, d }] of fullCriteria.entries()) {
    const variation = ((index * 7 + d.domain * 3) % 3) - 1;
    const level = Math.max(1, Math.min(5, DOMAIN_BASE[d.domain % DOMAIN_BASE.length] + variation));
    const owner = dimensions.indexOf(d) < half ? "owner" : "owner2";
    const notAssessable = index === 17 || index === 63;
    const inclusive = /inclus|access|afford/i.test(d.name) && c === d.criteria[0];
    await call(owner, "PUT", `/assessments/${full.id}/entries/${c.id}`, {
      version: 0,
      steps: notAssessable ? null : stepsFor(level, index),
      measured: !notAssessable && c.metric ? measureFor(c.measure, level) : null,
      evidenceClass: CLASSES[index % CLASSES.length],
      notAssessable,
      gapNote: notAssessable ? "Data for this measure is not yet collected; the switch starts reporting it in the next quarter." : "",
      category: null,
      segments: inclusive
        ? [
            { name: "Urban agents", kind: "channel", level: Math.min(5, level + 1), material: true },
            { name: "Rural agents", kind: "geography", level: Math.max(1, level - 1), material: true },
            { name: "Women account holders", kind: "gender", level: null, material: true, missingReason: "Not yet broken down by gender in switch data" },
          ]
        : [],
      findings: c === d.criteria[0] ? d.statements.slice(0, 2).map((statement, i) => ({ statement, status: i === 0 ? "met" : "partly-met", note: i === 0 ? "" : "Applies to some participants only." })) : [],
      comment: index % 11 === 0 ? "Confirmed with the operations team (sample)." : "",
      complete: true,
    });
    if (index % 9 === 0 && !notAssessable) {
      await call(owner, "POST", `/assessments/${full.id}/evidence/reference`, {
        criterionId: c.id, evidenceClass: CLASSES[index % CLASSES.length], heldByOther: false, contributor: null, consentRef: null,
        referenceText: `${DOCS[index % DOCS.length]}, held by the switch's operations team (sample)`,
      });
    }
    tick();
  }
  await call("reviewer", "POST", `/assessments/${full.id}/review`, { criterionIds: fullCriteria.map(({ c }) => c.id), decision: "approve" });
  tick();
  await call("lead", "POST", `/assessments/${full.id}/submit`, {});
  tick();
  await call("authority", "POST", `/assessments/${full.id}/signoff`, { decision: "sign-off", note: "Validated by the review committee (sample)." });
  tick();
  const { results } = await call("lead", "GET", `/assessments/${full.id}/results`);
  const owners = [["Head of Operations", "A", "2027-09-30", "in-progress"], ["Chief Risk Officer", "R", "2027-10-31", "not-started"], ["Head of Participant Relations", "R", "2027-12-15", "not-started"]];
  for (const [i, action] of (results.plan as { id: string }[]).slice(0, 3).entries()) {
    const [ownerName, raciRole, targetDate, status] = owners[i];
    await call("lead", "PUT", `/assessments/${full.id}/plan/${action.id}`, { ownerName, raciRole, targetDate, status });
  }
  tick();

  // ---- an interim update under way
  const interim = (
    await call("lead", "POST", "/assessments", {
      title: "Sample market · Q3 2027 interim update", libraryVersion: "2.0", cycleType: "interim", parentId: full.id, startDate: "2027-07-05", endDate: "2027-09-24",
      reviewMode: "maker-checker", signoffBody: "central-bank", permissionRequired: false, institutionId: institutions.switch,
    })
  ).assessment;
  const firstDomains = dimensions.filter((d) => d.domain <= 1);
  await call("lead", "PUT", `/assessments/${interim.id}/assignments`, {
    assignments: [...firstDomains.map((d) => ({ dimensionCode: d.code, userId: ids.owner })), ...dimensions.filter((d) => d.domain === 2).map((d) => ({ dimensionCode: d.code, userId: ids.owner2 }))],
  });
  tick();
  const answered: string[] = [];
  for (const [index, { c, d }] of interimCriteria.entries()) {
    if (d.domain > 2) {
      tick();
      continue;
    }
    const owner = d.domain <= 1 ? "owner" : "owner2";
    const level = Math.max(1, Math.min(5, DOMAIN_BASE[d.domain] + (index % 2)));
    const draft = index % 5 === 4;
    await call(owner, "PUT", `/assessments/${interim.id}/entries/${c.id}`, {
      version: 0, steps: stepsFor(level, index + 3), measured: c.metric ? measureFor(c.measure, level) : null, evidenceClass: CLASSES[(index + 2) % CLASSES.length],
      notAssessable: false, gapNote: "", category: null, segments: [], findings: [], comment: "", complete: !draft,
    });
    if (!draft) answered.push(c.id);
    tick();
  }
  await call("reviewer", "POST", `/assessments/${interim.id}/review`, { criterionIds: answered.slice(0, 4), decision: "approve" });
  await call("reviewer", "POST", `/assessments/${interim.id}/review`, {
    criterionIds: answered.slice(4, 6), decision: "reject", reason: "Please attach the latest incident register; the one cited is from 2026.",
  });
  tick();

  // Nobody stays signed in: the viewer chooses who to be.
  await server.db.delete(sessions);
  tick();
};
