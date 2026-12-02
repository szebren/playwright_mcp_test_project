// spec: specs/api/system-health.md

import { parseJson } from '../../api/http';
import { ConfigSchema } from '../../api/schemas';
import { test, expect } from '../../fixtures';

test.describe('Operator checks that QuickPizza is live, ready and exposes its config', () => {
  // SystemClient never sends an Authorization header, so every 200 below also proves AC4.
  test('Operator checks that QuickPizza is live, ready and exposes its config', async ({
    systemClient,
  }) => {
    // AC1, AC4: Liveness probe answers 200 without authentication.
    expect((await systemClient.healthz()).status()).toBe(200);

    // AC2, AC4: Readiness probe answers 200 without authentication.
    expect((await systemClient.ready()).status()).toBe(200);

    // AC3, AC4: Config answers 200 with a JSON object of string values (may be empty, D15).
    const config = await systemClient.config();
    expect(config.status()).toBe(200);
    await parseJson(config, ConfigSchema);
  });
});
