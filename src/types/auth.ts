import { StatusAndMessage } from "./api";

export type InstitutionType = {
  id: string;
  name: string;
  type: "operator" | (string & {}); // Allows "operator" with autocomplete while accepting other backend values
};

export type AuthUserType = {
  id: string;
  email: string;
  name: string;
  institution: InstitutionType | null;
  systemRoles: string[];
  canLead: boolean;
  preferredLanguage: "en" | "fr" | "pt" | (string & {});
  mustChangePassword: boolean;
};

export type MembershipType = {
  assessmentId: string;
  assessmentTitle: string;
  assessmentStatus: "draft" | (string & {});
  role: "assessment_lead" | (string & {});
  dimensionCodes: string[];
  permissions: string[];
};

export type QietSessionMeta = {
  idleExpiresAt: string;
  absoluteExpiresAt: string;
};

export type LoginResponseType = {
  user: AuthUserType;
  systemPermissions: string[];
  memberships: MembershipType[];
  language: "en" | "fr" | "pt" | (string & {});
  session: QietSessionMeta;
};

export type LoginResponse = StatusAndMessage & LoginResponseType;

export type UserDataAndAccessToken = {
  user: LoginResponseType;
  qeitSid: string;
};

export type SessionType = {
  userData: UserDataAndAccessToken;
  expires: Date;
  iat: number;
  exp: number;
};

export type GetCurrentUserResponse = StatusAndMessage & {
  user: AuthUserType;
};

// leader assesement perm
// [
//     "actions.manage",
//     "assessment.close",
//     "assessment.configure",
//     "assessment.create",
//     "assessment.read",
//     "audit.read",
//     "conclusions.write",
//     "evidence.upload",
//     "export.run",
//     "import.run",
//     "invitations.send",
//     "library.read",
//     "members.manage",
//     "permission.record",
//     "response.write",
//     "results.read_full",
//     "results.read_summary",
//     "workbook.generate"
// ]

// lead sys perm
// [
//     "assessment.create",
//     "library.read"
// ]

// lead role
// "assessment_lead"

// it_admin role
// sys perm for it_admin role
// [
//     "api_clients.manage",
//     "audit.read",
//     "library.read",
//     "settings.manage",
//     "users.manage"
// ]

// sys perm for library
// library_admin
// ["library.manage", "library.read"];
