import { SignInInput } from "@/schemas/auth.schema";
import { StatusAndMessage } from "@/types/api";
import { LoginResponse } from "@/types/auth";
import { Api } from ".";

export async function signinApi(body: SignInInput) {
  return Api.post<SignInInput, LoginResponse>("/auth/login", body);
}

export async function getAuthenticatedUserApi() {
  return Api.get<LoginResponse>("/auth/me", {
    auth: true,
  });
}

export async function logoutApi() {
  return Api.post<void, StatusAndMessage>("/auth/logout", undefined, {
    auth: true,
  });
}
