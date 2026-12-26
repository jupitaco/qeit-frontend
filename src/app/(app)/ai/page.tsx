"use client";
import { ErrorBox, PageSkeleton } from "@/components/common";
import {
  Badge,
  ButtonLink,
  Callout,
  Fact,
  PageHeader,
  Section,
} from "@/components/ui";
import { useSession } from "@/lib/session";
import { useCall } from "@/lib/use-api";
import { BookOpen, KeyRound, Settings } from "lucide-react";
import { useTranslations } from "next-intl";

/**
 * AI on this server (Figma "AI status"): the switch, the local runtime and the model, from GET /ai/status.
 * The queue and reading statistics in the design are not in the API (X-04), so they are left out.
 */
export default function AiStatusPage() {
  const t = useTranslations("aiPage");
  const { can } = useSession();
  const ai = useCall("getAiStatus", {});
  if (ai.loading && !ai.data) return <PageSkeleton side={false} />;
  if (ai.error) return <ErrorBox error={ai.error} onRetry={ai.reload} />;
  const s = ai.data!;
  const ready = s.enabled && s.runtimeReachable && s.modelPresent;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t("title")}
        description={t("intro")}
        actions={
          <>
            {can("library.read") && (
              <ButtonLink href="/library" variant="secondary" icon={BookOpen}>
                {t("library")}
              </ButtonLink>
            )}
            {can("api_clients.manage") && (
              <ButtonLink
                href="/api-clients"
                variant="secondary"
                icon={KeyRound}
              >
                {t("apiClients")}
              </ButtonLink>
            )}
            {can("settings.manage") && (
              <ButtonLink href="/settings" icon={Settings}>
                {t("change")}
              </ButtonLink>
            )}
          </>
        }
      />
      {s.enabled && !s.runtimeReachable && (
        <Callout tone="danger" title={t("unreachableTitle")}>
          {t("unreachableBody")}
        </Callout>
      )}
      {s.enabled && s.runtimeReachable && !s.modelPresent && (
        <Callout tone="amber" title={t("noModelTitle", { model: s.model })}>
          {t("noModelBody", { model: s.model })}
        </Callout>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Section
          title={t("status")}
          action={
            <Badge tone={ready ? "success" : s.enabled ? "amber" : "neutral"}>
              {ready ? t("ready") : s.enabled ? t("notReady") : t("off")}
            </Badge>
          }
        >
          <div className="grid gap-2 sm:grid-cols-2">
            <Fact label={t("reading")} value={s.enabled ? t("on") : t("off")} />
            <Fact
              label={t("drafts")}
              value={s.actionDrafts ? t("on") : t("off")}
            />
            <Fact label={t("provider")} value={s.provider} />
            <Fact
              label={t("model")}
              value={<span className="font-mono text-xs">{s.model}</span>}
            />
            <Fact
              label={t("runtime")}
              value={s.runtimeReachable ? t("reachable") : t("unreachable")}
            />
            <Fact
              label={t("digest")}
              value={
                <span className="break-all font-mono text-xs">
                  {s.modelDigest ?? "—"}
                </span>
              }
            />
          </div>
        </Section>
        <Callout tone="info" title={t("advisoryTitle")}>
          {t("advisoryBody")}
        </Callout>
      </div>
    </div>
  );
}
