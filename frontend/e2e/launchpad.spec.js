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

test('sign-in only offers Google authentication', async ({ page }) => {
  await page.goto('/auth');
  await page.getByRole('button', { name: 'Essential only' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in with Google' })).toBeVisible();
  await expect(page.locator('input[type="email"], input[type="password"]')).toHaveCount(0);
  await expect(page.getByText(/New accounts are created when you continue/)).toBeVisible();
});

test('a project lead can rename their project without workspace-owner controls', async ({ page }) => {
  let projectName = 'Project Lead Project';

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

  await page.addInitScript(() => localStorage.setItem('launchpad_token', 'e2e-lead-token'));
  await page.goto('/projects');
  await page.getByRole('button', { name: 'Essential only' }).click();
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

  await page.addInitScript(() => localStorage.setItem('launchpad_token', 'e2e-admin-token'));
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Essential only' }).click();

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
  await expect(page.getByRole('heading', { name: 'Message the project team' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Message team' }).click();
  await expect(page.getByRole('heading', { name: 'Message the project team' })).toBeVisible();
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

test('contact project lead selector, inbox-first notifications, and certifications vault work end to end', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  let sentLeadPayloads = [];
  let defaultAccess = 'view';
  let certifications = [
    {
      _id: 'cert-1',
      title: 'HackFest 2026 Finalist',
      eventName: 'HackFest 2026',
      driveUrl: 'https://drive.google.com/file/d/existing123/view',
      notes: 'Team finalist certificate',
      uploadedBy: { _id: 'member-1', name: 'Riya Member', email: 'riya@example.test', photo: '' },
      comments: [],
      createdAt: '2026-12-01T10:00:00.000Z',
    },
  ];
  let memberPermissions = [
    {
      _id: 'member-1',
      name: 'Riya Member',
      email: 'riya@example.test',
      post: 'Frontend Developer',
      access: '',
      effectiveAccess: 'view',
    },
  ];

  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        user: {
          _id: 'lead-1',
          name: 'Sandip Lead',
          email: 'sandip@example.test',
          role: 'admin',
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
          _id: 'proj-1',
          name: 'LaunchPad',
          lead: { _id: 'lead-1', name: 'Sandip Lead', email: 'sandip@example.test' },
          memberCount: 3,
          isLead: true,
          isOwner: true,
          canSendTeamMessages: true,
          certificateDefaultAccess: defaultAccess,
          certificateAccess: 'edit',
        }],
      }),
    });
  });

  await page.route('**/api/workspace/notifications**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        unreadCount: 1,
        notifications: [
          {
            _id: 'notif-1',
            type: 'lead_message',
            title: 'Question about submission',
            message: 'Can we submit the Drive link tonight?',
            createdBy: { _id: 'member-1', name: 'Riya Member' },
            readAt: null,
            createdAt: '2026-12-04T09:00:00.000Z',
          },
        ],
      }),
    });
  });

  await page.route('**/api/workspace/leads', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        project: 'LaunchPad',
        totalLeadsCount: 3,
        leads: [
          { _id: 'colead-1', name: 'Aarav CoLead', post: 'Co-Lead', isPrimaryLead: false },
          { _id: 'techlead-1', name: 'Maya TechLead', post: 'Technical Lead', isPrimaryLead: false },
        ],
      }),
    });
  });

  await page.route('**/api/workspace/lead-messages', async (route) => {
    const body = route.request().postDataJSON();
    sentLeadPayloads.push(body);
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        recipientCount: body.sendToAll ? 2 : body.recipientIds.length,
        recipients: body.sendToAll
          ? [
              { _id: 'colead-1', name: 'Aarav CoLead', post: 'Co-Lead' },
              { _id: 'techlead-1', name: 'Maya TechLead', post: 'Technical Lead' },
            ]
          : [{ _id: 'colead-1', name: 'Aarav CoLead', post: 'Co-Lead' }],
      }),
    });
  });

  await page.route('**/api/certifications', async (route) => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      const created = {
        _id: 'cert-2',
        ...body,
        uploadedBy: { _id: 'lead-1', name: 'Sandip Lead', email: 'sandip@example.test', photo: '' },
        comments: [],
        createdAt: '2026-12-04T10:00:00.000Z',
      };
      certifications = [created, ...certifications];
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, certification: created }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        certifications,
        access: {
          level: 'edit',
          defaultAccess,
          isLead: true,
          canUpload: true,
          canComment: true,
          canEdit: true,
          canRemoveAny: true,
          canManageAccess: true,
        },
        memberPermissions,
      }),
    });
  });

  await page.route('**/api/certifications/access', async (route) => {
    const body = route.request().postDataJSON();
    if (body.defaultAccess) defaultAccess = body.defaultAccess;
    if (body.memberAccess) {
      memberPermissions = memberPermissions.map((member) =>
        member._id === body.memberAccess.userId
          ? {
              ...member,
              access: body.memberAccess.access,
              effectiveAccess: body.memberAccess.access || defaultAccess,
            }
          : member
      );
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        defaultAccess,
        access: {
          level: 'edit',
          defaultAccess,
          isLead: true,
          canUpload: true,
          canComment: true,
          canEdit: true,
          canRemoveAny: true,
          canManageAccess: true,
        },
        memberPermissions,
      }),
    });
  });

  await page.route('**/api/certifications/cert-2/comments', async (route) => {
    const { text } = route.request().postDataJSON();
    certifications = certifications.map((item) =>
      item._id === 'cert-2'
        ? {
            ...item,
            comments: [
              ...item.comments,
              {
                _id: 'cmt-1',
                author: { _id: 'lead-1', name: 'Sandip Lead' },
                authorName: 'Sandip Lead',
                text,
                createdAt: '2026-12-04T10:05:00.000Z',
              },
            ],
          }
        : item
    );
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        certification: certifications.find((item) => item._id === 'cert-2'),
      }),
    });
  });

  await page.addInitScript(() => localStorage.setItem('launchpad_token', 'e2e-lead-token'));
  await page.goto('/notifications');
  await page.getByRole('button', { name: 'Essential only' }).click();

  // Notifications shows inbox first, with Message team hidden behind a button
  await expect(page.getByText('Question about submission')).toBeVisible();
  await expect(page.getByText('Direct to lead')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Message the project team' })).toHaveCount(0);

  // Sidebar has Certifications (no Learning) and in-app Contact project lead link
  await expect(page.getByRole('link', { name: 'Learning' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Certifications' })).toBeVisible();
  const contactLeadLink = page.getByRole('link', { name: 'Contact project lead' });
  await expect(contactLeadLink).toHaveAttribute('href', '/contact-lead');

  // Navigate to Contact project lead and send to an individual lead
  await contactLeadLink.click();
  await expect(page.getByRole('heading', { name: 'Message the project lead' })).toBeVisible();
  await page.getByRole('button', { name: 'Choose project lead recipients' }).click();
  await page.getByRole('option', { name: /Aarav CoLead/ }).click();
  await page.getByLabel('Subject').fill('Sync on judging deck');
  await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Please check slide 4.');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Message delivered to Aarav CoLead.')).toBeVisible();
  expect(sentLeadPayloads[0]).toEqual({
    title: 'Sync on judging deck',
    message: 'Please check slide 4.',
    sendToAll: false,
    recipientIds: ['colead-1'],
  });

  // Navigate to Certifications, upload a Drive link, add a comment, and update access permissions
  await page.getByRole('link', { name: 'Certifications' }).click();
  await expect(page.getByRole('heading', { name: 'Certifications' })).toBeVisible();
  await page.getByRole('button', { name: 'Upload certificate' }).click();
  await page.getByLabel('Certificate title').fill('Smart India Hackathon 2026 Winner');
  await page.getByLabel('Hackathon / Event name').fill('SIH 2026');
  await page.getByLabel('Google Drive / Certificate link').fill('https://drive.google.com/file/d/sih2026/view');
  await page.getByRole('button', { name: 'Save certificate' }).click();
  await expect(page.getByText('Smart India Hackathon 2026 Winner')).toBeVisible();

  await page.getByRole('button', { name: /Comments \(0\)/ }).first().click();
  await page.getByPlaceholder('Write a comment…').fill('Verified Drive link!');
  await page.getByRole('button', { name: 'Comment', exact: true }).click();
  await expect(page.getByText('Verified Drive link!')).toBeVisible();

  await page.getByRole('button', { name: 'Manage access' }).click();
  await page.getByRole('button', { name: /Comment/i }).first().click();
  await expect(page.getByText('Default member access set to Comment.')).toBeVisible();
  await page.getByLabel('Certificate access for Riya Member').selectOption('edit');
  await expect(page.getByText('Riya Member now has Edit access.')).toBeVisible();
});
