const { test, expect } = require('../../../../src/fixtures/qamart.fixture');

test('[HIST-001] Reopen the cashier receipt by its unique number', { tag: ['@ui', '@smoke', '@history'] }, async ({
  checkoutCash, sales, receiptPage, transactionsPage, users,
}) => {
  const itemNames = Object.keys(sales.historySale.items).map((key) => sales.products[key].name);
  let checkoutReceipt;

  await test.step('Given Andi completed a sale and recorded its original receipt details', async () => {
    const number = await checkoutCash(sales.historySale);
    const cashier = await receiptPage.cashier.innerText();
    expect(cashier).toBe(users.accounts.andi.expectedDisplayName);
    await expect(receiptPage.items).toHaveCount(itemNames.length);
    await expect(receiptPage.method('Cash')).toBeVisible();
    checkoutReceipt = {
      number,
      cashier,
      total: await receiptPage.total.innerText(),
      items: [],
    };
    for (const name of itemNames) {
      checkoutReceipt.items.push({
        name: await receiptPage.item(name).innerText(),
        quantityLine: await receiptPage.itemQuantity(name).innerText(),
      });
    }
  });
  await test.step('When Andi selects that receipt in Transactions', async () => {
    await receiptPage.newSale();
    await transactionsPage.open();
    await expect(transactionsPage.method(checkoutReceipt.number, 'Cash')).toBeVisible();
    await transactionsPage.openReceipt(checkoutReceipt.number);
  });
  await test.step('Then the reopened receipt matches the original cashier, items, quantities, method, and total', async () => {
    await expect(receiptPage.number).toHaveText(checkoutReceipt.number);
    await expect(receiptPage.cashier).toHaveText(checkoutReceipt.cashier);
    await expect(receiptPage.items).toHaveCount(checkoutReceipt.items.length);
    for (const { name, quantityLine } of checkoutReceipt.items) {
      await expect(receiptPage.item(name)).toBeVisible();
      await expect(receiptPage.itemQuantity(name)).toHaveText(quantityLine);
    }
    await expect(receiptPage.method('Cash')).toBeVisible();
    await expect(receiptPage.total).toHaveText(checkoutReceipt.total);
  });
});
