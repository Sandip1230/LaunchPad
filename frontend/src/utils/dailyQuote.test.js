import assert from 'node:assert/strict';
import test from 'node:test';
import { getDailyQuote } from './dailyQuote.js';

test('a user sees the same role-specific quote throughout one local day', () => {
  const user = { _id: 'member-1', role: 'member', post: 'Senior UI Developer' };
  const firstTime = new Date(2026, 11, 3, 8);
  const laterTime = new Date(2026, 11, 3, 20);

  assert.deepEqual(getDailyQuote(user, firstTime), getDailyQuote(user, laterTime));
  assert.equal(getDailyQuote(user, firstTime).roleLabel, 'Senior UI Developer');
});

test('a user receives a different quote on the next day', () => {
  const user = { _id: 'member-2', role: 'member', post: 'Backend Developer' };

  assert.notEqual(
    getDailyQuote(user, new Date(2026, 11, 3)).text,
    getDailyQuote(user, new Date(2026, 11, 4)).text
  );
});

test('administrators receive lead-specific quotes', () => {
  const quote = getDailyQuote(
    { _id: 'admin-1', role: 'admin', post: 'Lead' },
    new Date(2026, 11, 3)
  );

  assert.equal(quote.roleLabel, 'team lead');
  assert.match(quote.text, /team|lead|priority|direction|sprint|decision|focus/i);
});
