const { test, expect } = require('../../../../src/fixtures/qamart.fixture');
const { rupiah } = require('../../../../src/utils/rupiah');

test('[PRICE-002] Apply HEMAT10 at the minimum spend and preserve totals on the receipt', {
  tag: ['@ui', '@regression', '@promo'],
}, async ({ signedInSale: sale, sales, paymentPage, receiptPage }) => {
  const data = sales.promoCheckout;
  const { subtotal, discount, tax, total } = data.expected;

  await test.step('Given the cart has two coffees at the promo minimum spend', async () => {
    await expect(sale.cartEmpty).toBeVisible();
    await sale.addItems(data.items, sales.products);
    await expect(sale.subtotal).toHaveText(rupiah(subtotal));
  });
  await test.step('When Andi applies HEMAT10', async () => {
    await sale.applyPromo(data.code);
  });
  await test.step('Then the cart shows the discount, adjusted tax, and new total', async () => {
    await expect(sale.discount).toHaveText(`-${rupiah(discount)}`);
    await expect(sale.tax).toHaveText(rupiah(tax));
    await expect(sale.total).toHaveText(rupiah(total));
  });
  await test.step('When Andi completes the discounted sale in cash', async () => {
    await paymentPage.selectCash();
    await paymentPage.enterAmount(data.cashTendered);
    await paymentPage.pay();
    await receiptPage.readNumber();
  });
  await test.step('Then the receipt preserves the discount, tax, and total', async () => {
    await expect(receiptPage.discount).toHaveText(`-${rupiah(discount)}`);
    await expect(receiptPage.tax).toHaveText(rupiah(tax));
    await expect(receiptPage.total).toHaveText(rupiah(total));
  });
});
