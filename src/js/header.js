document.addEventListener('DOMContentLoaded', () => {
    initAuthModal();
    initPasswordToggle();
    initBurgerMenu();
});


function initAuthModal() {
    const openBtn = document.querySelector('.auth-modal-open');
    const modal = document.getElementById('authModal');

    if (!modal) return;

    const closeBtn = modal.querySelector('.auth-modal__close');
    const overlay = modal.querySelector('.auth-modal__overlay');
    const form = modal.querySelector('form');

    function openModal() {
        modal.classList.add('is-open');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modal.classList.remove('is-open');
        document.body.style.overflow = '';

        if (form) {
            form.reset();
        }

        const passwordInput = modal.querySelector('#password');

        if (passwordInput) {
            passwordInput.type = 'password';
        }
    }

    if (openBtn) {
        openBtn.addEventListener('click', (event) => {
            event.preventDefault();
            openModal();
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }

    if (overlay) {
        overlay.addEventListener('click', closeModal);
    }

    window.addEventListener('keydown', (event) => {
        if (
            event.key === 'Escape' &&
            modal.classList.contains('is-open')
        ) {
            closeModal();
        }
    });
}


function initPasswordToggle() {
    const modal = document.getElementById('authModal');

    if (!modal) return;

    const passwordToggleBtn = modal.querySelector('.password-wrapper .form__btn');
    const passwordInput = modal.querySelector('#password');

    if (!passwordToggleBtn || !passwordInput) return;

    passwordToggleBtn.addEventListener('click', () => {
        const isPassword = passwordInput.type === 'password';

        passwordInput.type = isPassword ? 'text' : 'password';
    });
}


function initBurgerMenu() {
    const burger = document.querySelector('.header__burger');
    const nav = document.querySelector('.header__nav');

    if (!burger || !nav) return;

    burger.addEventListener('click', () => {
        burger.classList.toggle('is-active');
        nav.classList.toggle('is-open');
    });
}