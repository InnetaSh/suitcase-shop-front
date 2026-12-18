import { showToast } from '../utils/toast.js';

export function createOutOfStockElement() {
    const span = document.createElement('span');
    span.className = 'btn__out-of-stock btn--disabled btn--width-sm btn--height-xs';
    span.setAttribute('aria-disabled', 'true');
    span.textContent = 'Out of stock';
    return span;
}

function readCartSafe() {
    try {
        const parsed = JSON.parse(localStorage.getItem('cart') || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function turnButtonIntoOutOfStock(button) {
    if (!button || button.tagName !== 'BUTTON') return;
    button.replaceWith(createOutOfStockElement());
}

function syncOutOfStockButtons(variantId, fallbackButton) {
    const selector = `.product-card[data-variant-id="${CSS.escape(String(variantId))}"] button.btn`;
    const buttons = document.querySelectorAll(selector);

    if (buttons.length > 0) {
        buttons.forEach((btn) => {
            if (btn.textContent.trim() === 'Add To Cart') {
                turnButtonIntoOutOfStock(btn);
            }
        });
        return;
    }

    if (fallbackButton && fallbackButton.textContent.trim() === 'Add To Cart') {
        turnButtonIntoOutOfStock(fallbackButton);
    }
}

function getCartItemQuantity(variantId, cart = readCartSafe()) {
    const found = cart.find(
        (item) =>
            item &&
            typeof item === 'object' &&
            String(item.variantId ?? item.id) === String(variantId)
    );
    return found ? Math.max(0, Number(found.quantity) || 1) : 0;
}

export function updateCartCounter() {
    const cartCountElement = document.querySelector('.cart-count');
    if (!cartCountElement) return;

    const cart = readCartSafe();

    const totalCount = cart.reduce(
        (sum, item) => sum + (Number(item?.quantity) || 1),
        0
    );

    cartCountElement.textContent = totalCount;
    cartCountElement.style.display = totalCount === 0 ? 'none' : '';
}

export function addToCart({ variantId, id, quantity = 1, maxStock }) {
    const resolvedVariantId = String(variantId ?? id ?? '');
    if (!resolvedVariantId) return false;

    const qtyToAdd = Math.max(1, Number(quantity) || 1);
    const parsedMax = Number(maxStock);
    const hasMaxStock =
        maxStock !== undefined &&
        maxStock !== null &&
        maxStock !== '' &&
        Number.isFinite(parsedMax);
    const limit = hasMaxStock ? Math.max(0, parsedMax) : Infinity;

    if (limit <= 0) return false;

    const cart = readCartSafe();
    const existing = cart.find(
        (item) => String(item.variantId ?? item.id) === resolvedVariantId
    );
    const currentQty = existing ? Math.max(0, Number(existing.quantity) || 1) : 0;

    if (currentQty >= limit) return false;

    const nextQty = Math.min(currentQty + qtyToAdd, limit);

    if (existing) {
        existing.variantId = resolvedVariantId;
        existing.quantity = nextQty;
    } else {
        cart.push({
            variantId: resolvedVariantId,
            quantity: nextQty,
        });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCounter();
    return true;
}

export function initCartButtonHandler() {
    document.addEventListener('click', (event) => {
        const button = event.target.closest('button.btn');
        if (!button) return;

        if (button.textContent.trim() !== 'Add To Cart') return;

        const card = button.closest('.product-card');
        if (!card) return;

        const variantId = card.dataset.variantId || card.dataset.id || '';
        if (!variantId) return;

        const rawStock = Number(card.dataset.stock);
        const hasStockLimit =
            card.dataset.stock !== undefined &&
            card.dataset.stock !== '' &&
            Number.isFinite(rawStock);
        const maxStock = hasStockLimit ? Math.max(0, rawStock) : Infinity;

        const currentQty = getCartItemQuantity(variantId);

        if (hasStockLimit && currentQty >= maxStock) {
            syncOutOfStockButtons(variantId, button);
            showToast(
                maxStock === 0 ? 'This product is out of stock.' : `Only ${maxStock} in stock.`,
                'info'
            );
            return;
        }

        const added = addToCart({
            variantId,
            quantity: 1,
            maxStock: hasStockLimit ? maxStock : undefined,
        });

        if (!added) {
            syncOutOfStockButtons(variantId, button);
            showToast('Unable to add product to cart.', 'info');
            return;
        }

        const updatedQty = getCartItemQuantity(variantId);
        if (hasStockLimit && updatedQty >= maxStock) {
            syncOutOfStockButtons(variantId, button);
        }
        showToast('Product successfully added to cart!', 'success');
    });
}