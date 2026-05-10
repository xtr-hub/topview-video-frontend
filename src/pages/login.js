import '/lib/api.js';
import '/lib/common.js';

document.addEventListener('DOMContentLoaded', function () {
  if (API.isLoggedIn()) {
    window.location.href = '/index.html';
    return;
  }

  initTabs();
  initSendCodeBtn('send-code-btn', 'phone');
  initSendCodeBtn('register-send-code-btn', 'register-phone');
  initPhoneLogin();
  initUsernameLogin();
  initRegister();
});

function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', function () {
      const tab = this.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      document.querySelectorAll('.login-form').forEach(form => {
        form.classList.remove('active');
        if (form.id === `${tab}-login-form`) form.classList.add('active');
      });
    });
  });
}

function initSendCodeBtn(btnId, inputId) {
  const btn = document.getElementById(btnId);
  const input = document.getElementById(inputId);
  if (!btn || !input) return;

  btn.addEventListener('click', async function () {
    const phone = input.value.trim();
    if (!phone) { Common.showToast('请输入手机号', 'error'); return; }
    if (!Common.validatePhone(phone)) { Common.showToast('请输入正确的手机号', 'error'); return; }

    btn.disabled = true;
    let count = 60;
    const timer = setInterval(() => {
      count--;
      btn.textContent = `${count}秒后重试`;
      if (count <= 0) { clearInterval(timer); btn.disabled = false; btn.textContent = '获取验证码'; }
    }, 1000);

    try {
      await API.sendCode(phone);
      Common.showToast('验证码已发送', 'success');
    } catch (error) {
      Common.showToast(error.message, 'error');
      btn.disabled = false;
      btn.textContent = '获取验证码';
    }
  });
}

function initPhoneLogin() {
  const form = document.getElementById('phone-login-form');
  if (!form) return;

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const phone = document.getElementById('phone').value.trim();
    const code = document.getElementById('code').value.trim();
    const password = document.getElementById('phone-password').value.trim();

    if (!phone || !Common.validatePhone(phone)) { Common.showToast('请输入正确的手机号', 'error'); return; }
    if (!code) { Common.showToast('请输入验证码', 'error'); return; }

    const submitBtn = form.querySelector('.submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = '登录中...';

    try {
      await API.loginByPhone(phone, code, password);
      Common.showToast('登录成功', 'success');
      setTimeout(() => { window.location.href = '/index.html'; }, 500);
    } catch (error) {
      Common.showToast(error.message, 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = '登录';
    }
  });
}

function initUsernameLogin() {
  const form = document.getElementById('username-login-form');
  if (!form) return;

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();

    if (!username) { Common.showToast('请输入用户名', 'error'); return; }
    if (!password) { Common.showToast('请输入密码', 'error'); return; }

    const submitBtn = form.querySelector('.submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = '登录中...';

    try {
      await API.loginByUsername(username, password);
      Common.showToast('登录成功', 'success');
      setTimeout(() => { window.location.href = '/index.html'; }, 500);
    } catch (error) {
      Common.showToast(error.message, 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = '登录';
    }
  });
}

function initRegister() {
  const form = document.getElementById('register-login-form');
  if (!form) return;

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const phone = document.getElementById('register-phone').value.trim();
    const code = document.getElementById('register-code').value.trim();
    const username = document.getElementById('register-username').value.trim();
    const password = document.getElementById('register-password').value.trim();

    if (!phone || !Common.validatePhone(phone)) { Common.showToast('请输入正确的手机号', 'error'); return; }
    if (!code) { Common.showToast('请输入验证码', 'error'); return; }
    if (!username) { Common.showToast('请输入用户名', 'error'); return; }
    if (!Common.validatePassword(password)) { Common.showToast('密码至少需要 6 位', 'error'); return; }

    const submitBtn = form.querySelector('.submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = '注册中...';

    try {
      // v2.0 注册通过手机号登录接口自动完成，传入 password 和 username 即可自动注册新用户
      await API.loginByPhone(phone, code, password, username);
      Common.showToast('注册并登录成功', 'success');
      setTimeout(() => { window.location.href = '/index.html'; }, 500);
    } catch (error) {
      Common.showToast(error.message, 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = '注册并登录';
    }
  });
}
