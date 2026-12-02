import type { APIResponse } from '@playwright/test';
import type { z } from 'zod';

/**
 * `Authorization: Token <token>` header (contract security scheme `authToken`).
 * `undefined` sends no header; an empty string sends `Token ` (used by negative tests).
 */
export function authHeaders(token: string | undefined): Record<string, string> {
  return token === undefined ? {} : { Authorization: `Token ${token}` };
}

/** Parses the response body as JSON and validates it at runtime; throws a ZodError on mismatch. */
export async function parseJson<S extends z.ZodType>(
  response: APIResponse,
  schema: S,
): Promise<z.infer<S>> {
  return schema.parse(await response.json());
}
