"use client";

import { usePaginationContext } from "@/context/paginate-context";
import { Search as LucideSearch } from "lucide-react";

const Search = ({
  placeholder,
  className,
}: {
  placeholder: string;
  className?: string;
}) => {
  const { searchValue, debouncedSearch, isPending } = usePaginationContext();

  return (
    <article
      data-pending={isPending ? "true" : undefined}
      className={`flex flex-1 items-center gap-2 ${className} border-Line rounded-lg border px-4`}
    >
      <LucideSearch className="text-grey-300" />
      <input
        type="search"
        placeholder={placeholder}
        className="flex-1 bg-transparent! px-4 py-3 focus:outline-none"
        defaultValue={searchValue}
        onChange={(e) => debouncedSearch(e.target.value)}
      />
    </article>
  );
};

export default Search;
