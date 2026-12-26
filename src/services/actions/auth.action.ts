"use server";

import { actionClient, returnAppError } from "@/lib/safe-action";
import { signinSchema } from "@/schemas/auth.schema";
import {
  clearAuthCookies,
  getBackendQeitSid,
  setCookie,
} from "@/services/session";
import { logoutApi, signinApi } from "../api/auth.api";

export const signinAction = actionClient
  .inputSchema(signinSchema)
  .action(async ({ parsedInput }) => {
    const rsp = await signinApi(parsedInput);

    // console.log("login-rsp>>", rsp);

    if (!rsp.ok) {
      returnAppError({
        statusCode: rsp.body.code,
        message: rsp.body.message,
      });
    }

    const qeitSid = getBackendQeitSid(rsp);

    await setCookie({ user: rsp.body, qeitSid });
    return {
      message: rsp.body.message ?? "Signed in successfully",
    };
  });

export const logoutAction = actionClient.action(async () => {
  const rsp = await logoutApi();

  await clearAuthCookies();

  if (!rsp.ok) {
    returnAppError({
      statusCode: rsp.body.code,
      message: rsp.body.message,
    });
  }

  return {
    message: rsp.body.message ?? "Signed out successfully",
  };
});
