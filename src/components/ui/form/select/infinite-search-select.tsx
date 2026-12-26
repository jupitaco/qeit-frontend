import { useState, useRef, useEffect, useCallback } from "react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "./select";
import { cn } from "cn";
import { ResponseType } from "@/types/api";

interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
}

interface BaseQueryParams {
  SearchTerm?: string;
  PageNumber?: number;
  PageSize?: number;
  [key: string]: any;
}

interface InfiniteSearchSelectProps<T, P extends BaseQueryParams> {
  label?: string;
  placeholder?: string;
  value: string | number | undefined;
  disabled?: boolean;
  onChange: (value: string) => void;
  fetchData: (params: P) => Promise<ResponseType<PaginatedResponse<T>>>;
  getOptionValue: (item: T) => string | number;
  getOptionLabel: (item: T) => string;
  additionalParams?: Omit<P, "SearchTerm" | "PageNumber" | "PageSize">;
  pageSize?: number;
  triggerClassName?: string;
  searchDebounce?: number;
}

function InfiniteSearchSelect<T, P extends BaseQueryParams>({
  placeholder = "Choose an option",
  value,
  disabled,
  onChange,
  fetchData,
  getOptionValue,
  getOptionLabel,
  additionalParams,
  pageSize = 20,
  triggerClassName,
  searchDebounce = 300,
}: InfiniteSearchSelectProps<T, P>) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<T | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout>(undefined);

  const loadData = useCallback(
    async (page: number, search: string, reset: boolean = false) => {
      if (loading) return;

      setLoading(true);
      try {
        const params = {
          ...additionalParams,
          SearchTerm: search || undefined,
          PageNumber: page,
          PageSize: pageSize,
        } as P;

        const response = await fetchData(params);
        if (!response.ok) {
          return [];
        }
        setItems((prev) =>
          reset ? response.body.items : [...prev, ...response.body.items],
        );
        setHasMore(response.body.hasNextPage);
        setCurrentPage(page);
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setLoading(false);
      }
    },
    [fetchData, additionalParams, pageSize, loading],
  );

  const handleSearch = useCallback(
    (search: string) => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }

      searchTimeoutRef.current = setTimeout(() => {
        setItems([]);
        setCurrentPage(1);
        setHasMore(true);
        loadData(1, search, true);
      }, searchDebounce);
    },
    [loadData, searchDebounce],
  );

  const loadMore = useCallback(() => {
    if (hasMore && !loading) {
      loadData(currentPage + 1, searchQuery, false);
    }
  }, [hasMore, loading, currentPage, searchQuery, loadData]);

  useEffect(() => {
    if (!isOpen) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1 },
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [isOpen, loadMore]);

  useEffect(() => {
    if (isOpen && items.length === 0) {
      loadData(1, "", true);
    }
  }, [items, loadData, isOpen]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      setItems([]);
      setCurrentPage(1);
      setHasMore(true);
    }
  }, [isOpen]);

  useEffect(() => {
    if (value && items.length > 0) {
      const item = items.find((item) => getOptionValue(item) === value);
      if (item) {
        setSelectedItem(item);
      }
    }
  }, [value, items, getOptionValue]);

  const onSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const search = e.target.value;
    setSearchQuery(search);
    handleSearch(search);
  };

  return (
    <Select
      value={value as any}
      disabled={disabled}
      onValueChange={onChange}
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <div className={cn(triggerClassName)}>
        <SelectTrigger
          className={cn(
            "file:text-foreground text-sm placeholder:text-neutral-400 placeholder:text-sm border border-border bg-input rounded-sm shadow-none selection:bg-primary selection:text-primary-foreground border-b dark:bg-input/30 w-full min-w-0 px-3.5 py-3 outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
            "focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent transition-all",
            "focus-visible:border-b-2",
            "data-[error=true]:text-destructive data-[error=true]:bg-destructive-light data-[error=true]:border-destructive data-[error=true]:focus:ring-destructive data-[error=true]:focus:border-transparent",
            "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
          )}
        >
          <SelectValue placeholder={placeholder}>
            {selectedItem ? getOptionLabel(selectedItem) : placeholder}
          </SelectValue>
        </SelectTrigger>
      </div>

      <SelectContent className="w-full mt-2">
        <div className="px-2 py-2 border-b sticky top-0 bg-white dark:bg-gray-950 z-10">
          <input
            ref={inputRef}
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={onSearchChange}
            className="w-full px-3 py-2 text-sm border rounded-md outline-none focus:ring-1 focus:ring-primary"
            onClick={(e) => e.stopPropagation()}
          />
        </div>

        <div ref={scrollRef} className="max-h-75 overflow-y-auto">
          {items.length > 0 ? (
            <>
              {items.map((item) => {
                const optionValue = getOptionValue(item);
                return (
                  <SelectItem key={optionValue} value={optionValue as any}>
                    {getOptionLabel(item)}
                  </SelectItem>
                );
              })}

              {hasMore && (
                <div
                  ref={loadMoreRef}
                  className="px-3 py-2 text-sm text-center text-muted-foreground"
                >
                  {loading ? "Loading more..." : "Scroll for more"}
                </div>
              )}
            </>
          ) : loading ? (
            <div className="px-3 py-6 text-sm text-center text-muted-foreground">
              Loading...
            </div>
          ) : (
            <div className="px-3 py-6 text-sm text-center text-muted-foreground">
              No results found
            </div>
          )}
        </div>
      </SelectContent>
    </Select>
  );
}

export default InfiniteSearchSelect;
