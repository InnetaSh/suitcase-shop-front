import { escapeHtml } from '../utils/escapeHtml.js';
import { formatPhoneForEdit } from '../utils/formatPhoneForEdit.js';

export function renderProfileContact(user = {}, order = [], isEditing = false) {
    const firstOrder = Array.isArray(order) ? order[0] : order;
    const safeName = escapeHtml(user?.fullName || user?.email || 'User');
    const safeFullName = escapeHtml(user?.fullName ?? '');
    const safeEmail = escapeHtml(user?.email ?? '');
    const safeAddress = escapeHtml(user?.shippingAddress ?? firstOrder?.shippingAddress ?? '');
    const safePhone = escapeHtml(user?.phone ?? firstOrder?.phone ?? '');

    if (isEditing) {
        const editPhone = escapeHtml(formatPhoneForEdit(user?.phone ?? firstOrder?.phone ?? ''));

        return `
            <div class="my-profile-card__contact" data-profile-contact>
                <div class="form__field">
                    <label for="profile-full-name" class="form__label--black-sm">Full name</label>
                    <input
                        id="profile-full-name"
                        name="fullName"
                        type="text"
                        class="form__input form__input--pink"
                        data-profile-name-input
                        value="${safeFullName}"
                    />
                </div>
                <div class="form__field">
                    <label for="profile-email" class="form__label--black-sm">Email</label>
                    <input
                        id="profile-email"
                        name="email"
                        type="email"
                        class="form__input form__input--pink"
                        data-profile-email-input
                        value="${safeEmail}"
                    />
                </div>
                <div class="form__field">
                    <label for="profile-address" class="form__label--black-sm">Shipping address</label>
                    <input
                        id="profile-address"
                        name="shippingAddress"
                        type="text"
                        class="form__input form__input--pink"
                        data-profile-address-input
                        value="${safeAddress}"
                    />
                </div>
                <div class="form__field">
                    <label for="profile-phone" class="form__label--black-sm">Phone</label>
                    <input
                        id="profile-phone"
                        name="phone"
                        type="tel"
                        class="form__input form__input--pink"
                        data-profile-phone-input
                        value="${editPhone}"
                        placeholder="+380501234567"
                    />
                </div>
            </div>
        `;
    }

    return `
        <div class="my-profile-card__contact" data-profile-contact>
            <div class="my-order-card__details">
                <span class="my-order-card__details-title">Name:</span>
                <span class="my-order-card__details-item">${safeName}</span>
            </div>
            <div class="my-order-card__details">
                <span class="my-order-card__details-title">Email:</span>
                <span class="my-order-card__details-item">${safeEmail}</span>
            </div>
            ${safeAddress ? `
                <div class="my-order-card__details">
                    <span class="my-order-card__details-title">Address:</span>
                    <span class="my-order-card__details-item">${safeAddress}</span>
                </div>
            ` : ''}
            ${safePhone ? `
                <div class="my-order-card__details">
                    <span class="my-order-card__details-title">Phone:</span>
                    <span class="my-order-card__details-item">${safePhone}</span>
                </div>
            ` : ''}
        </div>
    `;
}