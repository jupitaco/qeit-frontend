import type { DimensionbyCodeType, LibraryVersionType } from "@/types/admin";

export const getLibraryVersionById = async (id: string, lang: string) => {
  const res = await fetch(`/api/config/library/${id}?lang=${lang}`);
  const result = await res.json();

  if ("error" in result) {
    throw new Error(result.error);
  }
  return result.data as LibraryVersionType;
};

export const getLibraryVersionDimensionByCode = async (
  id: string,
  code: string,
  lang: string,
) => {
  const res = await fetch(
    `/api/config/library/${id}/dimensions/${code}?lang=${lang}`,
  );
  const result = await res.json();

  if ("error" in result) {
    throw new Error(result.error);
  }
  return result.data as DimensionbyCodeType;
};
