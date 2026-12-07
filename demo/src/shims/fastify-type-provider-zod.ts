/** Only the runtime piece the error handler uses; the rest of the package is types. */
export const hasZodFastifySchemaValidationErrors = (error: unknown): error is Error & { validation: { instancePath: string; message: string }[] } =>
  Boolean(error && typeof error === "object" && (error as { code?: string }).code === "FST_ERR_VALIDATION" && Array.isArray((error as { validation?: unknown }).validation));
export const validatorCompiler = () => () => ({});
export const serializerCompiler = () => () => "";
export const jsonSchemaTransform = (x: unknown) => x;
