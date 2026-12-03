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

test('a project lead can rename their project without workspace-owner controls', async ({ page }) => {
  let projectName = 'Project Lead Project';

  await page.route('**/api/auth/login', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        token: 'e2e-lead-token',
        user: {
          _id: 'lead-e2e',
          name: 'Project Lead',
          email: 'lead@example.test',
          role: 'member',
        },
      }),
    });
  });
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        user: {
          _id: 'lead-e2e',
          name: 'Project Lead',
          email: 'lead@example.test',
          role: 'member',
        },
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
          _id: 'lead-project-e2e',
          name: projectName,
          lead: { _id: 'lead-e2e', name: 'Project Lead', email: 'lead@example.test' },
          memberCount: 2,
          isLead: true,
          isOwner: false,
          canSendTeamMessages: true,
        }],
      }),
    });
  });
  await page.route('**/api/projects/lead-project-e2e', async (route) => {
    projectName = route.request().postDataJSON().name;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        project: { _id: 'lead-project-e2e', name: projectName, description: '' },
      }),
    });
  });

  await page.goto('/auth');
  await page.getByRole('button', { name: 'Essential only' }).click();
  await page.getByLabel('Email address').fill('lead@example.test');
  await page.getByRole('textbox', { name: 'Password' }).fill('launchpad-e2e-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto('/projects');
  await expect(page.getByRole('heading', { name: 'Project settings' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create project' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Change lead' })).toHaveCount(0);
  await page.getByRole('textbox', { name: 'Rename Project Lead Project' }).fill('Team Demo');
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(page.getByText('Project renamed to Team Demo.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Team Demo', exact: true })).toBeVisible();
});

test('workspace owner assigns a member primary and additional project roles', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  let projectName = 'Demo Project';
  let uploadedPhotoUrl = '';
  let sentMessage;
  let sentMessageProjectId;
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
          name: projectName,
          lead: { _id: 'owner-e2e', name: 'Workspace Owner', email: 'owner@example.test' },
          memberCount: 1,
          isLead: true,
          isOwner: true,
          canSendTeamMessages: true,
        }],
      }),
    });
  });
  await page.route('**/api/projects/project-e2e', async (route) => {
    const body = route.request().postDataJSON();
    projectName = body.name;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        project: { _id: 'project-e2e', name: projectName, description: '' },
      }),
    });
  });
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        user: {
          _id: 'owner-e2e',
          name: 'Workspace Owner',
          email: 'owner@example.test',
          role: 'admin',
          photo: uploadedPhotoUrl,
        },
      }),
    });
  });
  await page.route('**/api/workspace/notifications**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, notifications: [], unreadCount: 0 }),
    });
  });
  await page.route('**/api/workspace/messages', async (route) => {
    sentMessage = route.request().postDataJSON();
    sentMessageProjectId = route.request().headers()['x-project-id'];
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, recipientCount: 1 }),
    });
  });
  await page.route('**/api/profile/photo', async (route) => {
    expect(route.request().headers()['content-type']).toBe('image/jpeg');
    expect(route.request().postDataBuffer()?.length).toBeGreaterThan(0);
    uploadedPhotoUrl = '/api/profile/photos/e2e-photo';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, photo: uploadedPhotoUrl }),
    });
  });
  await page.route('**/api/profile/photos/e2e-photo', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" fill="#dcae4b"/><circle cx="24" cy="18" r="9" fill="#162233"/><path d="M7 46c1-11 8-16 17-16s16 5 17 16" fill="#162233"/></svg>',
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
        project: projectName,
        members: [
          {
            _id: 'owner-e2e',
            name: 'Workspace Owner',
            post: 'Lead',
            additionalDesignations: [],
            photo: uploadedPhotoUrl,
          },
          {
            _id: 'cofounder-e2e',
            name: 'Morgan Cofounder',
            post: 'Co-Founder',
            additionalDesignations: ['Junior Backend Developer'],
          },
          { _id: 'senior-e2e', name: 'Senior Engineer', post: 'Senior Backend Developer' },
          { _id: 'developer-e2e', name: 'Developer', post: 'Backend Developer' },
          { _id: 'junior-e2e', name: 'Junior Engineer', post: 'Junior Backend Developer' },
        ],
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

  await page.goto('/projects');
  await page.getByRole('textbox', { name: 'Rename Demo Project' }).fill('Rebranded Hackathon');
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(page.getByText('Project renamed to Rebranded Hackathon.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Rebranded Hackathon', exact: true })).toBeVisible();

  await page.goto('/notifications');
  await page.getByLabel('Subject').fill('Rehearsal time');
  await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Please meet at 4 PM.');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Message sent to 1 active project member.')).toBeVisible();
  expect(sentMessage).toEqual({ title: 'Rehearsal time', message: 'Please meet at 4 PM.' });
  expect(sentMessageProjectId).toBe('project-e2e');

  await page.goto('/dashboard');
  await page.locator('#profile input[type="file"]').setInputFiles({
    name: 'portrait.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0x01]),
  });
  await expect(page.locator('#profile img').first()).toHaveAttribute('src', /e2e-photo/);
  await expect.poll(() =>
    page.locator('#profile img').first().evaluate((image) => image.naturalWidth > 0)
  ).toBe(true);
  await expect(
    page.locator('section[aria-labelledby="project-team-heading"] img').first()
  ).toHaveAttribute('src', /e2e-photo/);
  await expect(page.locator('section[aria-labelledby="project-team-heading"] li')).toHaveText([
    /Workspace Owner/,
    /Morgan Cofounder/,
    /Senior Engineer/,
    /Developer/,
    /Junior Engineer/,
  ]);
  await page.reload();
  await expect(page.locator('#profile img').first()).toHaveAttribute('src', /e2e-photo/);
  await expect.poll(() =>
    page.locator('#profile img').first().evaluate((image) => image.naturalWidth > 0)
  ).toBe(true);
});
