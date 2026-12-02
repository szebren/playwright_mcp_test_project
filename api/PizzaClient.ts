import type { APIRequestContext, APIResponse } from '@playwright/test';
import { authHeaders } from './http';
import type { Restrictions } from './types';

/** `POST /api/pizza` and `GET /api/pizza/{id}`. */
export class PizzaClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  /** Requests a recommendation; `{}` means default restrictions (a body is required, D1). */
  recommend(restrictions: Restrictions = {}): Promise<APIResponse> {
    return this.request.post('/api/pizza', {
      headers: authHeaders(this.token),
      data: restrictions,
    });
  }

  /**
   * Sends an arbitrary raw body (or none) as `application/json`, for invalid-body tests.
   * Passing `undefined` sends no body at all.
   */
  recommendRaw(rawBody: string | undefined): Promise<APIResponse> {
    return this.request.post('/api/pizza', {
      headers: { ...authHeaders(this.token), 'Content-Type': 'application/json' },
      ...(rawBody === undefined ? {} : { data: rawBody }),
    });
  }

  getById(id: number | string): Promise<APIResponse> {
    return this.request.get(`/api/pizza/${id}`, { headers: authHeaders(this.token) });
  }
}
