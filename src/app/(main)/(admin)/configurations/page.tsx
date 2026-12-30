import LibraryPage from "@/components/main/admin/configs/configs";
import { SearchParams } from "@/types/global";
import { Metadata } from "next";
import { use } from "react";

export const metadata: Metadata = {
  title: "Configurations",
};

export default function Page({ searchParams }: SearchParams) {
  const params = use(searchParams);
  return (
    <main>
      <LibraryPage params={params} />
    </main>
  );
}
