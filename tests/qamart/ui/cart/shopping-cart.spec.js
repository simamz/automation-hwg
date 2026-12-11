const { test, expect } = require('../../../../src/fixtures/qamart.fixture');
const { rupiah } = require('../../../../src/utils/rupiah');

test('[CART-002] Change quantity and remove one line', { tag: ['@ui', '@regression', '@cart'] }, async ({
  signedInSale: sale, sales,
}) => {
  const { products, adjustCart: data } = sales;
  const water = sale.cartLine(products.water.name);
  const tea = sale.cartLine(products.tea.name);

  await test.step('Given the cart contains two waters and one tea', async () => {
    await expect(sale.cartEmpty).toBeVisible();
    await sale.addItems(data.initialItems, products);
    await expect(water.quantity).toHaveValue(String(data.initialItems.water));
    await expect(tea.quantity).toHaveValue(String(data.initialItems.tea));
  });

  await test.step('When Andi decreases the water quantity and removes the tea', async () => {
    await sale.decreaseQuantity(products.water.name);
    await sale.removeItem(products.tea.name);
  });

  await test.step('Then only one water remains with the correct line value and totals', async () => {
    await expect(sale.cartLines).toHaveCount(1);
    await expect(tea.line).toHaveCount(0);
    await expect(water.quantity).toHaveValue(String(data.expected.items.water));
    await expect(water.lineTotal).toHaveText(rupiah(data.expected.lineTotal));
    await expect(sale.subtotal).toHaveText(rupiah(data.expected.subtotal));
    await expect(sale.tax).toHaveText(rupiah(data.expected.tax));
    await expect(sale.total).toHaveText(rupiah(data.expected.total));
  });
});
