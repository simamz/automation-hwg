const { test, expect } = require('../../../../src/fixtures/qamart.fixture');
const { rupiah } = require('../../../../src/utils/rupiah');

test('[STK-001] Deduct the sold quantity from product stock', { tag: ['@ui', '@regression', '@stock'] }, async ({
  signedInSale: sale, sales, checkoutCash, receiptPage,
}) => {
  const data = sales.stockSale;
  const items = Object.entries(data.items).map(([key, quantity]) => ({ ...sales.products[key], quantity }));
  const initialStock = new Map();

  await test.step('Given stock for each product is sufficient and recorded', async () => {
    await expect(sale.cartEmpty).toBeVisible();
    for (const item of items) {
      const stock = await sale.readStock(item.sku);
      expect(stock).toBeGreaterThanOrEqual(item.quantity);
      initialStock.set(item.sku, stock);
    }
  });

  await test.step('When Andi sells two waters and one tea', async () => {
    await checkoutCash(data);
    await expect(receiptPage.items).toHaveCount(items.length);
    for (const item of items) {
      await expect(receiptPage.itemQuantity(item.name)).toHaveText(`${item.quantity} x ${rupiah(item.unitPrice)}`);
    }
    await receiptPage.newSale();
  });

  await test.step('Then each product stock is lower by its sold quantity', async () => {
    for (const item of items) {
      await expect(sale.product(item.sku).stock).toHaveText(`Stock: ${initialStock.get(item.sku) - item.quantity}`);
    }
  });
});
