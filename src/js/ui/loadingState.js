import { escapeHtml } from '../utils/escapeHtml.js';

export function showSpinner(container, message = 'Loading...') {
    if (!container) return;
    container.setAttribute('aria-busy', 'true');
    container.innerHTML = `
        <div class="ui-loading" role="status" aria-live="polite">
            <span class="ui-spinner" aria-hidden="true"></span>
            <span class="ui-loading__text">${escapeHtml(message)}</span>
        </div>
    `;
}

export function showSkeletonGrid(container, count = 4, cardClass = 'skeleton-card') {
    if (!container) return;
    container.setAttribute('aria-busy', 'true');
    container.innerHTML = Array.from({ length: count }, () => `
        <div class="${escapeHtml(cardClass)}" aria-hidden="true">
            <div class="skeleton-card__media"></div>
            <div class="skeleton-card__line skeleton-card__line--lg"></div>
            <div class="skeleton-card__line skeleton-card__line--sm"></div>
        </div>
    `).join('');
}

export function clearLoadingState(container) {
    if (!container) return;
    container.removeAttribute('aria-busy');
}

export function showEmptyState(container, {
    title = 'Nothing found',
    description = 'Try adjusting your filters or search query.',
    actionLabel = '',
    onAction = null,
} = {}) {
    if (!container) return;
    clearLoadingState(container);

    const buttonHtml = actionLabel
        ? `<button type="button" class="btn ui-empty-state__btn">${escapeHtml(actionLabel)}</button>`
        : '';

    container.innerHTML = `
        <div class="ui-empty-state">
            <h3 class="ui-empty-state__title">${escapeHtml(title)}</h3>
            <p class="ui-empty-state__desc">${escapeHtml(description)}</p>
            ${buttonHtml}
        </div>
    `;

    if (actionLabel && typeof onAction === 'function') {
        container.querySelector('.ui-empty-state__btn')?.addEventListener('click', onAction);
    }
}

export function showLoadError(container, {
    message = 'Failed to load data.',
    retryLabel = 'Try again',
    onRetry = null,
} = {}) {
    if (!container) return;
    clearLoadingState(container);

    const buttonHtml = typeof onRetry === 'function'
        ? `<button type="button" class="btn ui-error-state__btn">${escapeHtml(retryLabel)}</button>`
        : '';

    container.innerHTML = `
        <div class="ui-error-state" role="alert">
            <p class="ui-error-state__text">${escapeHtml(message)}</p>
            ${buttonHtml}
        </div>
    `;

    if (typeof onRetry === 'function') {
        container.querySelector('.ui-error-state__btn')?.addEventListener('click', onRetry);
    }
}