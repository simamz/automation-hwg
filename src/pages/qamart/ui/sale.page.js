class SalePage {
  constructor(page) {
    this.page = page;
    this.path = '/#/sale';
    this.userName = page.getByTestId('user-name');
    this.userRole = page.getByTestId('user-role');
    this.logoutButton = page.getByTestId('logout-button');
    this.root = page.getByTestId('sale-page');
    this.nav = page.getByTestId('nav-sale');
    this.allCategory = this.root.getByTestId('category-all');
    this.searchInput = this.root.getByTestId('product-search');
    this.cards = this.root.getByTestId('product-grid').getByTestId('product-card');
    this.cartEmpty = this.root.getByTestId('cart-empty');
    this.cartLines = this.root.getByTestId('cart-lines').getByTestId('cart-line');
    this.subtotal = this.root.getByTestId('summary-subtotal');
    this.discount = this.root.getByTestId('summary-discount');
    this.tax = this.root.getByTestId('summary-tax');
    this.total = this.root.getByTestId('summary-total');
    this.promoInput = this.root.getByTestId('promo-input');
    this.applyPromoButton = this.root.getByTestId('promo-apply');
  }

  async open() {
    await this.page.goto(this.path);
  }

  async signOut() {
    await this.logoutButton.click();
  }

  async openFromNavigation() {
    await this.nav.click();
  }

  async reload() {
    await this.page.reload();
  }

  product(sku) {
    const card = this.cards.and(this.page.locator(`[data-sku="${sku}"]`));
    return {
      card,
      name: card.getByTestId('product-name'),
      stock: card.getByTestId('product-stock'),
      price: card.getByTestId('product-price'),
    };
  }

  async selectAll() {
    await this.allCategory.click();
  }

  async search(query) {
    await this.searchInput.fill(query);
  }

  cartLine(name) {
    const line = this.cartLines.filter({
      has: this.page.getByTestId('cart-line-name').and(this.page.getByText(name, { exact: true })),
    });
    return {
      line,
      quantity: line.getByTestId('qty-input'),
      lineTotal: line.getByTestId('cart-line-total'),
      decrease: line.getByTestId('qty-decrease'),
      remove: line.getByTestId('remove-line'),
    };
  }

  async addItems(items, products) {
    for (const [key, quantity] of Object.entries(items)) {
      const { card } = this.product(products[key].sku);
      for (let added = 0; added < quantity; added++) {
        await card.click();
      }
    }
  }

  async decreaseQuantity(name) {
    await this.cartLine(name).decrease.click();
  }

  async removeItem(name) {
    await this.cartLine(name).remove.click();
  }

  async applyPromo(code) {
    await this.promoInput.fill(code);
    await this.applyPromoButton.click();
  }

  async readStock(sku) {
    const text = await this.product(sku).stock.innerText();
    const match = /^Stock:\s*(\d+)$/.exec(text.trim());
    if (!match) throw new Error(`Unexpected stock text for ${sku}: ${text}`);
    return Number(match[1]);
  }
}

module.exports = { SalePage };
