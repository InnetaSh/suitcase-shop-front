
import { escapeHtml } from '../utils/escapeHtml.js';

const isDesktop = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (min-width: 1025px)'
);

export function initCustomSelect(containerId, options, defaultText, onSelect = null, clickOnly = false) {
    const dropdownList = document.getElementById(containerId);
    if (!dropdownList) return;

    const customSelectWrapper = dropdownList.closest('.form__sorting');
    if (!customSelectWrapper) return;

    const currentBlock = customSelectWrapper.querySelector('.form__sorting-current');
    const valueSpan    = customSelectWrapper.querySelector('.form__sorting-value');

    let closeTimeout;

    valueSpan.textContent = defaultText || 'Choose option';
    valueSpan.setAttribute('data-value', '');

    if (options && options.length > 0) {
        dropdownList.innerHTML = options
            .map(opt => {
                const val  = escapeHtml(typeof opt === 'object' ? opt.value : opt);
                const text = escapeHtml(typeof opt === 'object' ? opt.label : opt);
                return `<li class="form__sorting-item" data-value="${val}">${text}</li>`;
            })
            .join('');
    } else {
        dropdownList.innerHTML = `<li class="form__sorting-item" data-value="" style="pointer-events:none;color:#888;">No options available</li>`;
    }

    const items = dropdownList.querySelectorAll('.form__sorting-item');

    function openSelect() {
        clearTimeout(closeTimeout);
        document.querySelectorAll('.form__sorting').forEach(el => {
            if (el !== customSelectWrapper) el.classList.remove('is-open');
        });
        customSelectWrapper.classList.add('is-open');
    }

    function closeSelect() {
        clearTimeout(closeTimeout);
        customSelectWrapper.classList.remove('is-open');
    }

    function scheduleClose() {
        clearTimeout(closeTimeout);
        closeTimeout = setTimeout(closeSelect, 200);
    }

    currentBlock.addEventListener('mouseenter', () => {
        if (clickOnly || !isDesktop.matches) return;
        openSelect();
    });

    currentBlock.addEventListener('mouseleave', () => {
        if (clickOnly || !isDesktop.matches) return;
        scheduleClose();
    });

    dropdownList.addEventListener('mouseenter', () => {
        if (clickOnly || !isDesktop.matches) return;
        clearTimeout(closeTimeout);
    });

    dropdownList.addEventListener('mouseleave', () => {
        if (clickOnly || !isDesktop.matches) return;
        scheduleClose();
    });

    currentBlock.addEventListener('click', (e) => {
        if (!clickOnly && isDesktop.matches) return;
        e.stopPropagation();
        customSelectWrapper.classList.contains('is-open') ? closeSelect() : openSelect();
    });

    items.forEach(item => {
        item.addEventListener('click', () => {
            const text  = item.textContent.trim();
            const value = item.dataset.value;

            if (!value) return;

            valueSpan.textContent = text;
            valueSpan.setAttribute('data-value', value);

            closeSelect();

            if (onSelect) {
                onSelect(value);
            }
        });
    });

    isDesktop.addEventListener('change', () => {
        closeSelect();
    });
}

document.addEventListener('click', () => {
    document.querySelectorAll('.form__sorting').forEach(el => {
        el.classList.remove('is-open');
    });
});
