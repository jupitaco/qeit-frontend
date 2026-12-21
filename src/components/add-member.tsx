"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { UserPlus } from "lucide-react";
import { Button, Field, Section, Select } from "./ui";
import { ErrorBox, Notice } from "./common";
import { call } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { AssessmentRole, DimensionView } from "@/lib/types";

type Person = { id: string; name: string; email: string; institution: string | null };

/**
 * Adds someone who already has a QEIT account, without an invitation email. An administrator picks from every active
 * user; a lead picks from the people on their other assessments (the user list is for administrators only).
 */
export function AddExistingMember({ assessmentId, roles, dimensions, onAdded }: { assessmentId: string; roles: AssessmentRole[]; dimensions: DimensionView[]; onAdded: () => Promise<void> }) {
  const t = useTranslations("addMember");
  const tr = useTranslations("roles");
  const { can } = useSession();
  const admin = can("users.manage");
  const [people, setPeople] = useState<Person[] | null>(null);
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<AssessmentRole>("criterion_owner");
  const [dims, setDims] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const found = new Map<string, Person>();
        if (admin) {
          for (const u of (await call("listUsers", { query: { limit: 200, status: "active" } })).items) found.set(u.id, { id: u.id, name: u.name, email: u.email, institution: u.institution?.name ?? null });
        } else {
          const mine = (await call("listAssessments", { query: { limit: 100 } })).items.filter((a) => a.id !== assessmentId && a.myRoles.includes("assessment_lead")).slice(0, 20);
          const lists = await Promise.all(mine.map((a) => call("listMembers", { params: { id: a.id } }).catch(() => null)));
          for (const list of lists) for (const m of list?.items ?? []) found.set(m.userId, { id: m.userId, name: m.name, email: m.email, institution: m.institution?.name ?? null });
        }
        if (live) setPeople([...found.values()].sort((a, b) => a.name.localeCompare(b.name)));
      } catch (e) {
        if (live) setError(e as Error);
      }
    };
    void load();
    return () => {
      live = false;
    };
  }, [admin, assessmentId]);

  const add = async () => {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const m = await call("addMember", { params: { id: assessmentId }, body: { userId, role, dimensionCodes: role === "criterion_owner" && dims.length ? dims : null } });
      setDone(t("added", { name: m.name, role: tr(m.role) }));
      setUserId("");
      setDims([]);
      await onAdded();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title={t("title")} description={admin ? t("introAdmin") : t("introLead")}>
      <div className="flex flex-col gap-3">
        <ErrorBox error={error} />
        {done && <Notice tone="ok">{done}</Notice>}
        {people !== null && people.length === 0 ? (
          <p className="text-sm text-muted">{t("nobody")}</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("person")} htmlFor="add-person">
              <Select id="add-person" value={userId} disabled={people === null} onChange={(e) => setUserId(e.target.value)}>
                <option value="">{people === null ? t("loading") : t("choose")}</option>
                {(people ?? []).map((p) => <option key={p.id} value={p.id}>{p.name} · {p.email}{p.institution ? ` (${p.institution})` : ""}</option>)}
              </Select>
            </Field>
            <Field label={t("role")} htmlFor="add-role">
              <Select id="add-role" value={role} onChange={(e) => setRole(e.target.value as AssessmentRole)}>
                {roles.map((r) => <option key={r} value={r}>{tr(r)}</option>)}
              </Select>
            </Field>
            {role === "criterion_owner" && (
              <Field label={t("dimensions")} htmlFor="add-dims" hint={t("dimensionsHint")} className="sm:col-span-2">
                <Select id="add-dims" multiple className="h-28" value={dims} onChange={(e) => setDims([...e.target.selectedOptions].map((o) => o.value))}>
                  {dimensions.map((d) => <option key={d.code} value={d.code}>{d.code} {d.name}</option>)}
                </Select>
              </Field>
            )}
          </div>
        )}
        <div>
          <Button icon={UserPlus} disabled={busy || !userId} onClick={() => void add()}>{t("add")}</Button>
        </div>
      </div>
    </Section>
  );
}
