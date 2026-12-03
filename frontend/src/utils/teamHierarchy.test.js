import assert from 'node:assert/strict';
import test from 'node:test';
import { getDesignationRank, sortTeamMembers } from './teamHierarchy.js';

test('team hierarchy places leadership and senior roles ahead of junior roles', () => {
  const members = [
    { name: 'Junior', post: 'Junior Backend Developer' },
    { name: 'Unassigned', post: 'Unassigned' },
    { name: 'Standard', post: 'UI/UX Designer' },
    { name: 'Senior', post: 'Senior UI Developer' },
    { name: 'Lead', post: 'Lead' },
    { name: 'Co-founder', post: 'Co-Founder' },
    { name: 'Co-lead', post: 'Co-Lead' },
  ];

  assert.deepEqual(
    sortTeamMembers(members).map((member) => member.name),
    ['Lead', 'Co-lead', 'Co-founder', 'Senior', 'Standard', 'Junior', 'Unassigned']
  );
  assert.equal(getDesignationRank('Junior ML Expert'), 5);
});
