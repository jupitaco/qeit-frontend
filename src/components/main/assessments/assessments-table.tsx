"use client";

import { Section } from "@/components/ui/screens-uis";
import {
  TableRangeDate,
  TableStatus,
} from "@/components/ui/table-component/table-pills";
import TableComponent, {
  Column,
} from "@/components/ui/table-component/table-component";
import { usePaginationContext } from "@/context/paginate-context";
import { AssessmentDetailsType } from "@/types/assessments";
import { useTranslations } from "next-intl";

export default function AssessmentsTable() {
  const t = useTranslations("assessments");
  const tr = useTranslations("removal");
  const tl = useTranslations("list");
  const { data } = usePaginationContext();

  const items = data?.assets || [];

  const kind = (a: (typeof items)[number]) =>
    `${a.kind === "interim" ? tl("interim") : tl("full")} · ${a.mode === "self_assessment" ? tl("self") : a.scope === "participant" ? tl("participant") : tl("assessment")}`;

  const column: Column<AssessmentDetailsType>[] = [
    {
      title: "Cycle",
      key: "title",
      render: (_, { title }) => title,
    },
    {
      title: "Cycle",
      key: "cycleLabel",
      render: (_, { cycleLabel }) => cycleLabel,
    },
    {
      title: "Kind and mode",
      key: "kind",
      render: (_, record) => <> {kind(record)} </>,
    },

    {
      title: "Status",
      key: "status",
      render: (_, { status }) => <TableStatus status={status} />,
    },
    {
      title: "Date",
      key: "status",
      render: (_, { startDate, endDate }) => (
        <TableRangeDate startDate={startDate} endDate={endDate} />
      ),
    },
    {
      title: "Your Role",
      key: "status",
      render: (_, { myRoles }) => <>{myRoles?.join(", ") || "-"}</>,
    },
  ];

  return (
    <Section title={tl("all")} description={tl("allIntro")} bodyClassName="p-0">
      <TableComponent
        title="Assessments"
        columns={column}
        data={data?.assets || []}
      />
    </Section>
  );
}
