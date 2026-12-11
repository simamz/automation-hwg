const { test, expect } = require('../../../../src/fixtures/qamart.fixture');
const { rupiah } = require('../../../../src/utils/rupiah');

test('[PAY-001] Complete a cash sale with change (water and milk variation)', {
  tag: ['@ui', '@smoke', '@payment'],
}, async ({ signedInSale: sale, sales, paymentPage, receiptPage, transactionsPage }) => {
  const data = sales.cashCheckoutVariation;
  const { subtotal, discount, tax, total, change } = data.expected;
  let receiptNumber;

  await test.step('Given Andi has three waters and two milks without a promo', async () => {
    await expect(sale.cartEmpty).toBeVisible();
    await sale.addItems(data.items, sales.products);
    await expect(sale.subtotal).toHaveText(rupiah(subtotal));
    await expect(sale.discount).toContainText(rupiah(discount));
    await expect(sale.tax).toHaveText(rupiah(tax));
    await expect(sale.total).toHaveText(rupiah(total));
  });
  await test.step('When Andi enters the cash tender', async () => {
    await paymentPage.selectCash();
    await paymentPage.enterAmount(data.cashTendered);
  });
  await test.step('Then the calculated change is correct', async () => {
    await expect(paymentPage.change).toHaveText(rupiah(change));
  });
  await test.step('When Andi completes payment', async () => {
    await paymentPage.pay();
    receiptNumber = await receiptPage.readNumber();
  });
  await test.step('Then the receipt confirms the total, cash received, change, and receipt number', async () => {
    expect(receiptNumber).toBeTruthy();
    await expect(receiptPage.total).toHaveText(rupiah(total));
    await expect(receiptPage.paid).toHaveText(rupiah(data.cashTendered));
    await expect(receiptPage.change).toHaveText(rupiah(change));
  });
  await test.step('When Andi opens the transaction by its receipt number', async () => {
    await receiptPage.newSale();
    await transactionsPage.open();
    const row = transactionsPage.row(receiptNumber);
    await expect(row).toHaveCount(1);
    await expect(transactionsPage.total(receiptNumber)).toHaveText(rupiah(total));
    await expect(transactionsPage.status(receiptNumber)).toHaveText(/^completed$/i);
    await expect(transactionsPage.method(receiptNumber, 'Cash')).toBeVisible();
    await transactionsPage.openReceipt(receiptNumber);
  });
  await test.step('Then the same completed cash transaction opens', async () => {
    await expect(receiptPage.number).toHaveText(receiptNumber);
  });
});

test('[PAY-005] Reject cash short by one rupiah and accept exact cash', {
  tag: ['@ui', '@regression', '@payment'],
}, async ({ signedInSale: sale, sales, paymentPage, receiptPage, transactionsPage }) => {
  const data = sales.cashBoundary;
  let existingReceipts;
  let receiptNumber;

  await test.step('Given Andi has one water with a cash total of Rp4.440', async () => {
    await transactionsPage.open();
    existingReceipts = new Set(await transactionsPage.receiptNumbers());
    await sale.openFromNavigation();
    await expect(sale.cartEmpty).toBeVisible();
    await sale.addItems(data.items, sales.products);
    await expect(sale.total).toHaveText(rupiah(data.expected.total));
    await paymentPage.selectCash();
  });
  await test.step('When Andi enters one rupiah less than the total', async () => {
    await paymentPage.enterAmount(data.underpaid);
  });
  await test.step('Then checkout is blocked and no receipt is issued', async () => {
    if (await paymentPage.payButton.isEnabled()) {
      await paymentPage.pay();
      await expect(paymentPage.error).toBeVisible();
      await expect(paymentPage.error).toHaveText(/\S/);
    } else {
      await expect(paymentPage.payButton).toBeDisabled();
    }
    await expect(receiptPage.root).toBeHidden();
  });
  await test.step('When Andi pays the exact amount', async () => {
    await paymentPage.enterAmount(data.exact);
    await expect(paymentPage.payButton, 'BUG-005: exact cash must allow checkout').toBeEnabled();
    await paymentPage.pay();
  });
  await test.step('Then exactly one new payment is recorded with zero change', async () => {
    await expect(receiptPage.number, 'BUG-005: exact cash must produce a receipt').toBeVisible();
    receiptNumber = await receiptPage.readNumber();
    await expect(receiptPage.total).toHaveText(rupiah(data.expected.total));
    await expect(receiptPage.paid).toHaveText(rupiah(data.exact));
    await expect(receiptPage.change).toHaveText(rupiah(data.expected.change));
    await receiptPage.newSale();
    await transactionsPage.open();
    await expect(transactionsPage.row(receiptNumber)).toHaveCount(1);
    await expect.poll(async () => (await transactionsPage.receiptNumbers()).filter(
      (number) => !existingReceipts.has(number),
    )).toEqual([receiptNumber]);
  });
});
