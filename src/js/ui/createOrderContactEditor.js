import { escapeHtml } from '../utils/escapeHtml.js';
import { formatPrice } from '../utils/formatPriceForEdit.js';

export function createOrderContactEditor(order) {
    if (!order) {
        return '<p class="account-empty">Select an order on the left to edit.</p>';
    }

    const orderId = escapeHtml(String(order.id ?? ''));
    const shippingAddress = escapeHtml(order.shippingAddress || '');
    const phone = escapeHtml(order.phone || '');

    const itemsSummary = (order.items || [])
        .map((item) => {
            const title =
                item.variant?.model?.title ||
                item.variant?.title ||
                item.variant?.sku ||
                item.variantId;
            return `<li>${escapeHtml(title)} — ${escapeHtml(item.quantity)} × ${escapeHtml(formatPrice(item.price))}</li>`;
        })
        .join('');

    return `
        <form class="account-form" data-order-form data-order-id="${orderId}">
            <h2>Order #${orderId} — Contact</h2>
            <div class="form__field">
                <label for="order-shipping-address" class="form__label--black-sm">Shipping address</label>
                <input
                    id="order-shipping-address"
                    name="shippingAddress"
                    type="text"
                    class="form__input form__input--pink"
                    value="${shippingAddress}"
                />
            </div>
            <div class="form__field">
                <label for="order-phone" class="form__label--black-sm">Phone</label>
                <input
                    id="order-phone"
                    name="phone"
                    type="tel"
                    class="form__input form__input--pink"
                    value="${phone}"
                />
            </div>

            <ul class="order-editor__items">${itemsSummary}</ul>
            <div class="order-editor__totals">
                <span>Subtotal: ${escapeHtml(formatPrice(order.subtotal))}</span>
                <span>Discount: ${escapeHtml(formatPrice(order.discount))}</span>
                <span>Shipping: ${escapeHtml(formatPrice(order.shippingCost))}</span>
                <strong>Total: ${escapeHtml(formatPrice(order.totalPrice))}</strong>
            </div>

            <button type="submit" class="btn btn__primary btn--height-xs">
                Save order contact
            </button>
        </form>
    `;
}