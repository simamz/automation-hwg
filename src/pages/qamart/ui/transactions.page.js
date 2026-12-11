class TransactionsPage {
  constructor(page) {
    this.page = page;
    this.root = page.getByTestId('transactions-page');
    this.table = this.root.getByTestId('transactions-table');
    this.rows = this.table.getByTestId('transaction-row');
    this.nav = page.getByTestId('nav-transactions');
    this.statusFilter = this.root.getByTestId('status-filter');
    this.voidButton = page.getByTestId('void-button');
    this.voidDialog = page.getByTestId('void-dialog');
    this.voidReason = this.voidDialog.getByTestId('void-reason');
    this.voidConfirm = this.voidDialog.getByTestId('void-confirm');
  }

  async open() {
    await this.nav.click();
    await this.table.waitFor();
  }

  row(receiptNumber) {
    return this.rows.filter({
      has: this.page.getByTestId('transaction-receipt-no')
        .and(this.page.getByText(receiptNumber, { exact: true })),
    });
  }

  async openReceipt(receiptNumber) {
    await this.row(receiptNumber).click();
  }

  status(receiptNumber) {
    return this.row(receiptNumber).getByTestId('transaction-status');
  }

  total(receiptNumber) {
    return this.row(receiptNumber).getByTestId('transaction-total');
  }

  method(receiptNumber, method) {
    return this.row(receiptNumber).getByRole('cell', { name: method, exact: true });
  }

  async reload() {
    await this.page.reload();
    await this.table.waitFor();
  }

  async filterByStatus(status) {
    await this.statusFilter.selectOption(status);
  }

  async receiptNumbers() {
    return this.table.getByTestId('transaction-receipt-no').allTextContents();
  }

  async voidTransaction(reason) {
    await this.voidButton.click();
    await this.voidReason.fill(reason);
    await this.voidConfirm.click();
  }
}

module.exports = { TransactionsPage };
