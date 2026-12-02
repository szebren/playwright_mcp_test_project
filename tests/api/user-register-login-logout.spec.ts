// spec: specs/api/user-register-login-logout.md

import { randomBytes } from 'node:crypto';
import { RatingsClient } from '../../api/RatingsClient';
import { UsersClient } from '../../api/UsersClient';
import { parseJson } from '../../api/http';
import { ErrorSchema, LoginTokenSchema, RatingListSchema, UserSchema } from '../../api/schemas';
import { test, expect } from '../../fixtures';

test.describe('New user registers, logs in, and logs out', () => {
  // The user is the subject under test, so it is created here instead of via a fixture.
  // There is no delete-user endpoint (D10); the unique name avoids collisions and no
  // ratings are created, so nothing else needs cleanup.
  test('New user registers, logs in, and logs out', async ({ request, usersClient }, testInfo) => {
    const suffix = `${testInfo.workerIndex}-${Date.now()}-${randomBytes(3).toString('hex')}`;
    const user = { username: `user-${suffix}`, password: randomBytes(12).toString('hex') };

    // 1. Register.
    const registered = await usersClient.register(user);
    // AC1: 201 with id and username; the password is not returned.
    expect(registered.status()).toBe(201);
    const registeredBody = await parseJson(registered, UserSchema);
    expect(registeredBody.username).toBe(user.username);
    expect(registeredBody).not.toHaveProperty('password');

    // 2. Duplicate registration.
    const duplicate = await usersClient.register(user);
    // AC2: 400 "username already taken".
    expect(duplicate.status()).toBe(400);
    expect((await parseJson(duplicate, ErrorSchema)).error).toBe('username already taken');

    // 3. Missing password.
    const noPassword = await usersClient.register({ username: `nopw-${suffix}` });
    // AC3: 400 with an error message.
    expect(noPassword.status()).toBe(400);
    await parseJson(noPassword, ErrorSchema);

    // 4. Username longer than 32 characters.
    const tooLong = await usersClient.register({ username: 'u'.repeat(33), password: 'x' });
    // AC4: 400 with an error message (maxLength 32).
    expect(tooLong.status()).toBe(400);
    await parseJson(tooLong, ErrorSchema);

    // 5. Wrong password.
    const wrongPassword = await usersClient.login({ username: user.username, password: 'wrong' });
    // AC5: 401 and no token.
    expect(wrongPassword.status()).toBe(401);
    expect(await parseJson(wrongPassword, ErrorSchema)).not.toHaveProperty('token');

    // 6. Correct login.
    const login = await usersClient.login(user);
    // AC6: 200 with a 16-character token.
    expect(login.status()).toBe(200);
    const { token } = await parseJson(login, LoginTokenSchema);

    // 7. The token works on an authenticated endpoint.
    const ratings = await new RatingsClient(request, token).list();
    // AC7: 200 with an empty ratings list.
    expect(ratings.status()).toBe(200);
    expect(await parseJson(ratings, RatingListSchema)).toEqual({ ratings: [] });

    // 8. Logout with the token.
    // AC8: 200.
    expect((await new UsersClient(request, token).logout()).status()).toBe(200);

    // 9. Logout without a token.
    // AC9: 401.
    expect((await usersClient.logout()).status()).toBe(401);
  });
});
