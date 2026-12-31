import { z } from "zod";

export const idSchema = z.string().min(1, "Please enter ID");

export const emailSchema = z
  .string()
  .min(1, "Please enter email")
  .pipe(z.email("Invalid email address"));

export const signinSchema = z.object({
  email: emailSchema,
  password: z.string().nonempty("Please enter password"),
});

const commaSeparatedArray = z
  .union([z.string(), z.array(z.string())])
  .transform((val) => {
    if (Array.isArray(val)) return val;
    return val
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean); // Removes empty strings from trailing commas like "A, B,"
  });

export const reportCatalogueFormSchema = z.object({
  name: z.string().nonempty("Please enter report name"),
  description: z.string().nonempty("Please enter report description"),
  frameworks: z.array(z.string().nonempty("Please enter frameworks")),
  dimensionCodes: z.array(z.string().nonempty("Please enter dimension codes")),
  active: z.boolean().optional(),
});

export type SignInInput = z.infer<typeof signinSchema>;
export type ReportCatalogueFormInput = z.infer<
  typeof reportCatalogueFormSchema
>;
