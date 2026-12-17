const API_AUTH_URL = 'http://localhost:5000/api/auth';
const TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'auth_refresh_token';
const USER_KEY = 'auth_user';

let isRegisterMode = false;

export function isAuthenticated() {
    return Boolean(getCurrentUser() || getAuthToken());
}

export function openLoginModal() {
    setAuthMode(false);
    openModal();
}

export function getAuthToken() {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken() {
    return localStorage.getItem(REFRESH_TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function getCurrentUser() {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
}

function getUserDisplayName(user) {
    return user?.fullName || user?.name || user?.email || 'Account';
}

export async function logoutUser() {
    const token = getAuthToken();

    try {
        await fetch(`${API_AUTH_URL}/logout`, {
            method: 'POST',
            credentials: 'include',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
    } catch {

    }

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    updateHeaderAuthUI(null);
}

function saveSession(responseJson, rememberMe, fallbackUser) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);

    const payload = responseJson?.data ?? responseJson ?? {};
    const accessToken = payload.accessToken || payload.token || null;
    const refreshToken = payload.refreshToken || null;
    const user =
        payload.user ||
        (payload.email || payload.id ? payload : null) ||
        fallbackUser ||
        null;

    const storage = rememberMe ? localStorage : sessionStorage;
    if (accessToken) storage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) storage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    if (user) storage.setItem(USER_KEY, JSON.stringify(user));

    return { accessToken, refreshToken, user };
}

export function restoreAuthOnStart() {
    const token = getAuthToken();
    const user = getCurrentUser();

    if (token || user) {
        updateHeaderAuthUI(user || { email: 'Account' });
        return user;
    }

    updateHeaderAuthUI(null);
    return null;
}

function updateHeaderAuthUI(user) {
    const openBtns = document.querySelectorAll('.auth-modal-open');
    const adminPageLink = document.getElementById('adminPageLink');

    const normalizedRole = String(user?.role || '').toUpperCase().replace(/\s+/g, '_');
    const isAdmin = normalizedRole === 'ADMIN' || normalizedRole === 'STORE_ADMIN';

    if (adminPageLink) {
        adminPageLink.classList.toggle('visually-hidden', !isAdmin);
    }

    openBtns.forEach((btn) => {
        const img = btn.querySelector('img');
        const nameEl = btn.querySelector('.header__account-name');

        if (user) {
            const displayName = getUserDisplayName(user);

            btn.setAttribute('title', `${displayName} (Log out)`);
            btn.classList.add('is-authenticated');

            if (img) {
                const logoutIcon = img.dataset.logoutIcon || '/assets/icons/ui/logout.svg';
                img.src = logoutIcon;
                img.alt = 'Log out icon';
            }

            if (nameEl) {
                nameEl.textContent = displayName;
            }
        } else {
            btn.removeAttribute('title');
            btn.classList.remove('is-authenticated');

            if (img) {
                const defaultIcon = img.dataset.defaultIcon || '/assets/icons/ui/user.svg';
                img.src = defaultIcon;
                img.alt = 'User account icon';
            }

            if (nameEl) {
                nameEl.textContent = 'Login/SingIn';
            }
        }
    });
}

function openModal() {
    const modal = document.getElementById('authModal');
    const nav = document.querySelector('.header__nav');
    const burger = document.querySelector('.header__burger');

    if (!modal) return;

    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';

    if (nav) nav.classList.remove('is-open');
    if (burger) burger.classList.remove('is-active');
}

function closeModal() {
    const modal = document.getElementById('authModal');
    if (!modal) return;

    modal.classList.remove('is-open');
    document.body.style.overflow = '';

    const form = modal.querySelector('form');
    if (form) form.reset();

    modal.querySelectorAll('#password, #confirm-password').forEach((input) => {
        input.type = 'password';
    });

    setAuthMode(false);
}

function setAuthMode(registerMode) {
    isRegisterMode = registerMode;

    const form = document.querySelector('.form__login');
    const nameInput = document.getElementById('name');
    const confirmInput = document.getElementById('confirm-password');
    const switchBtn = document.getElementById('register-link');
    const switchText = document.getElementById('auth-switch-text');
    const submitBtn = form?.querySelector('button[type="submit"]');

    if (!form || !nameInput || !confirmInput) return;

    const nameField = nameInput.closest('.form__field');
    const confirmField = confirmInput.closest('.form__field');

    nameField?.classList.toggle('visually-hidden', !isRegisterMode);
    confirmField?.classList.toggle('visually-hidden', !isRegisterMode);

    nameInput.required = isRegisterMode;
    confirmInput.required = isRegisterMode;

    if (switchText) {
        switchText.textContent = isRegisterMode ? 'Already have an account?' : "Don't have an account?";
    }
    if (switchBtn) {
        switchBtn.textContent = isRegisterMode ? 'Log in' : 'Sign up';
    }
    if (submitBtn) {
        submitBtn.textContent = isRegisterMode ? 'SIGN UP' : 'LOG IN';
    }
}

function initPasswordToggles(modal) {
    modal.querySelectorAll('.password-wrapper').forEach((wrapper) => {
        const input = wrapper.querySelector('input');
        const btn = wrapper.querySelector('.form__btn');

        if (!input || !btn) return;

        btn.addEventListener('click', () => {
            input.type = input.type === 'password' ? 'text' : 'password';
        });
    });
}

async function postJson(url, body) {
    const response = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json; charset=UTF-8',
        },
        body: JSON.stringify(body),
    });

    const json = await response.json();
    if (!response.ok) {
        throw new Error(json?.message || 'Authentication failed.');
    }

    return json;
}

export function initAuth() {
    const modal = document.getElementById('authModal');
    if (!modal) return;

    const openBtns = document.querySelectorAll('.auth-modal-open');
    const closeBtn = modal.querySelector('.auth-modal__close');
    const overlay = modal.querySelector('.auth-modal__overlay');
    const switchBtn = document.getElementById('register-link');
    const form = modal.querySelector('.form__login');

    setAuthMode(false);
    initPasswordToggles(modal);
    restoreAuthOnStart();

    openBtns.forEach((btn) => {
        btn.addEventListener('click', async (event) => {
            event.preventDefault();

            const currentUser = getCurrentUser();
            const token = getAuthToken();
            if (currentUser || token) {
                if (confirm(`Logged in as ${getUserDisplayName(currentUser)}. Log out?`)) {
                    await logoutUser();
                }
                return;
            }

            setAuthMode(false);
            openModal();
        });
    });

    switchBtn?.addEventListener('click', () => {
        setAuthMode(!isRegisterMode);
    });

    closeBtn?.addEventListener('click', closeModal);
    overlay?.addEventListener('click', closeModal);

    window.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && modal.classList.contains('is-open')) {
            closeModal();
        }
    });

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();

        const nameInput = form.querySelector('#name');
        const emailInput = form.querySelector('#email');
        const passwordInput = form.querySelector('#password');
        const confirmInput = form.querySelector('#confirm-password');
        const rememberCheckbox = form.querySelector('.form__options input[type="checkbox"]');

        if (!emailInput || !passwordInput) return;

        const fullName = nameInput?.value.trim() || '';
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const confirmPassword = confirmInput?.value || '';
        const rememberMe = Boolean(rememberCheckbox?.checked);

        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(email)) {
            alert('Please enter a valid email address.');
            emailInput.focus();
            return;
        }

        if (password.length < 6) {
            alert('Password must be at least 6 characters.');
            passwordInput.focus();
            return;
        }

        if (isRegisterMode) {
            if (!fullName) {
                alert('Please enter your name.');
                nameInput?.focus();
                return;
            }
            if (password !== confirmPassword) {
                alert('Passwords do not match.');
                confirmInput?.focus();
                return;
            }
        }

        try {
            if (isRegisterMode) {
                const regResponse = await postJson(`${API_AUTH_URL}/register`, {
                    fullName,
                    email,
                    password,
                });

                const regPayload = regResponse?.data ?? regResponse ?? {};
                const hasTokensInRegister = Boolean(regPayload.accessToken || regPayload.token);

                if (hasTokensInRegister) {
                    const { user } = saveSession(regResponse, rememberMe, { fullName, email });
                    console.log('User registered and logged in:', user);
                    updateHeaderAuthUI(user);
                } else {
                    const loginResponse = await postJson(`${API_AUTH_URL}/login`, {
                        email,
                        password,
                    });
                    const { user } = saveSession(loginResponse, rememberMe, {
                        ...(regPayload.email ? regPayload : {}),
                        fullName,
                        email,
                    });
                    console.log('User registered and logged in:', user);
                    updateHeaderAuthUI(user);
                }
            } else {
                const loginResponse = await postJson(`${API_AUTH_URL}/login`, {
                    email,
                    password,
                });
                const { user } = saveSession(loginResponse, rememberMe, { email });
                 console.log('User registered and logged in:', user);
                updateHeaderAuthUI(user);
            }

            closeModal();
        } catch (error) {
            console.error('Auth error:', error);
            alert(error.message || 'Authentication error. Please try again.');
        }
    });

}

let refreshPromise = null;

function getTokenStorage() {
    if (localStorage.getItem(TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY)) {
        return localStorage;
    }
    if (sessionStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(REFRESH_TOKEN_KEY)) {
        return sessionStorage;
    }
    return null;
}

function updateStoredTokens({ accessToken, token, refreshToken }) {
    const storage = getTokenStorage() || sessionStorage;
    const nextAccessToken = accessToken || token;

    if (nextAccessToken) {
        storage.setItem(TOKEN_KEY, nextAccessToken);
    }
    if (refreshToken) {
        storage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
}

export async function refreshAccessToken() {
    if (refreshPromise) {
        return refreshPromise;
    }

    refreshPromise = (async () => {
        const refreshToken = getRefreshToken();

        try {
            const response = await fetch(`${API_AUTH_URL}/refresh`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json; charset=UTF-8',
                },
                body: JSON.stringify(refreshToken ? { refreshToken } : {}),
            });

            if (!response.ok) {
                return null;
            }

            const json = await response.json();
            const payload = json?.data ?? json ?? {};
            const nextAccessToken = payload.accessToken || payload.token || null;
            const nextRefreshToken = payload.refreshToken || null;

            if (!nextAccessToken) {
                return null;
            }

            updateStoredTokens({
                accessToken: nextAccessToken,
                refreshToken: nextRefreshToken,
            });

            return nextAccessToken;
        } catch {
            return null;
        } finally {
            refreshPromise = null;
        }
    })();

    return refreshPromise;
}

export async function authFetch(url, options = {}, { retryOnAuth = true } = {}) {
    const token = getAuthToken();
    const headers = new Headers(options.headers || {});

    if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    const response = await fetch(url, {
        ...options,
        credentials: options.credentials ?? 'include',
        headers,
    });

    if (response.status !== 401 || !retryOnAuth) {
        return response;
    }

    const newToken = await refreshAccessToken();
    if (!newToken) {
        await logoutUser();
        return response;
    }

    const retryHeaders = new Headers(options.headers || {});
    retryHeaders.set('Authorization', `Bearer ${newToken}`);

    return fetch(url, {
        ...options,
        credentials: options.credentials ?? 'include',
        headers: retryHeaders,
    });
}