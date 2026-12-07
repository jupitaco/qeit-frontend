"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Save, UserPlus, X } from "lucide-react";
import { Button, Section, Select } from "@/components/ui";
import { ErrorBox, Loading, Notice } from "@/components/common";
import { api, type User } from "@/lib/api";
import { useAssessment } from "@/lib/assessment-context";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

type Pair = { dimensionCode: string; userId: string };

/** The lead assigns dimension owners; owners then see and answer only their dimensions (FR-QEIT-30). */
export default function TeamPage() {
  const t = useTranslations("team");
  const tApp = useTranslations("app");
  const { can } = useSession();
  const { assessment, library, assignments, reload } = useAssessment();
  const people = useApi<{ users: User[] }>("/users");
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!dirty) setPairs(assignments.map(({ dimensionCode, userId }) => ({ dimensionCode, userId })));
  }, [assignments, dirty]);
  if (!can("assessments.manage")) return <ErrorBox error={tApp("noAccess")} />;
  if (!library || (people.loading && !people.data)) return <Loading />;
  const owners = (people.data?.users ?? []).filter((u) => ["owner", "lead"].includes(u.role) && u.status !== "disabled");
  const name = (id: string) => owners.find((u) => u.id === id)?.name ?? people.data?.users.find((u) => u.id === id)?.name ?? "—";
  const change = (next: Pair[]) => {
    setPairs(next);
    setDirty(true);
    setSaved(false);
  };
  const add = (codes: string[], userId: string) =>
    change([...pairs, ...codes.filter((code) => !pairs.some((p) => p.dimensionCode === code && p.userId === userId)).map((dimensionCode) => ({ dimensionCode, userId }))]);
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/assessments/${assessment.id}/assignments`, { method: "PUT", body: { assignments: pairs } });
      setDirty(false);
      setSaved(true);
      await reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const locked = assessment.status === "closed";
  const domains = library.domains ?? [{ name: "", short: "", question: "" }];
  return (
    <Section
      title={t("title")}
      description={t("intro")}
      action={
        <Link href="/people">
          <Button size="sm" variant="secondary" icon={UserPlus}>{t("invite")}</Button>
        </Link>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBox error={error} />
        {owners.length === 0 && <Notice tone="warn">{t("noOwners")}</Notice>}
        {domains.map((domain, index) => {
          const dims = library.dimensions.filter((d) => (library.domains ? d.domain === index : true));
          return (
            <div key={index} className="rounded-lg border border-line">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-subtle px-3 py-2">
                <h3 className="text-sm font-medium">{domain.short ? `${domain.short} · ${domain.name}` : t("title")}</h3>
                {!locked && owners.length > 0 && (
                  <Select compact className="w-64" aria-label={`${t("owner")}: ${domain.name}`} value="" onChange={(e) => e.target.value && add(dims.map((d) => d.code), e.target.value)}>
                    <option value="">+ {t("owner")} ({dims.length})</option>
                    {owners.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </Select>
                )}
              </div>
              <ul className="divide-y divide-line/70">
                {dims.map((d) => {
                  const mine = pairs.filter((p) => p.dimensionCode === d.code);
                  return (
                    <li key={d.code} className="flex flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center">
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="tabular-nums text-muted">{d.code}</span> {d.name}
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        {mine.length === 0 && <span className="text-xs text-muted">{t("unassigned")}</span>}
                        {mine.map((p) => (
                          <span key={p.userId} className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2 py-0.5 text-xs">
                            {name(p.userId)}
                            {!locked && (
                              <button type="button" aria-label={`${tApp("remove")} ${name(p.userId)}`} onClick={() => change(pairs.filter((x) => !(x.dimensionCode === d.code && x.userId === p.userId)))} className="text-muted hover:text-danger">
                                <X size={12} />
                              </button>
                            )}
                          </span>
                        ))}
                        {!locked && owners.length > 0 && (
                          <Select compact className="w-44" aria-label={`${t("owner")}: ${d.code} ${d.name}`} value="" onChange={(e) => e.target.value && add([d.code], e.target.value)}>
                            <option value="">+ {t("owner")}</option>
                            {owners.filter((u) => !mine.some((p) => p.userId === u.id)).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                          </Select>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {!locked && (
          <div className="sticky bottom-0 flex items-center gap-3 rounded-lg border border-line bg-white/95 p-3 backdrop-blur">
            <Button icon={Save} disabled={busy || !dirty} onClick={() => void save()}>{t("saveAssignments")}</Button>
            <span className="text-xs text-muted" role="status">{saved ? tApp("saved") : ""}</span>
          </div>
        )}
      </div>
    </Section>
  );
}
