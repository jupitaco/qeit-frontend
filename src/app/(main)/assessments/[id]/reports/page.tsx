"use client";
import { FilesView } from "@/components/files-view";

/** Reports and exports: PDF, Excel, PowerPoint or JSON, in any of the three languages, anonymised if needed. */
export default function ReportsPage() {
  return <FilesView part="exports" />;
}
