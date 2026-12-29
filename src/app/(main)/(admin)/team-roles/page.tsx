import { TeamsHeader } from "@/components/main/admin/team/workspace";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Workspace Settings",
};

export default function page() {
  return (
    <main>
      <TeamsHeader part="users" />
    </main>
  );
}
