import type { APIRequestContext, APIResponse } from '@playwright/test';
import { authHeaders } from './http';
import type { Credentials } from './types';

/** User registration and token login/logout. */
export class UsersClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  /** `POST /api/users`; accepts partial bodies for validation tests. */
  register(body: Partial<Credentials>): Promise<APIResponse> {
    return this.request.post('/api/users', { data: body });
  }

  /** `POST /api/users/token/login` (header token, no cookie). */
  login(credentials: Credentials): Promise<APIResponse> {
    return this.request.post('/api/users/token/login', { data: credentials });
  }

  /** `POST /api/users/token/logout` with this client's token. */
  logout(): Promise<APIResponse> {
    return this.request.post('/api/users/token/logout', { headers: authHeaders(this.token) });
  }
}
