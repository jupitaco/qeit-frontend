"use client";
import { FilesView } from "@/components/files-view";

/** Offline workbook: download it, fill it in without a connection, import it back (FR-QEIT-11). */
export default function FilesPage() {
  return <FilesView part="workbook" />;
}
