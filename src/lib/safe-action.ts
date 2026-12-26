import { getSession } from "@/services/session";
import { createSafeActionClient, returnServerError } from "next-safe-action";

type AppServerError = { statusCode: number; message: string };

export const returnAppError: (e: AppServerError) => never = returnServerError;

/**
 * Thrown for errors with a known status (e.g. auth middleware), so
 * `handleServerError` can forward the real code instead of defaulting to 500.
 */
export class AppActionError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "AppActionError";
  }
}

// Base client: error handling, logging, metadata
export const actionClient = createSafeActionClient({
  handleServerError: (e): AppServerError => ({
    statusCode: e instanceof AppActionError ? e.statusCode : 500,
    message: e.message,
  }),
});

// Authenticated client: requires valid session
export const authClient = actionClient.use(async ({ next }) => {
  const session = await getSession();

  if (!session) throw new AppActionError("Unauthorized", 401);

  return next({ ctx: { user: session.userData } });
});
