import { escapeHtml } from '../utils/escapeHtml.js';
import {formatPhoneForEdit} from '../utils/formatPhoneForEdit.js';

export function renderOrderContact(orderId, shippingAddress, phone, isEditing) {
    const safeId = escapeHtml(String(orderId));
    const safeAddress = escapeHtml(shippingAddress ?? '');
    const safePhone = escapeHtml(phone ?? '');

    if (isEditing) {
        const editPhone = escapeHtml(formatPhoneForEdit(phone));
        return `
            <div class="my-order-card__contact" data-order-contact>
                <div class="form__field">
                    <label for="order-address-${safeId}" class="form__label--black-sm">Shipping address</label>
                    <input
                        id="order-address-${safeId}"
                        type="text"
                        class="form__input form__input--pink"
                        data-order-address-input="${safeId}"
                        value="${safeAddress}"
                    />
                </div>
                <div class="form__field">
                    <label for="order-phone-${safeId}" class="form__label--black-sm">Phone</label>
                    <input
                        id="order-phone-${safeId}"
                        type="tel"
                        class="form__input form__input--pink"
                        data-order-phone-input="${safeId}"
                        value="${editPhone}"
                        placeholder="+380501234567"
                    />
                </div>
            </div>
        `;
    }

    return `
        <div class="my-order-card__contact" data-order-contact>
             <div class="my-order-card__details">
                <span class="my-order-card__details-title ">Address:</span>
                <span class="my-order-card__details-item ">${safeAddress}</span>
            </div>
             <div class="my-order-card__details">
                <span class="my-order-card__details-title ">Phone:</span>
                <span class="my-order-card__details-item ">${safePhone}</span>
            </div>
        </div>
    `;
}