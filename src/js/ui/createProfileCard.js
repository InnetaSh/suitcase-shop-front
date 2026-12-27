import { escapeHtml } from '../utils/escapeHtml.js';
import { formatPhoneForEdit } from '../utils/formatPhoneForEdit.js';

export function renderProfileContact(user = {}, order = [], isEditing = false) {
    const firstOrder = Array.isArray(order) ? order[0] : order;
    const name = escapeHtml(user?.fullName || user?.email || 'User');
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

    const extraAddressEl = safeAddress
        ? `
            <div class="my-order-card__details">
                <div class="my-order-card__details-title">Shipping address:</div>
                <div class="my-order-card__details-item">${safeAddress}</div>
            </div>
        `
        : '';

    const extraPhoneEl = safePhone
        ? `
            <div class="my-order-card__details">
                <div class="my-order-card__details-title">Phone:</div>
                <div class="my-order-card__details-item">${safePhone}</div>
            </div>
        `
        : '';

    return `
        <div class="my-profile-card__contact" data-profile-contact>
            <div class="my-order-card__details">
                <div class="my-order-card__details-title">Name:</div>
                <div class="my-order-card__details-item">${name}</div>
            </div>
            <div class="my-order-card__details">
                <div class="my-order-card__details-title">Email:</div>
                <div class="my-order-card__details-item">${safeEmail}</div>
            </div>
            ${extraAddressEl}
            ${extraPhoneEl}
        </div>
    `;
}

export function createProfileSummaryCard(user, order = [], openEditorOnRender = true) {
    const firstOrder = Array.isArray(order) ? order[0] : order;
    const rawId = String(user?.id ?? '');
    const userId = escapeHtml(rawId);

    const rawFullName = user?.fullName ?? '';
    const rawEmail = user?.email ?? '';
    const rawAddress = user?.shippingAddress ?? firstOrder?.shippingAddress ?? '';
    const rawPhone = user?.phone ?? firstOrder?.phone ?? '';

    const fullName = escapeHtml(rawFullName);
    const email = escapeHtml(rawEmail);
    const address = escapeHtml(rawAddress);
    const phone = escapeHtml(rawPhone);

    const showEditButton = Boolean(openEditorOnRender);

    const editButton = showEditButton
        ? `
            <div class="my-order-card__edit-btn" data-profile-actions="${userId}">
                <button
                    type="button"
                    class="btn btn__secondary btn--height-xs"
                    data-profile-edit="${userId}"
                >
                    Edit profile
                </button>
            </div>
        `
        : '';

    const actionButtons = showEditButton
        ? `
            <div class="my-order-card__btn-container" data-profile-actions="${userId}">
                <div
                    class="my-order-card__actions-btn visually-hidden"
                    data-profile-edit-actions
                >
                    <button
                        type="button"
                        class="btn btn__primary btn--height-xs"
                        data-profile-save="${userId}"
                    >
                        Save profile
                    </button>
                    <button
                        type="button"
                        class="btn btn__secondary btn--height-xs"
                        data-profile-cancel="${userId}"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        `
        : '';

    return `
        <div
            class="my-profile-card"
            data-profile-card
            data-user-id="${userId}"
            data-full-name="${fullName}"
            data-email="${email}"
            data-shipping-address="${address}"
            data-phone="${phone}"
        >
            ${renderProfileContact(user, order, false)}
            <div class="my-profile-card__header">
                ${editButton}
            </div>
            <div class="my-profile-card__actions">
                ${actionButtons}
            </div>
        </div>
    `;
}