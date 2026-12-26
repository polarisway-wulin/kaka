const form = document.querySelector('#login-form');
const title = document.querySelector('#login-title');
const description = document.querySelector('#login-description');
const username = document.querySelector('#login-username');
const password = document.querySelector('#login-password');
const confirmRow = document.querySelector('#confirm-password-row');
const confirmPassword = document.querySelector('#login-password-confirm');
const rememberCredentials = document.querySelector('#remember-credentials');
const submit = document.querySelector('#login-submit');
const error = document.querySelector('#login-error');
let setupRequired = false;

async function initialize() {
  try {
    const response = await fetch('/auth/status', { cache: 'no-store', credentials: 'same-origin' });
    const status = await response.json();
    if (!response.ok) throw new Error(status.error || '无法读取登录状态。');
    setupRequired = Boolean(status.setupRequired);
    if (!setupRequired && !username.value && status.username) username.value = status.username;
    form.method = 'post';
    form.action = setupRequired ? '/auth/setup' : '/auth/login';
    if (!setupRequired) {
      const savedResponse = await fetch('/auth/remembered-credentials', {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
      if (savedResponse.ok) {
        const saved = await savedResponse.json();
        if (saved.credentials) {
          username.value = saved.credentials.username;
          password.value = saved.credentials.password;
          rememberCredentials.checked = true;
        }
      }
    }
    const loginError = new URLSearchParams(location.search).get('error');
    if (loginError === 'credentials') error.textContent = '账户名或密码不正确。';
    else if (loginError === 'rate') error.textContent = '尝试次数太多，请 15 分钟后再试。';
    else if (loginError === 'service') error.textContent = '登录成功，但视频制作服务启动失败。请重试登录。';
    else if (loginError === 'account') error.textContent = '本机账户已经设置，请登录。';
    else if (loginError === 'setup') error.textContent = '无法创建本机账户，请检查输入后重试。';
    else if (loginError === 'remember') error.textContent = '无法保存登录信息到钥匙串，请检查钥匙串访问权限后重试。';
    if (setupRequired) {
      title.textContent = '设置本机账户';
      description.textContent = '首次使用，请创建登录账户名和密码。';
      confirmRow.hidden = false;
      confirmPassword.required = true;
      password.autocomplete = 'new-password';
      rememberCredentials.checked = true;
      submit.textContent = '创建账户并启动';
    }
    submit.disabled = false;
  } catch (failure) {
    error.textContent = failure.message || '无法读取登录状态。';
  }
}

form.addEventListener('submit', event => {
  if (setupRequired && password.value !== confirmPassword.value) {
    event.preventDefault();
    error.textContent = '两次输入的密码不一致。';
  }
});

void initialize();
