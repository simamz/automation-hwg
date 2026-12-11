const { test: base, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/qamart/ui/login.page');
const { SalePage } = require('../pages/qamart/ui/sale.page');
const { PaymentPage } = require('../pages/qamart/ui/payment.page');
const { ReceiptPage } = require('../pages/qamart/ui/receipt.page');
const { TransactionsPage } = require('../pages/qamart/ui/transactions.page');
const users = require('../../test-data/qamart/users.json');
const sales = require('../../test-data/qamart/sales.json');

const test = base.extend({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  salePage: async ({ page }, use) => {
    await use(new SalePage(page));
  },

  users: async ({}, use) => {
    await use(structuredClone(users));
  },

  sales: async ({}, use) => {
    await use(structuredClone(sales));
  },

  credentialsFor: async ({ users }, use) => {
    await use((accountKey = users.defaultUserKey) => {
      if (!Object.hasOwn(users.accounts, accountKey)) {
        throw new Error(`Unknown QA Mart account: ${accountKey}`);
      }

      const { email, passwordEnv } = users.accounts[accountKey];
      const password = process.env[passwordEnv];
      if (!password?.trim()) {
        throw new Error(`Missing environment variable for ${accountKey}: ${passwordEnv}`);
      }

      return { email, password };
    });
  },

  signedInSale: async ({ loginPage, salePage, credentialsFor }, use) => {
    await loginPage.open();
    await loginPage.submitCredentials(credentialsFor());
    await salePage.root.waitFor();
    await use(salePage);
  },

  paymentPage: async ({ page }, use) => {
    await use(new PaymentPage(page));
  },

  receiptPage: async ({ page }, use) => {
    await use(new ReceiptPage(page));
  },

  transactionsPage: async ({ page }, use) => {
    await use(new TransactionsPage(page));
  },

  checkoutCash: async ({ signedInSale, sales, paymentPage, receiptPage }, use) => {
    await use(async ({ items, cashTendered }) => {
      await signedInSale.cartEmpty.waitFor();
      await signedInSale.addItems(items, sales.products);
      await paymentPage.selectCash();
      await paymentPage.enterAmount(cashTendered);
      await paymentPage.pay();
      return receiptPage.readNumber();
    });
  },

  managerSession: async ({ browser, baseURL, credentialsFor }, use) => {
    const context = await browser.newContext({ baseURL });
    try {
      const page = await context.newPage();
      const login = new LoginPage(page);
      const sale = new SalePage(page);
      await login.open();
      await login.submitCredentials(credentialsFor('manager'));
      await sale.root.waitFor();
      await use({ sale, transactions: new TransactionsPage(page), receipt: new ReceiptPage(page) });
    } finally {
      await context.close();
    }
  },
});

module.exports = { test, expect };
