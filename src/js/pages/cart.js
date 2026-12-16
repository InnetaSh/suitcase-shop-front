import { updateCartCounter } from '../state/cartManager.js';

const SHIPPING_COST = 30;

const tbody = document.getElementById("cart-tbody");
const subTotalEl = document.getElementById("sub-total");
const grandTotalEl = document.getElementById("grand-total");
const clearCartBtn = document.getElementById("clear-cart-btn");

let cartData = [];
let allProducts = [];

document.addEventListener("DOMContentLoaded", async () => {
    updateCartCounter();

    await initCart();

    initCartActions();

    initClearCart();

    initCheckout();
});

async function initCart() {
    if (!tbody) return;

    try {
        const response = await fetch('../../assets/data.json');
        const dataJson = await response.json();
        allProducts = dataJson.data;

        const storedCart = JSON.parse(localStorage.getItem('cart')) || [];

        cartData = storedCart.map(cartItem => {
            const itemId = typeof cartItem === 'object' ? cartItem.id : cartItem;
            const itemQuantity = typeof cartItem === 'object' ? cartItem.quantity : 1;

            const product = allProducts.find(item => String(item.id) === String(itemId));
            if (!product) return null;

            return {
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.imageUrl,
                quantity: itemQuantity
            };
        }).filter(item => item !== null);

        renderCart();

    } catch (error) {
        console.error('Error loading cart data from data.json:', error);
    }
}

function renderCart() {
    if (!tbody) return;

    tbody.innerHTML = "";

    if (cartData.length === 0) {
        tbody.innerHTML = `<div class="cart-empty-message" style="padding: 20px; text-align: center;">Your cart is empty. Use the catalog to add new items.</div>`;
        updateTotals();
        return;
    }

    cartData.forEach((product) => {
        const itemTotal = product.price * product.quantity;
        const imageUrl = `../../${product.image}`;

        const tr = document.createElement("div");
        tr.className = "custom-table__row custom-table__row__underline";
        tr.innerHTML = `
            <div class="custom-table__col custom-table__col--img">
                <img src="${imageUrl}" alt="${product.name}">
            </div>
            <div class="custom-table__col custom-table__col--title">${product.name}</div>
            <div class="custom-table__col custom-table__col--price">$${product.price}</div>
            <div class="custom-table__col custom-table__col--quantity">
                <div class="btn btn__quantity">
                    <button type="button" class="btn__quantity--decrease" data-id="${product.id}">-</button>
                    <span>${product.quantity}</span>
                    <button type="button" class="btn__quantity--increase" data-id="${product.id}">+</button>
                </div>
            </div>
            <div class="custom-table__col custom-table__col--total">$${itemTotal}</div>
            <div class="custom-table__col custom-table__col--delete">
                <button type="button" class="cart-table__delete-btn" data-id="${product.id}">
                    <img src="/assets/icons/ui/remove.svg" alt="Remove icon" class="dropdown-icon">
                </button>
            </div>
        `;
        tbody.appendChild(tr);
    });

    updateTotals();
}

function updateTotals() {
    const subTotal = cartData.reduce((acc, item) => acc + item.price * item.quantity, 0);
    
   let discount = 0;
    if (subTotal > 3000) {
        discount = subTotal * 0.10;
    }

    const discountedSubTotal = subTotal - discount;
    const grandTotal = subTotal > 0 ? discountedSubTotal + SHIPPING_COST : 0;

    if (subTotalEl) subTotalEl.textContent = `$${subTotal.toFixed(2)}`;
    if (grandTotalEl) grandTotalEl.textContent = `$${grandTotal.toFixed(2)}`;
}

function saveCartToLocalStorage() {
   const cartToSave = cartData.map(item => ({
        id: String(item.id),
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

        const productId = target.dataset.id;
        const product = cartData.find((item) => String(item.id) === String(productId));
        if (!product) return;

        if (target.classList.contains("btn__quantity--increase")) {
            product.quantity += 1;
        } else if (target.classList.contains("btn__quantity--decrease")) {
            if (product.quantity > 1) {
                product.quantity -= 1;
            }
        } else if (target.classList.contains("cart-table__delete-btn")) {
            cartData = cartData.filter((item) => String(item.id) !== String(productId));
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
    const checkoutBtn = document.getElementById("checkout-btn");
    if (!checkoutBtn) return;

    checkoutBtn.addEventListener("click", (e) => {
        e.preventDefault();

        localStorage.removeItem('cart');

        alert("Thank you for your purchase.");

        updateCartCounter();

        window.location.href = "../index.html"; 
    });
}