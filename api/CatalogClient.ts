import type { APIRequestContext, APIResponse } from '@playwright/test';
import { authHeaders } from './http';
import type { IngredientType } from './types';

/** Catalog endpoints: ingredients by type, doughs and tools. */
export class CatalogClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  /** Accepts any string so tests can send an invalid type. */
  ingredients(type: IngredientType | (string & {})): Promise<APIResponse> {
    return this.request.get(`/api/ingredients/${type}`, { headers: authHeaders(this.token) });
  }

  doughs(): Promise<APIResponse> {
    return this.request.get('/api/doughs', { headers: authHeaders(this.token) });
  }

  tools(): Promise<APIResponse> {
    return this.request.get('/api/tools', { headers: authHeaders(this.token) });
  }
}
