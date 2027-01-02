import { escapeHtml } from '../utils/escapeHtml.js';
import { formatPrice } from '../utils/formatPriceForEdit.js';

import { renderOrderContact } from './renderOrderContact.js';

const PLACEHOLDER_IMAGE = '/assets/images/placeholder-suitcase.avif';

export function createMyOrderCard(order, openEditorOnRender = false) {
    const rawId = String(order.id ?? '');
    const orderId = escapeHtml(rawId);
    const orderStatus = escapeHtml(order.status ?? '');
    const shippingAddress = order.shippingAddress ?? '';
    const phone = order.phone ?? '';
    const subtotal = escapeHtml(formatPrice(order.subtotal));
    const discount = escapeHtml(formatPrice(order.discount));
    const shippingCost = escapeHtml(formatPrice(order.shippingCost));
    const totalPrice = escapeHtml(formatPrice(order.totalPrice));

    const canEdit = order.status === 'PENDING';
    const showEditButton = canEdit && Boolean(openEditorOnRender);

    const editButtons = showEditButton
        ? `
            <div class="my-order-card__order-actions" data-order-actions="${orderId}">
                <button
                    type="button"
                    class="btn btn__secondary btn--height-xs btn--width-content"
                    data-order-show-btns="${orderId}"
                >
                    <img src="/assets/icons/ui/edit-icon.svg" class="btn__icon" alt="Edit" />
                </button>
                
                <button
                    type="button"
                    class="btn btn__primary btn--height-xs btn--width-md"
                    data-order-pay="${orderId}"
                >
                    Pay order
                </button>
                
                <div
                    class="my-order-card__btn-actions visually-hidden"
                    data-order-btn-container="${orderId}"
                >
                    <button
                        type="button"
                        class="btn btn__secondary btn--height-xs btn--width-content btn--width-full"
                        data-order-edit="${orderId}"
                    >
                        Edit address
                    </button>
                    <button
                        type="button"
                        class="btn btn__secondary btn--height-xs btn--width-content btn--width-full"
                        data-order-delete="${orderId}"
                    >
                        Delete order
                    </button>
                </div>
            </div>
        `
        : `<div
                type="button"
                class="btn btn__secondary-desactivated btn--height-xs btn--width-md"
            >
                ${orderStatus}
            </div>`; 
    const actionButtons = showEditButton
        ? `
            <div class="order-actions" data-order-actions="${orderId}">
               
                <div
                    class="order-edit-actions visually-hidden"
                    data-order-edit-actions
                >
                    <button
                        type="button"
                        class="btn btn__primary btn--height-xs"
                        data-order-save="${orderId}"
                    >
                        Save
                    </button>
                    <button
                        type="button"
                        class="btn btn__secondary btn--height-xs"
                        data-order-cancel="${orderId}"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        `
        : '';

    const items = Array.isArray(order.items) ? order.items : [];

    const orderList = items
        .map((item, index) => {
            const variant = item.variant ?? {};
            const itemKey = escapeHtml(String(item.id ?? item.variantId ?? index));
            const detailsId = `order-item-details-${orderId}-${itemKey}`;

            const modelTitle = variant?.model?.title;
            const rawTitle = modelTitle
                ? `${modelTitle} — ${variant.color ?? ''}, ${variant.size ?? ''}`
                : (item.variantTitle ?? item.variantId ?? '');

            const title = escapeHtml(rawTitle);
            const imageUrl = escapeHtml(
                variant.mainImage ||
                variant.model?.mainImage ||
                PLACEHOLDER_IMAGE
            );
            const quantity = escapeHtml(item.quantity ?? 0);
            const price = escapeHtml(formatPrice(item.price));

            return `
                <div class="my-order-card__item">
                   
                        <div class="my-order-card__bg">
                            <img
                                src="${imageUrl}"
                                alt="${title}"
                                class="my-order-card__image"
                                onerror="this.onerror=null;this.src='${escapeHtml(PLACEHOLDER_IMAGE)}';"
                            />
                        </div>
                         <div class="my-order-card__item-wrap">
                        <button
                            type="button"
                            class="my-order-card__item-toggle"
                            data-order-item-toggle="${detailsId}"
                            aria-expanded="false"
                            aria-controls="${detailsId}"
                        >
                            <span class="my-order-card__item-title">${title}</span>
                        </button>
                   
                    <div
                        id="${detailsId}"
                        class="my-order-card__item-rows visually-hidden"
                    >
                            <div class="my-order-card__details">
                                <span class="my-order-card__details-title ">Count:</span>
                                <span class="my-order-card__details-item "> ${quantity}</span>
                             </div>
                            <div class="my-order-card__details">
                                <span class="my-order-card__details-title ">Price:</span>
                                <span class="my-order-card__details-item ">  ${price}</span>
                             </div>
                     
                    </div>
                     </div>
                </div>
            `;
        })
        .join('');

    return `
        <article
            class="my-order-card"
            data-order-id="${orderId}"
            data-shipping-address="${escapeHtml(shippingAddress)}"
            data-phone="${escapeHtml(phone)}"
        >
        <div class="my-order-card__underline"></div>
            <div class="my-order-card__header">
                <h3 class="my-order-card__title">Order #${orderId}</h3>
                <div class="my-order-card__actions">
                    ${editButtons}
                </div>
            </div>
             <div class="my-order-card__list">
                ${orderList}
            </div>

            ${renderOrderContact(orderId, shippingAddress, phone, false)}

            <div class="my-order-card__summary">
                <div class="my-order-card__details">
                    <span class="my-order-card__details-title">Subtotal:</span>
                    <span class="my-order-card__details-item"> ${subtotal}</span>
                </div>
                <div class="my-order-card__details">
                 <span class="my-order-card__details-title">Discount:</span>
                    <span class="my-order-card__details-item"> ${discount}</span>
                </div>
                <div class="my-order-card__details">
                 <span class="my-order-card__details-title">Shipping:</span>
                    <span class="my-order-card__details-item"> ${shippingCost}</span>
                </div>
                <div class="my-order-card__details">
                 <span class="my-order-card__details-total ">Total:</span>
                    <span class="my-order-card__details-total "> ${totalPrice}</span>
                </div>
            </div>
            <div class="my-order-card__actions">
                ${actionButtons}
            </div>
        </article>
    `;
}