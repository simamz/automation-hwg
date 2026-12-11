const { test, expect } = require('../../../../src/fixtures/qamart.fixture');
const { accounts } = require('../../../../test-data/qamart/users.json');

test.use({ storageState: { cookies: [], origins: [] } });

const smokeTags = ['@smoke', '@auth', '@ui'];
const regressionTags = ['@regression', '@auth', '@ui'];

for (const [accountKey, account] of Object.entries(accounts)) {
  if (account.status !== 'active') continue;

  const annotation = account.expectedDisplayName ? [] : [{
    type: 'pending-identity',
    description: `Expected display name for ${accountKey} needs a verified account source.`,
  }];

  test(`[AUTH-001] Open a shift as ${accountKey} (${account.role})`, {
    tag: smokeTags,
    annotation,
  }, async ({ page, loginPage, salePage, credentialsFor }) => {
    await test.step('Given a signed-out desktop session on the Login page', async () => {
      await loginPage.open();
      await expect(page).toHaveURL(loginPage.path);
      await expect(loginPage.submit).toBeVisible();
    });

    await test.step(`When ${accountKey} signs in with valid credentials`, async () => {
      await loginPage.submitCredentials(credentialsFor(accountKey));
    });

    await test.step('Then the Sale page shows the signed-in user and expected role', async () => {
      await expect(page).toHaveURL(salePage.path);
      await expect(salePage.userRole).toHaveText(account.role, { ignoreCase: true });
      await expect(salePage.userName).toBeVisible();
      await expect(salePage.userName).toHaveText(account.expectedDisplayName ?? /\S/);
    });

    await test.step('When the user ends the shift', async () => {
      await salePage.signOut();
    });

    await test.step('Then the Login page is available for a new shift', async () => {
      await expect(page).toHaveURL(loginPage.path);
      await expect(loginPage.submit).toBeVisible();
    });
  });
}

test('[AUTH-002] Reject an incorrect password', { tag: regressionTags }, async ({
  page, loginPage, salePage, users,
}) => {
  const { email } = users.accounts.andi;

  await test.step('Given the Login page is open and Andi has an active account', async () => {
    await loginPage.open();
  });

  await test.step('When Andi attempts to sign in with an incorrect password', async () => {
    await loginPage.submitCredentials({ email, password: '123' });
  });

  await test.step('Then the Login page shows a non-empty sign-in error', async () => {
    await expect(page).toHaveURL(loginPage.path);
    await expect(loginPage.error).toBeVisible();
    await expect(loginPage.error).toHaveText(/\S/);
  });

  await test.step('When the signed-out user navigates directly to Sale', async () => {
    await salePage.open();
  });

  await test.step('Then the user is redirected to the Login page', async () => {
    await expect(page).toHaveURL(loginPage.path);
    await expect(loginPage.submit).toBeVisible();
  });
});

test('[AUTH-003] Reject a suspended cashier', {
  tag: regressionTags,
  annotation: { type: 'issue', description: 'BUG-001' },
}, async ({ page, loginPage, salePage, credentialsFor }) => {
  await test.step('Given the Login page is open for a suspended cashier', async () => {
    await loginPage.open();
  });

  await test.step('When the suspended cashier submits valid credentials', async () => {
    await loginPage.submitCredentials(credentialsFor('suspended'));
  });

  await test.step('Then the cashier remains signed out on the Login page', async () => {
    await expect(page).toHaveURL(loginPage.path);
    await expect(loginPage.error).toBeVisible();
    await expect(salePage.userRole).toBeHidden();
  });

  await test.step('Then the rejection explains that the account is suspended', async () => {
    await expect(loginPage.error).toHaveText(/\b(?:suspended|ditangguhkan)\b/i);
  });
});

const incompleteCredentials = [
  { input: 'both fields empty', fillEmail: false, fillPassword: false },
  { input: 'email only', fillEmail: true, fillPassword: false },
  { input: 'password only', fillEmail: false, fillPassword: true },
];

for (const { input, fillEmail, fillPassword } of incompleteCredentials) {
  test(`[AUTH-004] Submit incomplete credentials (${input})`, { tag: regressionTags }, async ({
    page, loginPage, users, credentialsFor,
  }) => {
    await test.step('Given the Login page has an empty email and password', async () => {
      await loginPage.open();
      await expect(loginPage.email).toBeEmpty();
      await expect(loginPage.password).toBeEmpty();
    });

    await test.step(`When the user submits the form with ${input}`, async () => {
      await loginPage.submitCredentials({
        email: fillEmail ? users.accounts.andi.email : '',
        password: fillPassword ? credentialsFor().password : '',
      });
    });

    await test.step('Then the user stays on Login and sees validation for every empty field', async () => {
      await expect(page).toHaveURL(loginPage.path);
      if (!fillEmail) {
        await expect(loginPage.emailError).toBeVisible();
        await expect(loginPage.emailError).toHaveText(/\S/);
      }
      if (!fillPassword) {
        await expect(loginPage.passwordError).toBeVisible();
        await expect(loginPage.passwordError).toHaveText(/\S/);
      }
    });
  });
}

test('Reject a malformed email address', { tag: regressionTags }, async ({
  page, loginPage, credentialsFor,
}) => {
  await test.step('Given the Login page is open', async () => {
    await loginPage.open();
  });

  await test.step('When the user submits a malformed email and a populated password', async () => {
    await loginPage.submitCredentials({ email: 'andi@po', password: credentialsFor().password });
  });

  await test.step('Then the Login page shows email format validation', async () => {
    await expect(page).toHaveURL(loginPage.path);
    await expect(loginPage.emailError).toBeVisible();
    await expect(loginPage.emailError).toHaveText(/\S/);
  });
});
