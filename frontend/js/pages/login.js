import { api } from '../api.js';
import { saveSession } from '../session.js';
import { queryParam, renderHeader } from '../ui.js';

renderHeader();

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const statusEl = document.getElementById('status');

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
}

function showTab(register) {
  loginForm.hidden = register;
  registerForm.hidden = !register;
  tabLogin.classList.toggle('active', !register);
  tabRegister.classList.toggle('active', register);
  tabLogin.setAttribute('aria-selected', String(!register));
  tabRegister.setAttribute('aria-selected', String(register));
  setStatus('');
}
tabLogin.addEventListener('click', () => showTab(false));
tabRegister.addEventListener('click', () => showTab(true));

// Only follow ?next= to one of OUR pages. Otherwise a link like
// login.html?next=https://evil.example could bounce users to a fake site
// right after they sign in (an "open redirect").
function nextPage() {
  const next = queryParam('next') || '';
  return /^[a-z]+\.html(\?[\w=&%.-]*)?$/.test(next) ? next : 'index.html';
}

async function submit(form, path) {
  const button = form.querySelector('button[type=submit]');
  button.disabled = true;
  setStatus('Please wait…');
  try {
    const body = Object.fromEntries(new FormData(form));
    const result = await api('user', path, { method: 'POST', body });
    saveSession(result);
    location.href = nextPage();
  } catch (err) {
    setStatus(err.message, true);
    button.disabled = false;
  }
}

loginForm.addEventListener('submit', (e) => { e.preventDefault(); submit(loginForm, '/auth/login'); });
registerForm.addEventListener('submit', (e) => { e.preventDefault(); submit(registerForm, '/auth/register'); });
