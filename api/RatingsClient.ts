import type { APIRequestContext, APIResponse } from '@playwright/test';
import { authHeaders } from './http';
import type { RatingInput } from './types';

/** `/api/ratings` CRUD for the user identified by this client's token. */
export class RatingsClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  /** Accepts partial bodies for validation tests. */
  create(body: Partial<RatingInput>): Promise<APIResponse> {
    return this.request.post('/api/ratings', { headers: this.headers(), data: body });
  }

  list(): Promise<APIResponse> {
    return this.request.get('/api/ratings', { headers: this.headers() });
  }

  get(id: number): Promise<APIResponse> {
    return this.request.get(`/api/ratings/${id}`, { headers: this.headers() });
  }

  update(id: number, body: RatingInput): Promise<APIResponse> {
    return this.request.put(`/api/ratings/${id}`, { headers: this.headers(), data: body });
  }

  patch(id: number, body: Partial<RatingInput>): Promise<APIResponse> {
    return this.request.patch(`/api/ratings/${id}`, { headers: this.headers(), data: body });
  }

  remove(id: number): Promise<APIResponse> {
    return this.request.delete(`/api/ratings/${id}`, { headers: this.headers() });
  }

  /** Deletes every rating of the current user. */
  removeAll(): Promise<APIResponse> {
    return this.request.delete('/api/ratings', { headers: this.headers() });
  }

  private headers(): Record<string, string> {
    return authHeaders(this.token);
  }
}
