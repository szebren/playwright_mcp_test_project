import type { APIRequestContext, APIResponse } from '@playwright/test';

/** Unauthenticated system endpoints. */
export class SystemClient {
  constructor(private readonly request: APIRequestContext) {}

  healthz(): Promise<APIResponse> {
    return this.request.get('/healthz');
  }

  ready(): Promise<APIResponse> {
    return this.request.get('/ready');
  }

  config(): Promise<APIResponse> {
    return this.request.get('/api/config');
  }
}
