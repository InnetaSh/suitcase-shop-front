import { loadLayout } from '../ui/layoutLoader.js';
import { initHeader } from '../ui/header.js';

import { updateCartCounter } from '../state/cartManager.js';
import { getCurrentUser, getAuthToken, openLoginModal } from '../state/authManager.js';

import { getProducts } from '../api/productsService.js';
import { createOrder } from '../api/orderApi.js';
import { getCurrentUserProfile } from '../api/accountApi.js';

import { escapeHtml } from '../utils/escapeHtml.js';
import { getAvailableStock } from '../utils/stock.js';
import { formatPhoneForEdit } from '../utils/formatPhoneForEdit.js';
import { showToast } from '../utils/toast.js';
import { formatPrice } from '../utils/formatPriceForEdit.js';

import { showSpinner, clearLoadingState, showLoadError } from '../ui/loadingState.js';
import { prefillCheckoutContacts } from '../ui/prefillCheckoutContacts.js';

const SHIPPING_COST = 30;
const DISCOUNT_THRESHOLD = 3000;
const DISCOUNT_RATE = 0.10;
const PHONE_REGEX = /^\+?[1-9]\d{6,14}$/;

const tbody = document.getElementById("cart-tbody");
const subTotalEl = document.getElementById("sub-total");
const discountEl = document.getElementById("discount-amount");
const shippingEl = document.getElementById("shipping-cost");
const grandTotalEl = document.getElementById("grand-total");
const clearCartBtn = document.getElementById("clear-cart-btn");

let cartData = [];
let allProducts = [];

document.addEventListener("DOMContentLoaded", async () => {
    await loadLayout();
    initHeader();

    updateCartCounter();

    await Promise.all([
        initCart(),
        prefillCheckoutContacts({
            getCurrentUser,
            getAuthToken,
            fetchProfile: getCurrentUserProfile,
        }),
    ]);

    initCartActions();
    initClearCart();
    initCheckout();
});

function normalizePhoneForOrder(phone) {
    const raw = String(phone ?? '').trim();
    if (!raw) return '';
    return formatPhoneForEdit(raw).replace(/[\s()-]/g, '');
}

function isValidOrderPhone(phone) {
    const normalized = normalizePhoneForOrder(phone);
    return PHONE_REGEX.test(normalized);
}

export function canSubmitOrder() {
    const user = getCurrentUser();
    const token = getAuthToken();
    return Boolean(user || token);
}

export function resolveAvailableStock(product) {
    if (product?.stock && typeof product.stock === 'object') {
        return getAvailableStock(product.stock);
    }

    const raw = Number(product?.stock);
    return Number.isFinite(raw) ? Math.max(0, raw) : 0;
}


async function initCart() {
    if (!tbody) return;

    showSpinner(tbody, 'Loading cart...');

    try {
        allProducts = await getProducts();

        const storedCart = JSON.parse(localStorage.getItem('cart')) || [];

        cartData = storedCart.map(cartItem => {
            const rawVariantId =
                typeof cartItem === 'object'
                    ? (cartItem.variantId ?? cartItem.id)
                    : cartItem;
            const itemQuantity = Math.max(
                1,
                Number(typeof cartItem === 'object' ? cartItem.quantity : 1) || 1
            );

            if (!rawVariantId) return null;

            const product = allProducts.find(
                (item) =>
                    String(item.variantId) === String(rawVariantId) ||
                    String(item.id) === String(rawVariantId)
            );
            if (!product) return null;

            const resolvedVariantId = String(product.variantId ?? rawVariantId);
            const stock = resolveAvailableStock(product);

            return {
                id: product.id,
                variantId: resolvedVariantId,
                name: product.name,
                price: Number(product.price) || 0,
                image: product.imageUrl,
                stock,
                quantity: stock > 0 ? Math.min(itemQuantity, stock) : itemQuantity,
            };
        }).filter(item => item !== null);

        saveCartToLocalStorage();
        renderCart();
    } catch (error) {
        console.error('Error loading cart data:', error);
        cartData = [];
        updateTotals();
        showToast('Failed to load cart data.', 'error');
        showLoadError(tbody, {
            message: error?.message || 'Failed to load cart data.',
            onRetry: initCart,
        });
    }
}

function renderCart() {
    if (!tbody) return;

    clearLoadingState(tbody);
    tbody.innerHTML = "";

    if (cartData.length === 0) {
        tbody.innerHTML = `<div class="cart-empty-message" style="padding: 20px; text-align: center;">Your cart is empty. Use the catalog to add new items.</div>`;
        updateTotals();
        return;
    }

    cartData.forEach((product) => {
        const itemTotal = product.price * product.quantity;
        const imageUrl = escapeHtml(product.image);
        const productName = escapeHtml(product.name);
        const variantId = escapeHtml(product.variantId);
        const price = escapeHtml(formatPrice(product.price));
        const quantity = escapeHtml(product.quantity);
        const total = escapeHtml(formatPrice(itemTotal));

        const rawStock = Number(product.stock);
        const hasStockLimit = product.stock != null && Number.isFinite(rawStock);
        const isMaxStock = hasStockLimit && product.quantity >= Math.max(0, rawStock);
        const increaseDisabledClass = isMaxStock ? ' btn__quantity--disabled' : '';

        const isMinQuantity = Number(product.quantity) <= 1;
        const decreaseDisabledClass = isMinQuantity ? ' btn__quantity--disabled' : '';

        const tr = document.createElement("div");
        tr.className = "custom-table__row custom-table__row__underline";
        tr.innerHTML = `
        <div class="custom-table__col custom-table__col--img">
            <img src="${imageUrl}" alt="${productName}">
        </div>
        <div class="custom-table__col custom-table__col--title">${productName}</div>
        <div class="custom-table__col custom-table__col--price">${price}</div>
        <div class="custom-table__col custom-table__col--quantity">
            <div class="btn btn__quantity">
               <button type="button" class="btn__quantity--decrease${decreaseDisabledClass}" data-variant-id="${variantId}" ${isMinQuantity ? 'aria-disabled="true"' : ''}>-</button>
                <span>${quantity}</span>
                <button type="button" class="btn__quantity--increase${increaseDisabledClass}" data-variant-id="${variantId}" ${isMaxStock ? 'aria-disabled="true"' : ''}>+</button>
            </div>
        </div>
        <div class="custom-table__col custom-table__col--total">${total}</div>
        <div class="custom-table__col custom-table__col--delete">
            <button type="button" class="cart-table__delete-btn" data-variant-id="${variantId}">
                <img src="/assets/icons/ui/remove.svg" alt="Remove icon" class="dropdown-icon">
            </button>
        </div>
    `;
        tbody.appendChild(tr);
    });

    updateTotals();
}

function calculateCartPreview(items) {
    const rawSubtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const subtotal = Math.round(rawSubtotal * 100) / 100;
    const discount = subtotal > DISCOUNT_THRESHOLD
        ? Math.round(subtotal * DISCOUNT_RATE * 100) / 100
        : 0;
    const shippingCost = subtotal > 0 ? SHIPPING_COST : 0;
    const totalPrice = Math.round((subtotal - discount + shippingCost) * 100) / 100;

    return { subtotal, discount, shippingCost, totalPrice };
}

function renderTotals({ subtotal, discount, shippingCost, totalPrice }) {
    if (subTotalEl) subTotalEl.textContent = formatPrice(subtotal);
    if (discountEl) discountEl.textContent = discount > 0 ? formatPrice(-discount) : formatPrice(0);
    if (shippingEl) shippingEl.textContent = formatPrice(shippingCost);
    if (grandTotalEl) grandTotalEl.textContent = formatPrice(totalPrice);
}

function updateTotals() {
    renderTotals(calculateCartPreview(cartData));
}

function saveCartToLocalStorage() {
    const cartToSave = cartData.map(item => ({
        variantId: String(item.variantId),
        quantity: item.quantity
    }));

    localStorage.setItem('cart', JSON.stringify(cartToSave));
    updateCartCounter();
}

function initCartActions() {
    if (!tbody) return;

    tbody.addEventListener("click", (e) => {
        const target = e.target.closest("button");
        if (!target) return;

        const variantId = target.dataset.variantId;
        if (!variantId) return;

        if (target.classList.contains("cart-table__delete-btn")) {
            cartData = cartData.filter(
                (item) => String(item.variantId) !== String(variantId)
            );
            renderCart();
            saveCartToLocalStorage();
            return;
        }

        const product = cartData.find((item) => String(item.variantId) === String(variantId));
        if (!product) return;

        if (target.classList.contains("btn__quantity--increase")) {
            const rawStock = Number(product.stock);
            const availableStock =
                product.stock != null && Number.isFinite(rawStock)
                    ? Math.max(0, rawStock)
                    : Infinity;

            if (product.quantity >= availableStock) {
                showToast(`Only ${availableStock} in stock.`, 'info');
                return;
            }

            product.quantity += 1;
        } else if (target.classList.contains("btn__quantity--decrease")) {
            if (product.quantity > 1) {
                product.quantity -= 1;
            }
        }

        renderCart();
        saveCartToLocalStorage();
    });
}

function initClearCart() {
    if (!clearCartBtn) return;

    clearCartBtn.addEventListener("click", () => {
        cartData = [];
        renderCart();
        saveCartToLocalStorage();
    });
}

export function initCheckout() {
    const checkoutBtn = document.getElementById('checkout-btn');
    if (!checkoutBtn) return;

    const addressInput = document.getElementById('shipping-address');
    const phoneInput = document.getElementById('phone');

    checkoutBtn.addEventListener('click', async (e) => {
        e.preventDefault();

        if (!canSubmitOrder()) {
            openLoginModal();
            return;
        }

        if (!cartData.length) {
            showToast(`Your cart is empty.`, 'info');
            return;
        }

        const shippingAddress = addressInput?.value.trim() || '';
        const phone = phoneInput?.value.trim() || '';
        const normalizedPhone = normalizePhoneForOrder(phone);

        if (!shippingAddress) {
            showToast(`Please enter a shipping address.`, 'error');
            addressInput?.focus();
            return;
        }

        if (!phone) {
            showToast(`Please enter a phone number.`, 'error');
            phoneInput?.focus();
            return;
        }
        
        if (!isValidOrderPhone(phone)) {
            showToast('Please enter a valid phone number (e.g. +380501234567).', 'error');
            phoneInput?.focus();
            return;
        }

        const orderPayload = {
            shippingAddress,
            phone: normalizedPhone,
            items: cartData.map((item) => ({
                variantId: item.variantId,
                quantity: item.quantity,
            })),
        };

        const originalText = checkoutBtn.textContent;
        checkoutBtn.disabled = true;
        checkoutBtn.textContent = 'Processing...';

        try {
            const createdOrder = await createOrder(orderPayload);

            cartData = [];
            localStorage.removeItem('cart');
            updateCartCounter();
            renderCart();

            if (
                createdOrder &&
                typeof createdOrder.subtotal === 'number' &&
                typeof createdOrder.totalPrice === 'number'
            ) {
                renderTotals({
                    subtotal: createdOrder.subtotal,
                    discount: Number(createdOrder.discount ?? 0),
                    shippingCost: Number(createdOrder.shippingCost ?? 0),
                    totalPrice: createdOrder.totalPrice,
                });
            }

            showToast(`Thank you for your purchase.`, 'success');
            setTimeout(() => {
                window.location.href = '../index.html';
            }, 900);
        } catch (error) {
            console.error('Failed to create order:', error);
            showToast(error.message || 'Unable to place order. Please try again.', 'error');
        } finally {
            checkoutBtn.disabled = false;
            checkoutBtn.textContent = originalText;
        }
    });
}