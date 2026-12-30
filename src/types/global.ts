export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
    public requestId?: string,
  ) {
    super(message);
  }
}

export type QueryValueType =
  | string
  | number
  | boolean
  | null
  | undefined
  | Array<string | number | boolean>;

export type ApiQueryParams = {
  page?: string;
  size?: string;
  status?: string;
  search?: string;
  tab?: string;
};

export type PaginationType = {
  page: number;
  pageNumber: number;
  pageSize: number;
  size: number;
  total: number;
  totalCount: number;
  totalElements: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type PagesSearchParams = {
  page?: string;
  limit?: string;
  status?: string;
  tab?: string;
  merchantId?: string;
  customerId?: string;
  channelId?: string;
  search?: string;
  role?: string;
  duration?: string;
  department?: string;
  type?: string;
  from?: string;
  to?: string;
  assignedToUserId?: string;
  retailerId?: string;
};

export type SearchParams = {
  searchParams: Promise<PagesSearchParams>;
};

export type LanguageType = "en" | "fr" | "pt";

export type RouteContextParams = {
  params: Promise<{
    id: string;
    code: string;
  }>;
};
