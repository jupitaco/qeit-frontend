import { StatusAndMessage } from "./api";
export type AuditType = {
  id: number;
  at: string;
  actor: {
    userId: string;
    name: string;
    apiClientId: string;
  };
  action: string;
  entityType: string;
  entityId: string;
  assessmentId: string;
  outcome: string;
  reason: string;
  before: string;
  after: string;
  requestId: string;
};

export type AuditResponse = StatusAndMessage & {
  items: AuditType[];
};
