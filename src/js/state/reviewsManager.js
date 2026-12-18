import { authFetch } from './authManager.js';
import { renderReviewFormHtml } from '../ui/reviewFormTemplate.js';
import { renderReviewCardHtml } from '../ui/reviewCardTemplate.js';
import { invalidateCatalogCache } from '../api/productsService.js';
import { showToast } from '../utils/toast.js';


const API_BASE_URL = 'http://localhost:5000/api/reviews';

let currentContext = {
    product: null,
    onReviewCreated: null,
};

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

function bindStarRating(container = document.getElementById('star-rating')) {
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
    const response = await fetch(`${API_BASE_URL}/suitcase/${encodeURIComponent(suitcaseId)}`);
    if (!response.ok) {
        throw new Error(`Failed to fetch reviews: ${response.status}`);
    }
    const json = await response.json();

    console.log("review : ", json.data)
    return json.data || { stats: { averageRating: 0, totalReviews: 0 }, reviews: [] };
}

export async function createSuitcaseReview(payload) {
    const response = await authFetch(API_BASE_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || `Failed to create review (${response.status})`);
    }
    return data.data;
}

export async function createReviewReply(parentReviewId, payload) {
    const response = await authFetch(`${API_BASE_URL}/${encodeURIComponent(parentReviewId)}/replies`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || `Failed to create reply (${response.status})`);
    }
    return data.data;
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
    const nameEl = form.querySelector('#reviewerName');
    const emailEl = form.querySelector('#reviewerEmail');
    const rememberCheckbox = form.querySelector('.form__review--checkbox input[type="checkbox"]');
    const submitBtn = form.querySelector('button[type="submit"]');

    const savedProfile = JSON.parse(localStorage.getItem('reviewerProfile') || 'null');
    if (savedProfile) {
        if (nameEl && savedProfile.name) nameEl.value = savedProfile.name;
        if (emailEl && savedProfile.email) emailEl.value = savedProfile.email;
        if (rememberCheckbox) rememberCheckbox.checked = true;
    }

    formContainer.classList.remove('visually-hidden');
    if (toggleBtn) toggleBtn.textContent = 'HIDE FORM';

    if (focusInput) {
        if (textEl) {
            textEl.focus({ preventScroll: true });
        } else {
            if (!formContainer.hasAttribute('tabindex')) {
                formContainer.setAttribute('tabindex', '-1');
            }
            formContainer.focus({ preventScroll: true });
        }
        formContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    let isSubmitting = false;

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (isSubmitting) return;

        const parentId = form.dataset.replyTo || '';
        const replyMode = Boolean(parentId);
        const rating = getSelectedRating(form.querySelector('#star-rating'));
        const comment = textEl?.value.trim() || '';
        const reviewerName = nameEl?.value.trim() || '';
        const reviewerEmail = emailEl?.value.trim() || '';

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

        if (rememberCheckbox?.checked) {
            localStorage.setItem(
                'reviewerProfile',
                JSON.stringify({ name: reviewerName, email: reviewerEmail })
            );
        } else {
            localStorage.removeItem('reviewerProfile');
        }

        isSubmitting = true;
        if (submitBtn) submitBtn.disabled = true;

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
    if (!container || !product?.id) return;

    currentContext.product = product;

    try {
        const { stats, reviews } = await fetchSuitcaseReviews(product.id);
        updateReviewsSummary(stats, product.name);

        if (!reviews.length) {
            container.innerHTML = '<p class="reviews-empty">No reviews yet. Be the first to leave one!</p>';
            mountAndBindForm({ isReply: false, replyToId: '', focusInput: false });
            return;
        }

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

    toggleBtn?.addEventListener('click', (event) => {
        event.preventDefault();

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
        const replyToId = replyBtn.dataset.replyTo || '';
        if (!replyToId) return;

        mountAndBindForm({ isReply: true, replyToId, focusInput: true });
    });
}