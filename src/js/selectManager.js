export function initCustomSelect(containerId, options, defaultText = 'Choose option', onSelect) {
    const dropdownList = document.getElementById(containerId);
    if (!dropdownList) return;

    const customSelectWrapper = dropdownList.closest('.form__sorting');
    if (!customSelectWrapper) return;

    const currentBlock = customSelectWrapper.querySelector('.form__sorting-current');
    const valueSpan = customSelectWrapper.querySelector('.form__sorting-value');

    valueSpan.textContent = defaultText;
    valueSpan.setAttribute('data-value', '');

    if (options && options.length > 0) {
        dropdownList.innerHTML = options
            .map(opt => {
                const val = typeof opt === 'object' ? opt.value : opt;
                const text = typeof opt === 'object' ? opt.label : opt;
                return `<li class="form__sorting-item" data-value="${val}">${text}</li>`;
            })
            .join('');
    } else {
        dropdownList.innerHTML = `<li class="form__sorting-item" data-value="" style="pointer-events: none; color: #888;">No options available</li>`;
    }

    const items = dropdownList.querySelectorAll('.form__sorting-item');

    currentBlock.addEventListener('click', (e) => {
        e.stopPropagation();

        document.querySelectorAll('.form__sorting').forEach(el => {
            if (el !== customSelectWrapper) el.classList.remove('is-open');
        });

        customSelectWrapper.classList.toggle('is-open');
    });

    items.forEach(item => {
        item.addEventListener('click', () => {
            const text = item.textContent;
            const value = item.dataset.value;

            if (!value) return;

            valueSpan.textContent = text;
            valueSpan.setAttribute('data-value', value);

            customSelectWrapper.classList.remove('is-open');

            if (onSelect) {
                onSelect(value);
            }
        });
    });
}

document.addEventListener('click', () => {
    document.querySelectorAll('.form__sorting').forEach(el => {
        el.classList.remove('is-open');
    });
});