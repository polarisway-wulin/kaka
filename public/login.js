const form = document.querySelector('#login-form');
const title = document.querySelector('#login-title');
const description = document.querySelector('#login-description');
const username = document.querySelector('#login-username');
const password = document.querySelector('#login-password');
const confirmRow = document.querySelector('#confirm-password-row');
const confirmPassword = document.querySelector('#login-password-confirm');
const submit = document.querySelector('#login-submit');
const error = document.querySelector('#login-error');
let setupRequired = false;

async function saveCredentialInBrowser() {
  if (typeof window.PasswordCredential !== 'function' || !navigator.credentials?.store) return;
  try {
    await navigator.credentials.store(new window.PasswordCredential(form));
  } catch {}
}

async function initialize() {
  try {
    const response = await fetch('/auth/status', { cache: 'no-store', credentials: 'same-origin' });
    const status = await response.json();
    if (!response.ok) throw new Error(status.error || '无法读取登录状态。');
    setupRequired = Boolean(status.setupRequired);
    if (setupRequired) {
      title.textContent = '设置本机账户';
      description.textContent = '首次使用，请创建登录账户名和密码。';
      confirmRow.hidden = false;
      confirmPassword.required = true;
      password.autocomplete = 'new-password';
      submit.textContent = '创建账户并启动';
    }
    submit.disabled = false;
  } catch (failure) {
    error.textContent = failure.message || '无法读取登录状态。';
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  error.textContent = '';
  if (setupRequired && password.value !== confirmPassword.value) {
    error.textContent = '两次输入的密码不一致。';
    return;
  }
  submit.disabled = true;
  try {
    const response = await fetch(setupRequired ? '/auth/setup' : '/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.value, password: password.value, confirmPassword: confirmPassword.value }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || '登录失败。');
    await saveCredentialInBrowser();
    password.value = '';
    confirmPassword.value = '';
    window.location.replace('/');
  } catch (failure) {
    error.textContent = failure.message || '登录失败，请重试。';
    submit.disabled = false;
  }
});

void initialize();
