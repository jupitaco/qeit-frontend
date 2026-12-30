import { getLibraryVersionByIdApi } from "@/services/api/admin.api";
import type { LanguageType, RouteContextParams } from "@/types/global";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest, context: RouteContextParams) {
  const { id } = await context.params;
  const lang = (request.nextUrl.searchParams.get("lang") ||
    "en") as LanguageType;

  const response = await getLibraryVersionByIdApi(id, lang as LanguageType);

  if (!response.ok) {
    return Response.json(
      { error: response.body.message },
      { status: response.status },
    );
  }

  return Response.json({ data: response.body, status: response.status });
}
