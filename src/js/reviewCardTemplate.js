function escapeHtml(value = '') {
    return String(value)
        .replace(/&/g, '&')
        .replace(/</g, '<')
        .replace(/>/g, '>')
        .replace(/"/g, '"')
        .replace(/'/g, "'");
}

function renderStarsHtml(rating = 0) {
    const starActive = '../assets/icons/ui/star.svg';
    const starEmpty = '../assets/icons/ui/star-empty.svg';
    const safeRating = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));

    let html = '';
    for (let i = 1; i <= 5; i++) {
        const src = i <= safeRating ? starActive : starEmpty;
        html += `<img src="${src}" alt="" class="review-card__star">`;
    }
    return html;
}

function formatReviewDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });
}

export function renderReviewCardHtml(review, { isReply = false } = {}) {
    const reviewId = escapeHtml(review?._id || '');
    const userName = escapeHtml(review?.userName || (isReply ? 'Store' : 'Anonymous'));
    const comment = escapeHtml(review?.comment || '');
    const formattedDate = formatReviewDate(review?.createdAt);
    const hasRating = !isReply && review?.rating !== undefined && review?.rating !== null;
    const starsHtml = hasRating ? renderStarsHtml(review.rating) : '';

    const replies = Array.isArray(review?.replies) ? review.replies : [];
    console.log('review:', review);
    const repliesHtml =
        replies.length > 0
            ? `
                <div class="review-card__replies">
                    ${replies.map((reply) => renderReviewCardHtml(reply, { isReply: true })).join('')}
                </div>
            `
            : '';

    const cardModifierClass = isReply ? ' review-card--reply' : '';
    const nameTag = isReply ? 'h5' : 'h4';

    return `
        <div class="review-card${cardModifierClass}" data-review-id="${reviewId}">
            <div class="review-card__info">
                <div class="review-card__header">
                    <div class="review-card__avatar">
                        <img src="/assets/icons/ui/user-review.svg" alt="${userName}" class="review-card__avatar">
                    </div>
                    <div class="review-card__header-data">
                        <div class="review-card__meta">
                            <${nameTag} class="review-card__name">${userName}</${nameTag}>
                            ${
                                formattedDate
                                    ? `<div>
                                    <span class="review-card__date review-card__slash">(</span>
                                    <span class="review-card__date">${escapeHtml(formattedDate)}</span>
                                    <span class="review-card__date review-card__slash">)</span></div>`
                                    : ''
                            }
                        </div>
                        ${
                            hasRating
                                ? `
                                    <div class="review-card__rating">
                                        <div class="review-card__stars">${starsHtml}</div>
                                    </div>
                                `
                                : ''
                        }
                    </div>
                </div>
                <p class="review-card__text">${comment}</p>
                <div class="review-card__actions">
                    <button
                        type="button"
                        class="btn btn__secondary btn--text-xs review-card__reply-btn"
                        data-reply-to="${reviewId}"
                    >
                        REPLY
                    </button>
                </div>
                ${repliesHtml}
            </div>
        </div>
    `;
}