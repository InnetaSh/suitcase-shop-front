function escapeHtml(value = '') {
    return String(value)
        .replace(/&/g, '&')
        .replace(/</g, '<')
        .replace(/>/g, '>')
        .replace(/"/g, '"')
        .replace(/'/g, "'");
}

export function renderReviewFormHtml({ isReply = false, replyToId = '' } = {}) {
    const safeReplyToId = escapeHtml(replyToId || '');
    const ratingHiddenClass = isReply ? ' visually-hidden' : '';
    const submitLabel = isReply ? 'SEND REPLY' : 'ADD REVIEW';

    return `
    <div class="reviews-section__form-container">
        <h3 class="reviews-section__title">Add Review
            <span class="add-review__subtitle">(Your email address won't be shared with anybody.
                Required
                fields have the symbol) <span>*</span></span>
        </h3>
        <form class="form form__review" data-mode="${isReply ? 'reply' : 'review'}" data-reply-to="${safeReplyToId}">
            <div class="add-review-container__rating-field${ratingHiddenClass}">
                <span class="form__label--black-s add-review-container__title">RATE PRODUCT</span>
                <div class="star-rating" id="star-rating">
                    <label class="btn--checkbox-star star-rating__item" data-value="1" for="star-1"
                        aria-label="1 star">
                        <input type="checkbox" id="star-1" aria-label="1 star">
                        <span class="checkbox-custom-star"></span>
                        <span class="visually-hidden">1 star</span>
                    </label>
                    <label class="btn--checkbox-star star-rating__item" data-value="2" for="star-2"
                        aria-label="2 stars">
                        <input type="checkbox" id="star-2" aria-label="2 stars">
                        <span class="checkbox-custom-star"></span>
                        <span class="visually-hidden">2 stars</span>
                    </label>
                    <label class="btn--checkbox-star star-rating__item" data-value="3" for="star-3"
                        aria-label="3 stars">
                        <input type="checkbox" id="star-3" aria-label="3 stars">
                        <span class="checkbox-custom-star"></span>
                        <span class="visually-hidden">3 stars</span>
                    </label>
                    <label class="btn--checkbox-star star-rating__item" data-value="4" for="star-4"
                        aria-label="4 stars">
                        <input type="checkbox" id="star-4" aria-label="4 stars">
                        <span class="checkbox-custom-star"></span>
                        <span class="visually-hidden">4 stars</span>
                    </label>
                    <label class="btn--checkbox-star star-rating__item" data-value="5" for="star-5"
                        aria-label="5 stars">
                        <input type="checkbox" id="star-5" aria-label="5 stars">
                        <span class="checkbox-custom-star"></span>
                        <span class="visually-hidden">5 stars</span>
                    </label>
                </div>
            </div>

            <div class="form__field form__review--field">
                <textarea class="form__textarea form__input--pink" id="reviewText" placeholder=" "
                    required></textarea>
                <label for="reviewText" class="form__field-placeholder">Your Review</label>
            </div>

            <div class="add-review-container__form-row">
                <div class="form__field">
                    <input type="text" class="form__input form__input--pink" id="reviewerName"
                        placeholder=" " required>
                    <label for="reviewerName" class="form__field-placeholder">Your Name</label>
                </div>
                <div class="form__field">
                    <input type="email" class="form__input form__input--pink" id="reviewerEmail"
                        placeholder=" " required>
                    <label for="reviewerEmail" class="form__field-placeholder">Your Email</label>
                </div>
            </div>

            <label class="btn--checkbox form__review--checkbox">
                <input type="checkbox">
                <span class="checkbox-custom"></span>
                <span class="remember-text">Save my name, email, and website in this browser for
                    when I leave another comment.</span>
            </label>

            <div class="form__review--btn">
             <button type="submit" class="btn btn__primary btn--width-full btn--text-xs btn--height-xs">${submitLabel}</button>
            </div>
        </form>
    </div>
    `;
}