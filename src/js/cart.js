import { myCartData } from '../assets/myCartData.js';


let cartData = [...myCartData];
const SHIPPING_COST = 30;

const tbody = document.getElementById("cart-tbody");
const subTotalEl = document.getElementById("sub-total");
const grandTotalEl = document.getElementById("grand-total");
const clearCartBtn = document.getElementById("clear-cart-btn");

function renderCart() {
  tbody.innerHTML = "";

  cartData.forEach((product) => {
    const itemTotal = product.price * product.quantity;
     const imageUrl = `../../${product.image}`;

    const tr = document.createElement("div");
    tr.className="custom-table__row custom-table__row__underline";
    tr.innerHTML = `
      <div  class="custom-table__col custom-table__col--img">
        <img src="${imageUrl}" alt="${product.name}">
      </div>
      <div class="custom-table__col custom-table__col--title">${product.name}</div>
      <div class="custom-table__col custom-table__col--price">$${product.price}</div>
      <div class="custom-table__col">
        <div class="btn btn__quantity">
          <button type="button" class="btn__quantity--decrease" data-id="${product.id}">-</button>
          <span>${product.quantity}</span>
          <button type="button" class="btn__quantity--increase" data-id="${product.id}">+</button>
        </div>
      </div>
      <div class="custom-table__col custom-table__col--total">$${itemTotal}</div>
      <div class="custom-table__col custom-table__col--delete">
        <button type="button" class="cart-table__delete-btn" data-id="${product.id}">
            <img src="../assets/icons/ui/remove.svg" alt="Arrow" class="dropdown-icon">
        </button>
      </div>
    `;
    tbody.appendChild(tr);
  });

  updateTotals();
}

function updateTotals() {
  const subTotal = cartData.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const grandTotal = subTotal > 0 ? subTotal + SHIPPING_COST : 0;

  subTotalEl.textContent = `$${subTotal}`;
  grandTotalEl.textContent = `$${grandTotal}`;
}

tbody.addEventListener("click", (e) => {
  const target = e.target.closest("button");
  if (!target) return;

  const productId = Number(target.dataset.id);
  const product = cartData.find((item) => item.id === productId);

  if (target.classList.contains("btn__quantity--increase")) {
    product.quantity += 1;
  } else if (target.classList.contains("btn__quantity--decrease")) {
    if (product.quantity > 1) {
      product.quantity -= 1;
    }
  } else if (target.classList.contains("cart-table__delete-btn")) {
    cartData = cartData.filter((item) => item.id !== productId);
  }

  renderCart();
});

clearCartBtn.addEventListener("click", () => {
  cartData = [];
  renderCart();
});

renderCart();