import { StatusAndMessage } from "./api";
import { AuditFields } from "./reports";

export type PagedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export type Institution = {
  id: string;
  code: string;
  name: string;
  status: string;
  country?: string;
  contactEmail?: string;
  createdAt?: string;
};

export type InstitutionUpsert = {
  code: string;
  name: string;
  status: string;
  country?: string;
  contactEmail?: string;
};

export type Merchant = {
  id: string;
  institutionId: string;
  institutionName?: string;
  code: string;
  name: string;
  status: string;
  category?: string;
  settlementAccount?: string;
  createdAt?: string;
};
export type MerchantUpsert = {
  institutionId: string;
  code: string;
  name: string;
  status: string;
  category?: string;
  settlementAccount?: string;
};

export type AdminUser = {
  id: string;
  email: string;
  displayName: string;
  institutionId?: string;
  institutionName?: string;
  roles: string[];
  status: string;
  lastLoginAt?: string;
};
export type AdminUserUpsert = {
  email: string;
  displayName: string;
  institutionId?: string;
  roles: string[];
  status: string;
};

export type Role = {
  id: string;
  name: string;
  description?: string;
  permissions: string[];
  userCount?: number;
};
export type RoleUpsert = {
  name: string;
  description?: string;
  permissions: string[];
};

export type RoleType = {
  id: string;
  name: string;
  description: string;
};

export type GetRolesResponse = StatusAndMessage & RoleType[];

export type UserType = {
  id: string;
  email: string;
  displayName: string;
  phoneNumber: string | null;
  institutionId: string | null;
  /** Only present on the list endpoint (`/api/v1/identity/users`). */
  institutionName?: string | null;
  status: string;
  roles: string[];
  createdAt: string;
  department: string | null;
  twoFactorEnabled: boolean;
  lastActiveAt: string | null;
  jobTitle: string | null;
  /** Fields below are only present on the detail endpoint (`/api/v1/identity/users/{id}`). */
  emailConfirmed?: boolean;
  isActive?: boolean;
  invitationSentAt?: string | null;
  location?: string | null;
  accessEndsAt?: string | null;
  invitedByUserId?: string | null;
  invitedByName?: string | null;
  lastSignInMethod?: string | null;
  activeSessions?: number;
  invitationApprovalStatus?: string | null;
  approvedByUserId?: string | null;
  approvalReason?: string | null;
  pendingEmail?: string | null;
};

export type UserQueryType = {
  q?: string;
  status?: string;
  role?: string;
  department?: string;
  page?: number;
  pageSize?: number;
};

export type GetUsersResponse = StatusAndMessage & {
  items: UserType[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
};

export type GetUserByIdResponse = StatusAndMessage & UserType;

export type DepartmentType = {
  name: string;
};

export type GetDepartmentsResponse = StatusAndMessage & DepartmentType[];

export type PermissionsType = {
  userId: string;
  roles: string[];
  permissions: string[];
};

export type GetUserPermissionsResponse = StatusAndMessage & PermissionsType;

export type ActivityItemType = {
  id: string;
  actorUserId: string | null;
  eventType: string;
  outcome: string;
  occurredAt: string;
  ipAddress: string | null;
  /** JSON-encoded string, not an object — render as text, never as HTML. */
  detailsJson: string;
};

export type GetUserActivityResponse = StatusAndMessage & {
  items: ActivityItemType[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export type SessionType = {
  id: string;
  clientId: string;
  authenticationMethod: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

export type GetUserSessionsResponse = StatusAndMessage & SessionType[];

export type UserSummaryType = {
  totalUsers: number;
  activeUsers: number;
  activeWithinThirtyDays: number;
  pendingInvitations: number;
  lockedUsers: number;
  disabledUsers: number;
  twoFactorEnabledUsers: number;
  administratorUsers: number;
  pendingApprovalInvitations: number;
  usersWithAccess: number;
};

export type GetUserSummaryResponse = StatusAndMessage & UserSummaryType;

export type PricingRule = {
  id: string;
  name: string;
  institutionId?: string;
  transactionType: string;
  feeType: string;
  value: number;
  currency: string;
  status: string;
  priority: number;
};
export type PricingRuleUpsert = Omit<PricingRule, "id">;

export type AuditRecord = {
  id: string;
  occurredAt: string;
  actor: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  institutionId?: string;
  result?: string;
  correlationId?: string;
};

export type LocationStateType = {
  id: number;
  name: string;
  lgas: LocationLGAsType[];
};

export type LocationLGAsType = {
  id: number;
  name: string;
  stateId: number;
  state: LocationStateType | null;
};

export type LocationStateResponse = StatusAndMessage & {
  data: {
    states: LocationStateType[];
  };
};

export type LocationLGAsResponse = StatusAndMessage & {
  data: {
    lgas: LocationLGAsType[];
  };
};

export type SettlementBankType = {
  bankName: string;
  accountNumber: string;
  balance: number;
  serviceStates: LocationStateType[];
  serviceLgas: LocationLGAsType[];
  id: number;
  createdBy: string;
  createdAt: string;
  modifiedBy: string;
  modifiedAt: string;
};

export type SettlementBankResponse = {
  data: { settlementBanks: SettlementBankType[] };
};

export type MerchantCategoryType = AuditFields & {
  id: number;
  name: string;
  code: string;
  isEnabled: boolean;
};

export type MerchantCategoriesResponse = StatusAndMessage & {
  data: {
    merchantTypes: MerchantCategoryType[];
  };
};
