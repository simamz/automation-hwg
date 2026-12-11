const { test, expect } = require('../../../../src/fixtures/qamart.fixture');

test('[VOID-001] Void a completed transaction and restore the sold stock', {
  tag: ['@ui', '@regression', '@void'],
}, async ({ signedInSale, checkoutCash, receiptPage, managerSession, sales }) => {
  const data = sales.voidSale;
  const { sku } = sales.products.water;
  const quantity = data.items.water;
  const { sale, transactions, receipt } = managerSession;
  let receiptNumber;
  let stockAfterSale;

  await test.step('Given Andi completed a new sale and recorded its receipt and stock after checkout', async () => {
    await expect(signedInSale.cartEmpty).toBeVisible();
    const stockBeforeSale = await signedInSale.readStock(sku);
    receiptNumber = await checkoutCash(data);
    await receiptPage.newSale();
    stockAfterSale = await signedInSale.readStock(sku);
    expect(stockAfterSale).toBe(stockBeforeSale - quantity);
  });
  await test.step('When the manager verifies and voids that completed transaction', async () => {
    await expect(sale.userRole).toHaveText('manager', { ignoreCase: true });
    await transactions.open();
    await expect(transactions.status(receiptNumber)).toHaveText(/^completed$/i);
    await transactions.openReceipt(receiptNumber);
    await expect(receipt.number).toHaveText(receiptNumber);
    await transactions.voidTransaction(data.reason);
  });
  await test.step('Then the same receipt is voided after reload and appears in the Voided filter', async () => {
    await expect(transactions.status(receiptNumber)).toHaveText(/^voided$/i);
    await transactions.reload();
    await expect(transactions.status(receiptNumber)).toHaveText(/^voided$/i);
    await transactions.filterByStatus('voided');
    await expect(transactions.row(receiptNumber)).toHaveCount(1);
    await expect(transactions.status(receiptNumber)).toHaveText(/^voided$/i);
  });
  await test.step('Then the product stock increases by the quantity voided', async () => {
    await sale.openFromNavigation();
    await sale.reload();
    await expect(sale.product(sku).stock, 'BUG-007: void must restore stock').toHaveText(
      `Stock: ${stockAfterSale + quantity}`,
    );
  });
});
