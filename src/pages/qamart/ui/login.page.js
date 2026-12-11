class LoginPage {
  constructor(page) {
    this.page = page;
    this.path = '/#/login';
    this.email = page.getByTestId('login-email');
    this.password = page.getByTestId('login-password');
    this.submit = page.getByTestId('login-submit');
    this.error = page.getByTestId('login-error');
    this.emailError = page.getByTestId('login-email-error');
    this.passwordError = page.getByTestId('login-password-error');
  }

  async open() {
    await this.page.goto(this.path);
  }

  async submitCredentials({ email = '', password = '' } = {}) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }
}

module.exports = { LoginPage };
