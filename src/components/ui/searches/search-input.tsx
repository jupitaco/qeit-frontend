"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useTransition, useCallback, useRef, useEffect } from "react";

interface SearchInputProps {
  placeholder: string;
  defaultValue?: string;
}

export default function SearchInput({
  placeholder,
  defaultValue,
}: SearchInputProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const timeoutRef = useRef<NodeJS.Timeout>(undefined);

  const handleSearch = useCallback(
    (term: string) => {
      const params = new URLSearchParams(searchParams);

      if (term) {
        params.set("search", term);
      } else {
        params.delete("search");
      }

      // Reset to page 1 when searching
      params.set("page", "1");

      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`, { scroll: false });
      });
    },
    [pathname, router, searchParams],
  );

  const debouncedSearch = useCallback(
    (term: string) => {
      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Set new timeout
      timeoutRef.current = setTimeout(() => {
        handleSearch(term);
      }, 200); // 200ms delay
    },
    [handleSearch],
  );

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <article
      className={`flex w-full items-center gap-2 max-w-xs border-Line rounded-lg border px-4`}
    >
      <Search />
      <input
        type="search"
        placeholder={placeholder}
        className="flex-1 bg-transparent px-4 py-3 focus:outline-none"
        defaultValue={defaultValue}
        onChange={(e) => debouncedSearch(e.target.value)}
        data-pending={isPending ? "true" : undefined}
      />
    </article>
  );
}
