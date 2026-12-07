// The server modules read a few environment variables when they load.
(globalThis as { process?: unknown }).process ??= { env: {} };
