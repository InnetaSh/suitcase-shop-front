import { apiFetch, authFetch, parseJsonResponse } from '../api/httpClient.js';
import { invalidateCatalogCache } from '../api/productsService.js';

import { renderReviewFormHtml } from '../ui/reviewFormTemplate.js';
import { renderReviewCardHtml } from '../ui/reviewCardTemplate.js';

import { isAuthenticated, openLoginModal } from '../state/authManager.js';
import { showToast } from '../utils/toast.js';

let currentContext = {
    product: null,
    onReviewCreated: null,
};

let isAuthListenerBound = false;

function syncReviewAuthState() {
    const formContainer = document.getElementById('addForm');
    if (!formContainer || !currentContext.product?.id) return;

    const hasPrompt = Boolean(formContainer.querySelector('.reviews-auth-prompt'));
    const hasForm = Boolean(formContainer.querySelector('.form__review'));
    const authed = isAuthenticated();

    if (authed && hasPrompt) {
        mountAndBindForm({ isReply: false, replyToId: '', focusInput: false });
        return;
    }

    if (!authed && hasForm) {
        const reviewsList = document.getElementById('reviewTemplate');
        const hasReviews = Boolean(reviewsList?.querySelector('.review-card'));
        if (!hasReviews) {
            renderAuthPromptInForm();
        }
    }
}

function renderAuthPromptInForm() {
    const formContainer = document.getElementById('addForm');
    const toggleBtn = document.getElementById('show-form');
    if (!formContainer) return;

    formContainer.innerHTML = `
        <div class="reviews-auth-prompt">
            <p class="reviews-auth-prompt__text">
                Please sign in to leave the first review.
            </p>
            <button type="button" class="btn btn__primary btn--height-xs js-review-signin-btn">
                Sign in
            </button>
        </div>
    `;

    formContainer
        .querySelector('.js-review-signin-btn')
        ?.addEventListener('click', () => {
            openLoginModal();
        });

    formContainer.classList.remove('visually-hidden');
    if (toggleBtn) toggleBtn.textContent = 'ADD REVIEW';
}

function getSelectedRating(container = document.getElementById('star-rating')) {
    if (!container) return 0;
    const checkedItems = container.querySelectorAll('.star-rating__item input[type="checkbox"]:checked');
    let maxRating = 0;

    checkedItems.forEach((input) => {
        const val = Number(input.closest('.star-rating__item')?.dataset.value || 0);
        if (val > maxRating) {
            maxRating = val;
        }
    });

    return maxRating;
}

function resetStarRating(container = document.getElementById('star-rating')) {
    if (!container) return;
    container.querySelectorAll('.star-rating__item input[type="checkbox"]').forEach((input) => {
        input.checked = false;
    });
}

export function bindStarRating(container = document.getElementById('star-rating')) {
    if (!container) return;
    const stars = container.querySelectorAll('.star-rating__item');

    stars.forEach((star) => {
        star.addEventListener('change', () => {
            const selectedValue = Number(star.dataset.value);
            stars.forEach((item) => {
                const value = Number(item.dataset.value);
                const checkbox = item.querySelector('input[type="checkbox"]');
                if (checkbox) {
                    checkbox.checked = value <= selectedValue;
                }
            });
        });
    });
}

function updateReviewsSummary(stats, productName) {
    const reviewsCountEl = document.getElementById('product-reviews-count');
    const tabReviewsCountEl = document.getElementById('reviews-count');
    const reviewsHeader = document.getElementById('reviews-header');
    const addForm = document.getElementById('addForm');
    const total = stats?.totalReviews ?? 0;

    if (reviewsCountEl) {
        reviewsCountEl.textContent = `(${total} Clients Review)`;
    }

    if (tabReviewsCountEl) {
        if (total > 0) {
            reviewsHeader?.classList.remove('visually-hidden');
            tabReviewsCountEl.textContent = `${total} review${total === 1 ? '' : 's'} for ${productName || 'product'}`;
            addForm?.classList.add('visually-hidden');
        } else {
            reviewsHeader?.classList.add('visually-hidden');
        }
    }
}

export async function fetchSuitcaseReviews(suitcaseId) {
    const response = await apiFetch(
        `/reviews/suitcase/${encodeURIComponent(suitcaseId)}`
    );
    const json = await parseJsonResponse(response);

    return json.data || { stats: { averageRating: 0, totalReviews: 0 }, reviews: [] };
}

export async function createSuitcaseReview(payload) {
    const response = await authFetch('/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const json = await parseJsonResponse(response);
    return json.data;
}

export async function createReviewReply(parentReviewId, payload) {
    const response = await authFetch(
        `/reviews/${encodeURIComponent(parentReviewId)}/replies`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        }
    );
    const json = await parseJsonResponse(response);
    return json.data;
}

function mountAndBindForm({ isReply = false, replyToId = '', focusInput = true } = {}) {
    const formContainer = document.getElementById('addForm');
    const toggleBtn = document.getElementById('show-form');
    const { product, onReviewCreated } = currentContext;

    if (!formContainer || !product?.id) return;

    formContainer.innerHTML = renderReviewFormHtml({ isReply, replyToId });

    const form = formContainer.querySelector('.form__review');
    if (!form) return;

    bindStarRating(form.querySelector('#star-rating'));

    const textEl = form.querySelector('#reviewText');
    const submitBtn = form.querySelector('button[type="submit"]');

    formContainer.classList.remove('visually-hidden');
    if (toggleBtn) toggleBtn.textContent = 'HIDE FORM';

    if (focusInput) {
        if (textEl) {
            const target = submitBtn || textEl || formContainer;

            if (target === formContainer && !formContainer.hasAttribute('tabindex')) {
                formContainer.setAttribute('tabindex', '-1');
            }

            requestAnimationFrame(() => {
                target.focus({ preventScroll: true });
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                    inline: 'nearest',
                });
            });
        } else {
            if (!formContainer.hasAttribute('tabindex')) {
                formContainer.setAttribute('tabindex', '-1');
            }
            formContainer.focus({ preventScroll: true });
        }
    }
    
    let isSubmitting = false;

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (!isAuthenticated()) {
            showToast('Please sign in to submit your review.', 'info');
            openLoginModal();
            return;
        }

        if (isSubmitting) return;

        const parentId = form.dataset.replyTo || '';
        const replyMode = Boolean(parentId);
        const rating = getSelectedRating(form.querySelector('#star-rating'));
        const comment = textEl?.value.trim() || '';

        if (!replyMode && !rating) {
            showToast('Please select a star rating.', 'error');
            return;
        }
        if (!comment) {
            showToast(
                replyMode ? 'Please write your reply.' : 'Please write your review.',
                'error'
            );
            return;
        }

        isSubmitting = true;

        try {
            if (submitBtn) submitBtn.disabled = true;

            if (replyMode) {
                await createReviewReply(parentId, { comment });
            } else {
                await createSuitcaseReview({
                    suitcaseId: product.id,
                    rating,
                    comment,
                });
                invalidateCatalogCache();
            }

            if (textEl) textEl.value = '';
            resetStarRating(form.querySelector('#star-rating'));
            formContainer.classList.add('visually-hidden');
            if (toggleBtn) toggleBtn.textContent = 'ADD REVIEW';

            showToast(replyMode ? 'Reply posted.' : 'Review submitted.', 'success');
            await loadAndRenderReviews(product);
            if (typeof onReviewCreated === 'function') {
                await onReviewCreated();
            }
        } catch (error) {
            console.error('Error submitting review:', error);
            showToast(error.message || 'Unable to submit review.', 'error');
        } finally {
            isSubmitting = false;
            if (submitBtn) submitBtn.disabled = false;
        }
    });
}

export async function loadAndRenderReviews(product) {
    const container = document.getElementById('reviewTemplate');
    const emptyReview = document.getElementById('emptyReview');
    if (!container || !product?.id) return;

    currentContext.product = product;

    try {
        const { stats, reviews } = await fetchSuitcaseReviews(product.id);
        updateReviewsSummary(stats, product.name);

        if (!reviews.length) {
            emptyReview?.classList.remove('visually-hidden');

            if (isAuthenticated()) {
                mountAndBindForm({ isReply: false, replyToId: '', focusInput: true });
            } else {
                renderAuthPromptInForm();
            }
            return;
        }
        emptyReview?.classList.add('visually-hidden');
        container.innerHTML = reviews.map((review) => renderReviewCardHtml(review)).join('');
    } catch (error) {
        console.error('Error loading reviews:', error);
        container.innerHTML = '<p class="reviews-error">Could not load reviews right now.</p>';
        showToast('Could not load reviews right now.', 'error');
    }
}

export function initReviewForm(product, onReviewCreated) {
    const formContainer = document.getElementById('addForm');
    const toggleBtn = document.getElementById('show-form');
    const reviewsList = document.getElementById('reviewTemplate');
    if (!formContainer || !product?.id) return;

    currentContext = {
        product,
        onReviewCreated,
    };

    if (!isAuthListenerBound) {
        isAuthListenerBound = true;
        window.addEventListener('auth:changed', syncReviewAuthState);
    }

    toggleBtn?.addEventListener('click', (event) => {
        event.preventDefault();

        if (!isAuthenticated()) {
            showToast('Please sign in to leave a review.', 'info');
            openLoginModal();
            return;
        }

        const isHidden = formContainer.classList.contains('visually-hidden');
        const currentForm = formContainer.querySelector('.form__review');
        const isCurrentlyReply = Boolean(currentForm?.dataset.replyTo);

        if (isHidden || isCurrentlyReply) {
            mountAndBindForm({ isReply: false, replyToId: '', focusInput: true });
        } else {
            formContainer.classList.add('visually-hidden');
            toggleBtn.textContent = 'ADD REVIEW';
        }
    });

    reviewsList?.addEventListener('click', (event) => {
        const replyBtn = event.target.closest('.review-card__reply-btn');
        if (!replyBtn) return;

        event.preventDefault();

        if (!isAuthenticated()) {
            showToast('Please sign in to reply to a review.', 'info');
            openLoginModal();
            return;
        }

        const replyToId = replyBtn.dataset.replyTo || '';
        if (!replyToId) return;

        mountAndBindForm({ isReply: true, replyToId, focusInput: true });
    });
}
