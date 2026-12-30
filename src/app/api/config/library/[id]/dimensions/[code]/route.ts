import { getLibraryVersionByIdAndCodeApi } from "@/services/api/admin.api";
import type { LanguageType, RouteContextParams } from "@/types/global";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest, context: RouteContextParams) {
  const { id, code } = await context.params;

  const lang = (request.nextUrl.searchParams.get("lang") ||
    "en") as LanguageType;

  const response = await getLibraryVersionByIdAndCodeApi(id, code, lang);

  if (!response.ok) {
    return Response.json(
      { error: response.body.message },
      { status: response.status },
    );
  }

  return Response.json({ data: response.body, status: response.status });
}
