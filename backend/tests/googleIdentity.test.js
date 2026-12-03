import assert from 'node:assert/strict';
import test from 'node:test';
import { isConfiguredAdminEmail, resolveGoogleIdentity } from '../utils/googleIdentity.js';
import User from '../models/User.js';

const verifiedPayload = {
  sub: 'google-subject-123',
  email: 'owner@example.com',
  email_verified: true,
  name: 'Team Owner',
  picture: 'https://example.com/avatar.png',
};

test('only the configured verified email is mapped to the lead administrator', () => {
  const identity = resolveGoogleIdentity(verifiedPayload, ' OWNER@example.com ');

  assert.equal(identity.email, 'owner@example.com');
  assert.equal(identity.isAdmin, true);
  assert.equal(identity.name, 'Team Owner');
});

test('Google profile role claims cannot grant administrator access', () => {
  const identity = resolveGoogleIdentity(
    { ...verifiedPayload, email: 'member@example.com', role: 'admin' },
    'owner@example.com'
  );

  assert.equal(identity.isAdmin, false);
});

test('only the configured email is eligible for lead access', () => {
  assert.equal(isConfiguredAdminEmail('OWNER@example.com', ' owner@example.com '), true);
  assert.equal(isConfiguredAdminEmail('member@example.com', 'owner@example.com'), false);
  assert.equal(isConfiguredAdminEmail('owner@example.com', ''), false);
});

test('unverified or incomplete Google identities are rejected', () => {
  assert.throws(
    () => resolveGoogleIdentity({ ...verifiedPayload, email_verified: false }, 'owner@example.com'),
    { status: 401 }
  );
  assert.throws(
    () => resolveGoogleIdentity({ ...verifiedPayload, sub: '' }, 'owner@example.com'),
    { status: 401 }
  );
});

test('Google-only accounts do not require a local password', async () => {
  const user = new User({
    name: 'New Teammate',
    email: 'member@example.com',
    googleId: 'google-subject-456',
  });

  await assert.doesNotReject(user.validate());
  assert.equal(await user.matchPassword('anything'), false);
});
