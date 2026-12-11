class PaymentPage {
  constructor(page) {
    this.cash = page.getByTestId('payment-cash');
    this.amountPaid = page.getByTestId('amount-paid');
    this.change = page.getByTestId('change-amount');
    this.error = page.getByTestId('payment-error');
    this.payButton = page.getByTestId('pay-button');
  }

  async selectCash() {
    await this.cash.check();
  }

  async enterAmount(amount) {
    await this.amountPaid.fill(String(amount));
  }

  async pay() {
    await this.payButton.click();
  }
}

module.exports = { PaymentPage };
