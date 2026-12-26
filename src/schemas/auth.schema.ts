import { z } from "zod";

export const emailSchema = z
  .string()
  .min(1, "Please enter email")
  .pipe(z.email("Invalid email address"));

export const signinSchema = z.object({
  email: emailSchema,
  password: z.string().nonempty("Please enter password"),
});

export type SignInInput = z.infer<typeof signinSchema>;
