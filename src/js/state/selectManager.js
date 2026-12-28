import { escapeHtml } from '../utils/escapeHtml.js';

const isDesktop = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (min-width: 1025px)'
);

let outsideClickBound = false;

function bindOutsideClickOnce() {
    if (outsideClickBound) return;
    outsideClickBound = true;

    document.addEventListener('click', () => {
        document.querySelectorAll('.form__sorting').forEach(el => {
            el.classList.remove('is-open');
            const trigger = el.querySelector('.form__sorting-current');
            trigger?.setAttribute('aria-expanded', 'false');
        });
    });
}

export function initCustomSelect(containerId, options, defaultText, onSelect = null, clickOnly = false) {
    bindOutsideClickOnce();

    const dropdownList = document.getElementById(containerId);
    if (!dropdownList) return;

    const customSelectWrapper = dropdownList.closest('.form__sorting');
    if (!customSelectWrapper) return;

    const currentBlock = customSelectWrapper.querySelector('.form__sorting-current');
    const valueSpan = customSelectWrapper.querySelector('.form__sorting-value');
    if (!currentBlock || !valueSpan) return;

    let closeTimeout;
    let activeIndex = -1;

    valueSpan.textContent = defaultText || 'Choose option';
    valueSpan.setAttribute('data-value', '');

    currentBlock.setAttribute('role', 'combobox');
    currentBlock.setAttribute('tabindex', '0');
    currentBlock.setAttribute('aria-haspopup', 'listbox');
    currentBlock.setAttribute('aria-expanded', 'false');
    currentBlock.setAttribute('aria-controls', containerId);

    dropdownList.setAttribute('role', 'listbox');

    const hasOptions = Array.isArray(options) && options.length > 0;

    if (hasOptions) {
        dropdownList.innerHTML = options
            .map((opt, idx) => {
                const val = escapeHtml(typeof opt === 'object' ? opt.value : opt);
                const text = escapeHtml(typeof opt === 'object' ? opt.label : opt);
                return `<li class="form__sorting-item" role="option" tabindex="-1" aria-selected="false" data-index="${idx}" data-value="${val}">${text}</li>`;
            })
            .join('');
    } else {
        dropdownList.innerHTML = `<li class="form__sorting-item" role="option" aria-disabled="true" aria-selected="false" data-value="" style="pointer-events:none;color:#888;">No options available</li>`;
    }

    const selectableItems = Array.from(
        dropdownList.querySelectorAll('.form__sorting-item:not([aria-disabled="true"])')
    );

    function setActiveItem(index, { focus = false } = {}) {
        if (!selectableItems.length) return;

        const clamped = ((index % selectableItems.length) + selectableItems.length) % selectableItems.length;
        activeIndex = clamped;

        selectableItems.forEach((item, i) => {
            const isActive = i === activeIndex;
            item.classList.toggle('is-focused', isActive);
            item.setAttribute('tabindex', isActive ? '0' : '-1');
        });

        if (focus) {
            selectableItems[activeIndex].focus();
        }
    }

    function syncSelectedAria(selectedValue) {
        selectableItems.forEach((item, i) => {
            const isSelected = item.dataset.value === selectedValue;
            item.setAttribute('aria-selected', String(isSelected));
            if (isSelected) {
                activeIndex = i;
            }
        });
    }

    function openSelect({ focusItem = false } = {}) {
        clearTimeout(closeTimeout);
        document.querySelectorAll('.form__sorting').forEach(el => {
            if (el !== customSelectWrapper) {
                el.classList.remove('is-open');
                el.querySelector('.form__sorting-current')?.setAttribute('aria-expanded', 'false');
            }
        });

        customSelectWrapper.classList.add('is-open');
        currentBlock.setAttribute('aria-expanded', 'true');

        if (selectableItems.length > 0) {
            const initialIndex = activeIndex >= 0 ? activeIndex : 0;
            setActiveItem(initialIndex, { focus: focusItem });
        }
    }

    function closeSelect({ returnFocus = false } = {}) {
        clearTimeout(closeTimeout);
        customSelectWrapper.classList.remove('is-open');
        currentBlock.setAttribute('aria-expanded', 'false');

        if (returnFocus) {
            currentBlock.focus();
        }
    }

    function scheduleClose() {
        clearTimeout(closeTimeout);
        closeTimeout = setTimeout(() => closeSelect(), 200);
    }

    function selectItem(item, { returnFocus = false } = {}) {
        const text = item.textContent.trim();
        const value = item.dataset.value;

        if (!value) return;

        valueSpan.textContent = text;
        valueSpan.setAttribute('data-value', value);
        syncSelectedAria(value);

        closeSelect({ returnFocus });

        if (onSelect) {
            onSelect(value);
        }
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

    currentBlock.addEventListener('keydown', (e) => {
        const isOpen = customSelectWrapper.classList.contains('is-open');

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                if (!isOpen) {
                    openSelect({ focusItem: true });
                } else {
                    setActiveItem(activeIndex + 1, { focus: true });
                }
                break;
            case 'ArrowUp':
                e.preventDefault();
                if (!isOpen) {
                    openSelect({ focusItem: true });
                } else {
                    setActiveItem(activeIndex - 1, { focus: true });
                }
                break;
            case 'Enter':
            case ' ':
                e.preventDefault();
                if (isOpen) {
                    closeSelect({ returnFocus: true });
                } else {
                    openSelect({ focusItem: true });
                }
                break;
            case 'Escape':
                if (isOpen) {
                    e.preventDefault();
                    closeSelect({ returnFocus: true });
                }
                break;
            default:
                break;
        }
    });

    selectableItems.forEach((item, idx) => {
        item.addEventListener('click', (e) => {
            e.stopPropagation();
            activeIndex = idx;
            selectItem(item);
        });

        item.addEventListener('keydown', (e) => {
            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault();
                    setActiveItem(idx + 1, { focus: true });
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    setActiveItem(idx - 1, { focus: true });
                    break;
                case 'Home':
                    e.preventDefault();
                    setActiveItem(0, { focus: true });
                    break;
                case 'End':
                    e.preventDefault();
                    setActiveItem(selectableItems.length - 1, { focus: true });
                    break;
                case 'Enter':
                case ' ':
                    e.preventDefault();
                    selectItem(item, { returnFocus: true });
                    break;
                case 'Escape':
                    e.preventDefault();
                    closeSelect({ returnFocus: true });
                    break;
                default:
                    break;
            }
        });
    });

    isDesktop.addEventListener('change', () => {
        closeSelect();
    });
}