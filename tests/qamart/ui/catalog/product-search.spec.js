const { test, expect } = require('../../../../src/fixtures/qamart.fixture');
const { rupiah } = require('../../../../src/utils/rupiah');

test('[CAT-001] Find the same product by name and SKU', { tag: ['@ui', '@regression', '@catalog'] }, async ({
  signedInSale: sale, sales,
}) => {
  const { water, tea } = sales.products;
  const waterCard = sale.product(water.sku);
  const teaCard = sale.product(tea.sku);
  let initialStock;

  await test.step('Given Andi is at the full catalog with water and tea available', async () => {
    await sale.selectAll();
    await expect(sale.allCategory).toHaveClass(/\bactive\b/);
    await expect(waterCard.card).toBeVisible();
    await expect(teaCard.card).toBeVisible();
    initialStock = await sale.readStock(water.sku);
  });

  for (const [searchType, query] of [['full product name', water.name], ['SKU', water.sku]]) {
    await test.step(`When Andi searches by ${searchType}`, async () => {
      await sale.search('');
      await expect(teaCard.card).toBeVisible();
      await sale.search(query);
    });

    await test.step(`Then the ${searchType} search returns only the matching card with its original details`, async () => {
      await expect.soft(sale.cards).toHaveCount(1);
      await expect.soft(teaCard.card).toHaveCount(0);
      await expect.soft(waterCard.card).toHaveAttribute('data-sku', water.sku);
      await expect.soft(waterCard.name).toHaveText(water.name);
      await expect.soft(waterCard.price).toHaveText(rupiah(water.unitPrice));
      await expect.soft(waterCard.stock).toHaveText(`Stock: ${initialStock}`);
    });
  }
});
