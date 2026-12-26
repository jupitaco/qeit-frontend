import { ActivityItemType, SessionType } from "@/types/admin";
import { AuthUserDataType } from "@/types/auth";

import { debouncer } from "@/utils/helpers";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

export type Assets = AuthUserDataType[];

export type UsePaginateData = {
  totalCount: number;
  pageSize: number;
  totalPages: number;
  assets: Assets;
};

export default function usePagination(data?: UsePaginateData) {
  const pathName = usePathname();

  const searchParams = useSearchParams();
  const { replace } = useRouter();
  const [isPending, startTransition] = useTransition();

  const searchValue = searchParams.get("search")?.toString() || "";
  const filterValue = searchParams.get("filter")?.toString() || "";
  const statusValue = searchParams.get("status")?.toString() || "";

  const queryValue = (key: string) => {
    return searchParams.get(key)?.toString() || "";
  };

  const currentPage = Number(searchParams.get("page") || "1");
  const totalPages = data?.totalPages || 0;
  const pageSize = data?.pageSize || 0;
  const totalCount = data?.totalCount || 0;

  const createPageURL = (pageNumber: number | string) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", pageNumber.toString());
    return `${pathName}?${params.toString()}`;
  };

  const createPageLimitURL = (pageLimit: number | string) => {
    const params = new URLSearchParams(searchParams);
    params.set("limit", pageLimit.toString());
    return `${pathName}?${params.toString()}`;
  };

  const setPageLimit = (pageLimit: number | string) => {
    const pageUrl = createPageLimitURL(pageLimit);
    startTransition(() => {
      replace(pageUrl);
    });
  };

  const createSearchURL = (key: string, query: string) => {
    const params = new URLSearchParams(searchParams);

    if (query !== "") {
      params.set(key, query);
    } else {
      params.delete(key);
    }
    return `${pathName}?${params.toString()}`;
  };

  const handleSearchUrl = (query: string) => {
    const currentSearch = searchParams.get("search") || "";

    if (query !== currentSearch) {
      // Only update if the query has changed
      const pageUrl = createSearchURL("search", query);
      startTransition(() => {
        replace(pageUrl);
      });
    }
  };

  const handleFilterUrl = (query: string) => {
    const currentFilter = searchParams.get("filter") || "";

    if (query !== currentFilter) {
      // Only update if the query has changed
      const pageUrl = createSearchURL("filter", query);
      startTransition(() => {
        replace(pageUrl);
      });
    }
  };

  const handleStatusUrl = (query: string) => {
    const currentStatus = searchParams.get("status") || "";

    if (query !== currentStatus) {
      // Only update if the query has changed
      const pageUrl = createSearchURL("status", query);
      startTransition(() => {
        replace(pageUrl);
      });
    }
  };

  const handleUpdatePageURL = (key: string, query: string) => {
    const currentSearch = searchParams.get(key) || "";

    if (query !== currentSearch) {
      // Only update if the query has changed
      const pageUrl = createSearchURL(key, query);
      startTransition(() => {
        replace(pageUrl);
      });
    }
  };

  const handleMultiplePageURL = (queries: { key: string; query: string }[]) => {
    const params = new URLSearchParams(searchParams.toString());
    let hasChanged = false;

    queries.forEach(({ key, query }) => {
      const currentSearch = params.get(key) || "";

      if (query !== currentSearch) {
        hasChanged = true;
        if (query !== "") {
          params.set(key, query);
        } else {
          params.delete(key);
        }
      }
    });

    if (hasChanged) {
      startTransition(() => {
        replace(`${pathName}?${params.toString()}`);
      });
    }
  };

  const handlePageUrl = (pageNumber: number) => {
    const pageUrl = createPageURL(pageNumber);
    startTransition(() => {
      replace(pageUrl);
    });
  };

  const handlePrev = () => {
    if (currentPage > 1) {
      const prevPage = currentPage - 1;
      const pageUrl = createPageURL(prevPage);
      startTransition(() => {
        replace(pageUrl);
      });
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      const prevPage = currentPage + 1;
      const pageUrl = createPageURL(prevPage);
      startTransition(() => {
        replace(pageUrl);
      });
    }
  };

  const goToPageNumber = (pageNumber: number) => {
    if (pageNumber <= totalPages && currentPage !== pageNumber) {
      const pageURl = createPageURL(pageNumber);
      startTransition(() => {
        replace(pageURl);
      });
    }
  };

  const debouncedSearch = debouncer(handleSearchUrl, 350);

  const previousBtnState = currentPage === 1;
  const nextBtnState = currentPage === totalPages;

  return {
    currentPage,
    totalPages,
    pageSize,
    totalCount,
    handlePrev,
    handleNext,
    goToPageNumber,
    previousBtnState,
    nextBtnState,
    isPending,
    setPageLimit,
    handlePageUrl,
    handleSearchUrl,
    data,
    debouncedSearch,
    searchValue,
    handleFilterUrl,
    filterValue,
    statusValue,
    handleStatusUrl,
    handleUpdatePageURL,
    handleMultiplePageURL,
    queryValue,
  };
}
