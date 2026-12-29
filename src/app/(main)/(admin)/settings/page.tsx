import { WorkspaceHeader } from "@/components/main/admin/workspace/workspace";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Workspace Settings",
};

export default function page() {
  return (
    <main>
      <WorkspaceHeader />
    </main>
  );
}
