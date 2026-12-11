class ReceiptPage {
  constructor(page) {
    this.root = page.getByTestId('receipt');
    this.number = this.root.getByTestId('receipt-number');
    this.cashier = this.root.getByTestId('receipt-cashier');
    this.items = this.root.getByTestId('receipt-item');
    this.subtotal = this.root.getByTestId('receipt-subtotal');
    this.tax = this.root.getByTestId('receipt-tax');
    this.total = this.root.getByTestId('receipt-total');
    this.paid = this.root.getByTestId('receipt-paid');
    this.change = this.root.getByTestId('receipt-change');
    this.discount = this.root.getByTestId('receipt-discount');
    this.newSaleButton = page.getByTestId('new-sale-button');
  }

  item(name) {
    return this.items.and(this.root.getByText(name, { exact: true }));
  }

  itemQuantity(name) {
    return this.item(name).locator('xpath=following-sibling::*[1]').locator('span')
      .filter({ hasText: /^\d+\s*x\s*Rp/ });
  }

  method(name) {
    return this.root.getByText(name, { exact: true });
  }

  async readNumber() {
    await this.number.waitFor();
    return (await this.number.innerText()).trim();
  }

  async newSale() {
    await this.newSaleButton.click();
  }
}

module.exports = { ReceiptPage };
