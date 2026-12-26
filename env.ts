export const env = {
  get SECRET_KEY(): string {
    return process.env.SECRET_KEY as string;
  },
  get BASE_URL(): string {
    return process.env.BASE_URL as string;
  },
  get SESSION_COOKIE_NAME(): string {
    return process.env.SESSION_COOKIE_NAME as string;
  },
  get APP_ORIGIN(): string {
    return process.env.APP_ORIGIN as string;
  },
};

export function validateEnv(): void {
  const errors: string[] = [];

  const secretKey = process.env.SECRET_KEY;
  if (!secretKey) {
    errors.push("SECRET_KEY is missing.");
  } else if (secretKey.length < 32) {
    errors.push(
      `SECRET_KEY is too short (got ${secretKey.length} chars, need 32+).`,
    );
  }

  const checkUrl = (name: string, value: string | undefined) => {
    if (!value) {
      errors.push(`${name} is missing.`);
      return;
    }
    try {
      const u = new URL(value);
      if (u.protocol !== "http:" && u.protocol !== "https:") {
        errors.push(
          `${name} must be an http(s) URL (got protocol ${u.protocol}).`,
        );
      }
    } catch {
      errors.push(`${name} is not a valid URL: ${JSON.stringify(value)}.`);
    }
  };

  checkUrl("BASE_URL", process.env.BASE_URL);
  checkUrl("APP_ORIGIN", process.env.APP_ORIGIN);
  checkUrl("SECRET_KEY", process.env.SECRET_KEY);
  checkUrl("SESSION_COOKIE_NAME", process.env.SESSION_COOKIE_NAME);

  if (!process.env.BASE_URL) {
    errors.push("BASE_URL is missing.");
  }
  if (!process.env.APP_ORIGIN) {
    errors.push("APP_ORIGIN is missing.");
  }
  if (!process.env.SECRET_KEY) {
    errors.push("SECRET_KEY is missing.");
  }
  if (!process.env.SESSION_COOKIE_NAME) {
    errors.push("SESSION_COOKIE_NAME is missing.");
  }

  if (errors.length > 0) {
    throw new Error(
      `[env] Missing or invalid environment variables:\n` +
        errors.map((e) => `  - ${e}`).join("\n") +
        `\nCheck the deployment configuration.`,
    );
  }
}
