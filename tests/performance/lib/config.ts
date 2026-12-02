// Shared configuration for the QuickPizza k6 scripts.
// Request shape follows the upstream examples (https://github.com/grafana/quickpizza/tree/main/k6):
// POST /api/pizza with a JSON Restrictions body and `Authorization: Token <16 chars>`.

/** Base URL of the local QuickPizza instance. */
export const BASE_URL: string = (__ENV.BASE_URL || 'http://localhost:3333').replace(/\/+$/, '');

// Safety guard: these scripts generate load and must never run against a shared or
// production environment. Throwing in the init context aborts the run before any request.
const host = BASE_URL.replace(/^https?:\/\//, '').split(/[/:]/)[0];
if (!['localhost', '127.0.0.1', '[::1]', '::1'].includes(host)) {
  throw new Error(`Refusing to run against non-local BASE_URL "${BASE_URL}". Use a local instance.`);
}

/** Any 16-character token is accepted as the guest user; override with QUICKPIZZA_TOKEN. */
function randomToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 16; i++) token += chars[Math.floor(Math.random() * chars.length)];
  return token;
}

export const TOKEN: string = __ENV.QUICKPIZZA_TOKEN || randomToken();

/** Endpoint tag so metrics can be filtered per endpoint (e.g. http_req_duration{name:...}). */
export const PIZZA_ENDPOINT = 'POST /api/pizza';

export const HEADERS = {
  'Content-Type': 'application/json',
  Authorization: `Token ${TOKEN}`,
};

/** Contract `Restrictions` (all optional; `{}` means server defaults). */
export interface Restrictions {
  maxCaloriesPerSlice?: number;
  mustBeVegetarian?: boolean;
  excludedIngredients?: string[];
  excludedTools?: string[];
  maxNumberOfToppings?: number;
  minNumberOfToppings?: number;
  customName?: string;
}

/**
 * Builds the JSON body for POST /api/pizza. Always sends at least `{}`: the server
 * rejects a request without a body with 400 (contract discrepancy D1).
 */
export function pizzaPayload(restrictions: Restrictions = {}): string {
  return JSON.stringify(restrictions);
}

/** Parses a JSON body without throwing (returns null for empty or non-JSON bodies). */
export function safeJson(body: string | ArrayBuffer | null): any {
  if (typeof body !== 'string' || body === '') return null;
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}
