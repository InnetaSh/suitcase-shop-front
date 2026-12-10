import { initAuth } from './authManager.js';

document.addEventListener('DOMContentLoaded', () => {
    updateCartCounter();
    // initAuthModal();
    // initPasswordToggle();
    // initBurgerMenu();
    // initFilterMenu();
    initAuth();
    initBurgerMenu();
    initFilterMenu();
});

// function openModal() {
//     const modal = document.getElementById('authModal');
//     const nav = document.querySelector('.header__nav');
//     const burger = document.querySelector('.header__burger');

//     if (!modal) return;

//     modal.classList.add('is-open');
//     document.body.style.overflow = 'hidden';

//     if (nav) nav.classList.remove('is-open');
//     if (burger) burger.classList.remove('is-active');
// }

// function closeModal() {
//     const modal = document.getElementById('authModal');
//     if (!modal) return;

//     modal.classList.remove('is-open');
//     document.body.style.overflow = '';

//     const form = modal.querySelector('form');
//     if (form) {
//         form.reset();
//     }

//     const passwordInput = modal.querySelector('#password');
//     if (passwordInput) {
//         passwordInput.type = 'password';
//     }
// }

// function changeLoginModal() {
//     const form = document.querySelector('.form__login');
//     const nameInput = document.getElementById('name');
//     const confirmInput = document.getElementById('confirm-password');

//     const nameField = nameInput.closest('.form__field');
//     const confirmField = confirmInput.closest('.form__field');

//     const switchBtn = document.getElementById('register-link');
//     const switchText = document.getElementById('auth-switch-text');
//     const submitBtn = form.querySelector('button[type="submit"]');

//     let isRegisterMode = false;

//     nameField.classList.add('visually-hidden');
//     confirmField.classList.add('visually-hidden');
//     nameInput.required = false;
//     confirmInput.required = false;

//     switchBtn.addEventListener('click', () => {
//         isRegisterMode = !isRegisterMode;

//         nameField.classList.toggle('visually-hidden', !isRegisterMode);
//         confirmField.classList.toggle('visually-hidden', !isRegisterMode);

//         nameInput.required = isRegisterMode;
//         confirmInput.required = isRegisterMode;

//         switchText.textContent = isRegisterMode ? 'Already have an account?' : "Don't have an account?";
//         switchBtn.textContent = isRegisterMode ? 'Log in' : 'Sign up';
//         submitBtn.textContent = isRegisterMode ? 'SIGN UP' : 'LOG IN';
//     });
// }

function updateCartCounter() {
    const cartCountElement = document.querySelector('.cart-count');
    if (!cartCountElement) return;

    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const totalCount = cart.length;

    cartCountElement.textContent = totalCount;

    if (totalCount === 0) {
        cartCountElement.style.display = 'none';
    } else {
        cartCountElement.style.display = '';
    }
}

// function initAuthModal() {
//     const openBtns = document.querySelectorAll('.auth-modal-open');
//     const modal = document.getElementById('authModal');

//     if (!modal) return;

//     const closeBtn = modal.querySelector('.auth-modal__close');
//     const overlay = modal.querySelector('.auth-modal__overlay');
//     const form = modal.querySelector('form');

//     openBtns.forEach(btn => {
//         btn.addEventListener('click', (event) => {
//             event.preventDefault();
//             openModal();
//             changeLoginModal();
//         });
//     });

//     if (closeBtn) {
//         closeBtn.addEventListener('click', closeModal);
//     }

//     if (overlay) {
//         overlay.addEventListener('click', closeModal);
//     }

//     window.addEventListener('keydown', (event) => {
//         if (event.key === 'Escape' && modal.classList.contains('is-open')) {
//             closeModal();
//         }
//     });

//     if (form) {
//         form.addEventListener('submit', async (event) => {
//             event.preventDefault();

//             const emailInput = form.querySelector('#email');
//             const passwordInput = form.querySelector('#password');

//             if (!emailInput || !passwordInput) return;

//             const emailValue = emailInput.value.trim();
//             const passwordValue = passwordInput.value;

//             const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

//             if (!emailRegex.test(emailValue)) {
//                 alert('Email field must follow a valid RegEx format!');
//                 emailInput.focus();
//                 return;
//             }

//             try {
//                 const response = await fetch('https://jsonplaceholder.typicode.com/posts', {
//                     method: 'POST',
//                     headers: {
//                         'Content-Type': 'application/json; charset=UTF-8',
//                     },
//                     body: JSON.stringify({
//                         email: emailValue,
//                         password: passwordValue
//                     })
//                 });

//                 if (response.ok) {
//                     const result = await response.json();
//                     console.log('Successfully sent:', result);
//                     alert('Successful login!');
//                     closeModal();
//                 } else {
//                     alert('Server error. Please try again later.');
//                 }
//             } catch (error) {
//                 console.error('Network error:', error);
//                 alert('An error occurred while sending the request.');
//             }
//         });
//     }
// }

// function initPasswordToggle() {
//     const modal = document.getElementById('authModal');

//     if (!modal) return;

//     const passwordToggleBtn = modal.querySelector('.password-wrapper .form__btn');
//     const passwordInput = modal.querySelector('#password');

//     if (!passwordToggleBtn || !passwordInput) return;

//     passwordToggleBtn.addEventListener('click', () => {
//         const isPassword = passwordInput.type === 'password';
//         passwordInput.type = isPassword ? 'text' : 'password';
//     });
// }

function initBurgerMenu() {
    const burger = document.querySelector('.header__burger');
    const nav = document.querySelector('.header__nav');

    if (!burger || !nav) return;

    burger.addEventListener('click', () => {
        burger.classList.toggle('is-active');
        nav.classList.toggle('is-open');
    });
}

let closeTimeout;

const isDesktop = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (min-width: 1025px)'
);

function initFilterMenu() {
    const btn = document.getElementById('catalog__btn');
    const search = document.getElementById('search__container');
    const nav = document.querySelector('.header__nav');
    const burger = document.querySelector('.header__burger');

    const hideBtn = document.getElementById('toggle-filters');

    if (!btn || !search) return;

    btn.addEventListener('mouseenter', () => {
        if (isDesktop.matches) openFilters(btn, search);
    });

    btn.addEventListener('mouseleave', () => {
        if (isDesktop.matches) scheduleCloseFilters(btn, search);
    });

    search.addEventListener('mouseenter', () => {
        if (isDesktop.matches) clearTimeout(closeTimeout);
    });

    search.addEventListener('mouseleave', () => {
        if (isDesktop.matches) scheduleCloseFilters(btn, search);
    });

    btn.addEventListener('click', (event) => {
        if (isDesktop.matches) return;

        event.preventDefault();

        nav?.classList.toggle('is-open');
        burger?.classList.toggle('is-active');

        if (search.classList.contains('is-open')) {
            closeFilters(btn, search);
        } else {
            openFilters(btn, search);
        }
    });

    hideBtn?.addEventListener('click', () => {
        closeFilters(btn, search);
    });

    document.addEventListener('click', (event) => {
        if (isDesktop.matches) return;

        if (
            !search.contains(event.target) &&
            !btn.contains(event.target)
        ) {
            closeFilters(btn, search);
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeFilters(btn, search);
        }
    });

    isDesktop.addEventListener('change', () => {
        closeFilters(btn, search);
    });

}

function openFilters(btn, search) {
    clearTimeout(closeTimeout);

    search.classList.add('is-open');
    btn.classList.add('is-active');
    btn.setAttribute('aria-expanded', 'true');
}

function closeFilters(btn, search) {
    clearTimeout(closeTimeout);

    search.classList.remove('is-open');
    btn.classList.remove('is-active');
    btn.setAttribute('aria-expanded', 'false');
}

function scheduleCloseFilters(btn, search) {
    clearTimeout(closeTimeout);

    closeTimeout = setTimeout(() => {
        closeFilters(btn, search);
    }, 200);
}
