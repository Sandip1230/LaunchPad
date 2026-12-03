import assert from 'node:assert/strict';
import test from 'node:test';
import { adminOnly } from '../middleware/auth.js';

const runAdminCheck = (user) => {
  const response = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
  };
  let nextError;

  adminOnly({ user }, response, (error) => {
    nextError = error;
  });

  return { response, nextError };
};

test('only the configured lead account passes admin authorization', () => {
  const previousAdminEmail = process.env.ADMIN_EMAIL;
  process.env.ADMIN_EMAIL = 'owner@example.com';

  try {
    assert.equal(
      runAdminCheck({ role: 'admin', email: 'OWNER@example.com' }).nextError,
      undefined
    );

    const { response, nextError } = runAdminCheck({
      role: 'admin',
      email: 'another-admin@example.com',
    });
    assert.equal(response.statusCode, 403);
    assert.equal(nextError.message, 'Admin access required');

    process.env.ADMIN_EMAIL = '';
    assert.equal(runAdminCheck({ role: 'admin', email: 'owner@example.com' }).response.statusCode, 403);
  } finally {
    if (previousAdminEmail === undefined) delete process.env.ADMIN_EMAIL;
    else process.env.ADMIN_EMAIL = previousAdminEmail;
  }
});
