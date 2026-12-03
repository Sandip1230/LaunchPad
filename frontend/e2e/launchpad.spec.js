import { expect, test } from '@playwright/test';

test('consent, first-touch attribution, FAQs, theme, and mobile layout work together', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?utm_source=first-invite');

  const consent = page.getByRole('region', { name: 'Your privacy, your call.' });
  await expect(consent).toBeVisible();
  await consent.getByRole('button', { name: 'Allow attribution' }).click();
  await expect(consent).toHaveCount(0);

  await page.goto('/?utm_source=later-invite');
  await expect.poll(async () => page.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem('launchpad_utm') || '{}');
    return stored.utm_source;
  })).toBe('first-invite');

  await page.getByText('Can I work on more than one project?').click();
  await expect(
    page.getByText('Yes. The same account can be added to multiple project spaces. Choose the active project from the workspace menu.')
  ).toBeVisible();

  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
  expect(documentWidth).toBeLessThanOrEqual(viewportWidth);
});

test('member registration shows the unassigned-project state', async ({ page }) => {
  await page.route('**/api/auth/register', async (route) => {
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        token: 'e2e-session-token',
        user: {
          _id: 'member-e2e',
          name: 'Taylor Teammate',
          email: 'taylor@example.test',
          role: 'member',
          post: 'Unassigned',
        },
      }),
    });
  });
  await page.route('**/api/projects', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, projects: [] }),
    });
  });

  await page.goto('/auth');
  await page.getByRole('button', { name: 'Essential only' }).click();
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Full name').fill('Taylor Teammate');
  await page.getByLabel('Email address').fill('taylor@example.test');
  await page.getByRole('textbox', { name: 'Password' }).fill('launchpad-e2e-password');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByRole('heading', { name: 'No project assigned yet' })).toBeVisible();
  await expect(page.getByText(/Ask the workspace owner or project lead/)).toBeVisible();
});

test('workspace owner assigns a member primary and additional project roles', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  const member = {
    _id: 'member-e2e',
    name: 'Taylor Teammate',
    email: 'taylor@example.test',
    role: 'member',
    post: 'Unassigned',
    additionalDesignations: [],
    isProjectMember: false,
    isActive: false,
    photo: '',
  };

  await page.route('**/api/auth/admin/login', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        token: 'e2e-admin-token',
        user: { _id: 'owner-e2e', name: 'Workspace Owner', email: 'owner@example.test', role: 'admin' },
      }),
    });
  });
  await page.route('**/api/projects', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        projects: [{
          _id: 'project-e2e',
          name: 'Demo Project',
          lead: { _id: 'owner-e2e', name: 'Workspace Owner', email: 'owner@example.test' },
          memberCount: 1,
          isLead: true,
          isOwner: true,
        }],
      }),
    });
  });
  await page.route('**/api/users', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, users: [member] }),
    });
  });
  await page.route('**/api/users/posts', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        posts: ['Unassigned', 'Lead', 'Co-Lead', 'UI/UX Designer', 'QA Engineer'],
      }),
    });
  });
  await page.route('**/api/workspace/team', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        project: 'Demo Project',
        members: [{
          _id: 'owner-e2e',
          name: 'Workspace Owner',
          post: 'Lead',
          additionalDesignations: [],
        }],
      }),
    });
  });
  await page.route('**/api/users/member-e2e/post', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        user: { ...member, post: 'UI/UX Designer', isProjectMember: true, isActive: true },
      }),
    });
  });
  await page.route('**/api/users/member-e2e/designations', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        user: {
          ...member,
          post: 'UI/UX Designer',
          additionalDesignations: ['QA Engineer'],
          isProjectMember: true,
          isActive: true,
        },
      }),
    });
  });

  await page.goto('/auth');
  await page.getByRole('button', { name: 'Essential only' }).click();
  await page.getByRole('button', { name: 'Admin' }).click();
  await page.getByLabel('Email address').fill('owner@example.test');
  await page.getByRole('textbox', { name: 'Password' }).fill('launchpad-e2e-password');
  await page.getByRole('button', { name: 'Sign in as Admin' }).click();

  const primaryRole = page.getByRole('combobox', { name: 'Designation for Taylor Teammate' });
  await expect(primaryRole).toBeVisible();
  await primaryRole.selectOption('UI/UX Designer');
  await expect(page.getByText("Taylor Teammate's designation was updated.")).toBeVisible();

  const additionalRoleEditor = page.locator('details:visible').first();
  await additionalRoleEditor.locator('summary').click();
  const additionalRoles = additionalRoleEditor.getByRole('group', {
    name: 'Additional designations for Taylor Teammate',
  });
  await expect(additionalRoles).toBeVisible();
  await expect.poll(() =>
    additionalRoles.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)
  ).toBe(true);
  await additionalRoles.getByLabel('QA Engineer').check();
  await additionalRoleEditor.getByRole('button', { name: 'Save additional roles' }).click();
  await expect(page.getByText("Taylor Teammate's additional designations were updated.")).toBeVisible();
});
