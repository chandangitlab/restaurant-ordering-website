"use strict";

// Restaurant ordering project — the menu is loaded from the supplied json.json file.
const MENU_URL = "./json.json";
const CURRENCY = "$";

let menuItems = [];
let cart = [];
let latestOrder = null;
let toastTimer = null;
let orderInProgress = false;

const elements = {
  homePage: document.getElementById("homePage"),
  menuPage: document.getElementById("menuPage"),
  ordersPage: document.getElementById("ordersPage"),
  featuredGrid: document.getElementById("featuredGrid"),
  menuGrid: document.getElementById("menuGrid"),
  menuCount: document.getElementById("menuCount"),
  foodSearch: document.getElementById("foodSearch"),
  toast: document.getElementById("toast"),
  orderStatusPill: document.getElementById("orderStatusPill"),
  orderMessage: document.getElementById("orderMessage"),
  orderSummary: document.getElementById("orderSummary"),
  cartSummary: document.getElementById("cartSummary"),
  checkoutButton: document.getElementById("checkoutButton"),
  orderHistoryCard: document.getElementById("orderHistoryCard"),
  authDialog: document.getElementById("authDialog")
};

/** Load all food items from the provided JSON file and render the screens. */
async function getMenu() {
  try {
    const response = await fetch(MENU_URL);
    if (!response.ok) {
      throw new Error(`Menu request failed with status ${response.status}`);
    }

    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("The menu JSON must contain an array of food items.");
    }

    menuItems = data.filter((item) =>
      item && item.id !== undefined && item.name && Number.isFinite(Number(item.price))
    );

    renderFoodCards();
    updateCartSummary();
    elements.menuCount.textContent = `${menuItems.length} dishes available`;
    return menuItems;
  } catch (error) {
    console.error("Unable to load the menu:", error);
    elements.featuredGrid.innerHTML = `<p class="empty-menu">We couldn't load the menu. Please run the project using a local server and refresh the page.</p>`;
    elements.menuGrid.innerHTML = `<p class="empty-menu">Menu unavailable. Check that <strong>json.json</strong> is in the project folder.</p>`;
    elements.menuCount.textContent = "Menu unavailable";
    showToast("Menu could not be loaded. Check json.json and try again.");
    throw error;
  }
}

function formatPrice(value) {
  return `${CURRENCY}${Number(value).toFixed(2)}`;
}

function createFoodCard(item) {
  const isInCart = cart.some((cartItem) => String(cartItem.id) === String(item.id));
  const card = document.createElement("article");
  card.className = "food-card";
  card.innerHTML = `
    <img class="food-card-image" src="${escapeAttribute(item.imgSrc || "")}" alt="${escapeAttribute(item.name)}" loading="lazy" />
    <div class="food-card-content">
      <div>
        <h3>${escapeHTML(item.name)}</h3>
        <p class="food-price">${formatPrice(item.price)} <span aria-hidden="true">/−</span></p>
      </div>
      <button class="add-button ${isInCart ? "added" : ""}" data-add-id="${escapeAttribute(item.id)}" aria-label="${isInCart ? "Remove" : "Add"} ${escapeAttribute(item.name)} ${isInCart ? "from" : "to"} cart">${isInCart ? "✓" : "+"}</button>
    </div>
  `;
  const image = card.querySelector("img");
  image.addEventListener("error", () => {
    image.src = makeFallbackImage(item.name);
  }, { once: true });
  return card;
}

function renderFoodCards(searchTerm = "") {
  const term = searchTerm.trim().toLowerCase();
  const filtered = menuItems.filter((item) => item.name.toLowerCase().includes(term));
  elements.featuredGrid.replaceChildren();
  elements.menuGrid.replaceChildren();

  const featuredItems = filtered.slice(0, 3);
  featuredItems.forEach((item) => elements.featuredGrid.appendChild(createFoodCard(item)));

  if (filtered.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-menu";
    empty.textContent = "No dishes match your search. Try another food item.";
    elements.menuGrid.appendChild(empty);
  } else {
    filtered.forEach((item) => elements.menuGrid.appendChild(createFoodCard(item)));
  }

  elements.menuCount.textContent = `${filtered.length} ${filtered.length === 1 ? "dish" : "dishes"} ${term ? "found" : "available"}`;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function escapeAttribute(value) {
  return escapeHTML(value).replace(/`/g, "&#96;");
}

function makeFallbackImage(name) {
  const label = encodeURIComponent(name);
  return `https://placehold.co/720x440/252a30/ffffff?text=${label}`;
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => elements.toast.classList.remove("show"), 2800);
}

function showView(viewName) {
  const views = {
    home: elements.homePage,
    menu: elements.menuPage,
    orders: elements.ordersPage
  };
  Object.entries(views).forEach(([name, element]) => {
    element.classList.toggle("hidden", name !== viewName);
  });
  document.querySelectorAll(".side-link[data-view]").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });
  document.getElementById("sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function addToCart(itemId) {
  const item = menuItems.find((food) => String(food.id) === String(itemId));
  if (!item) return;
  const existingIndex = cart.findIndex((cartItem) => String(cartItem.id) === String(item.id));

  if (existingIndex >= 0) {
    cart.splice(existingIndex, 1);
    showToast(`${item.name} removed from your cart.`);
  } else {
    cart.push({ ...item, quantity: 1 });
    showToast(`${item.name} added to your cart.`);
  }
  renderFoodCards(elements.foodSearch.value);
  updateCartSummary();
}

function updateCartSummary() {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  elements.cartSummary.textContent = count
    ? `${count} ${count === 1 ? "item" : "items"} in cart · ${formatPrice(total)}`
    : "Your cart is empty — a random order will include three dishes.";
  elements.checkoutButton.disabled = count === 0 || orderInProgress;
  elements.checkoutButton.innerHTML = count ? `Checkout cart · ${formatPrice(total)} <span>→</span>` : "Checkout cart →";
}

function randomThreeItems() {
  const shuffled = [...menuItems];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled.slice(0, Math.min(3, shuffled.length)).map((item) => ({ ...item, quantity: 1 }));
}

/**
 * TakeOrder() resolves after 2.5 seconds.
 * When the cart is empty, it randomly selects three items from the supplied menu JSON.
 */
function TakeOrder(useCart = false) {
  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      if (!menuItems.length) {
        reject(new Error("No menu items are available to order."));
        return;
      }
      const selectedItems = useCart && cart.length ? [...cart] : randomThreeItems();
      const order = {
        order_id: `FF-${Date.now().toString().slice(-6)}`,
        items: selectedItems,
        total: selectedItems.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0)
      };
      latestOrder = order;
      resolve(order);
    }, 2500);
  });
}

/** orderPrep() resolves after 1.5 seconds with the requested preparation status. */
function orderPrep() {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve({ order_status: true, paid: false });
    }, 1500);
  });
}

/** payOrder() resolves after 1 second with the requested paid status. */
function payOrder() {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve({ order_status: true, paid: true });
    }, 1000);
  });
}

/** Display the required thank-you alert after payment succeeds. */
function thankyouFnc() {
  window.alert("Thank you for eating with us today!");
}

function setOrderStep(step, message, statusText) {
  elements.orderMessage.textContent = message;
  elements.orderStatusPill.textContent = statusText;
  elements.orderStatusPill.classList.toggle("running", step > 0 && step < 4);
  elements.orderStatusPill.classList.toggle("done", step === 4);
  document.querySelectorAll(".progress-step").forEach((node) => {
    node.classList.toggle("complete", Number(node.dataset.step) <= step);
  });
}

function renderOrderSummary(order) {
  const list = order.items.map((item) =>
    `<li>${escapeHTML(item.name)} × ${item.quantity} <span>— ${formatPrice(Number(item.price) * item.quantity)}</span></li>`
  ).join("");
  elements.orderSummary.innerHTML = `
    <h4>Order ${escapeHTML(order.order_id)}</h4>
    <ul>${list}</ul>
    <p class="order-total">Total: <strong>${formatPrice(order.total)}</strong></p>
  `;
  elements.orderSummary.classList.remove("hidden");
  renderOrderHistory(order, "Preparing");
}

function renderOrderHistory(order, status) {
  if (!order) return;
  const list = order.items.map((item) => `<li>${escapeHTML(item.name)} × ${item.quantity}</li>`).join("");
  elements.orderHistoryCard.innerHTML = `
    <div class="history-order">
      <p class="eyebrow">LATEST ORDER</p>
      <h3>${escapeHTML(order.order_id)}</h3>
      <p>Status: <strong>${escapeHTML(status)}</strong></p>
      <ul>${list}</ul>
      <p>Total: <strong>${formatPrice(order.total)}</strong></p>
      <button class="random-order-button" data-view="menu">Order again <span>→</span></button>
    </div>
  `;
}

/** Run the four asynchronous steps one after another using async/await. */
async function runOrderFlow(useCart = false) {
  if (orderInProgress) return;
  orderInProgress = true;
  elements.checkoutButton.disabled = true;
  elements.orderSummary.classList.add("hidden");
  document.getElementById("orderTracker").scrollIntoView({ behavior: "smooth", block: "nearest" });

  try {
    setOrderStep(0, "Taking your order…", "Taking order");
    const order = await TakeOrder(useCart);
    renderOrderSummary(order);
    setOrderStep(1, "Your order has been received. The kitchen is getting started.", "Order received");

    const preparation = await orderPrep();
    if (!preparation.order_status) throw new Error("The kitchen could not prepare the order.");
    setOrderStep(2, "Your food is ready. Moving to payment…", "Food prepared");

    setOrderStep(3, "Your payment is being processed securely…", "Processing payment");
    const payment = await payOrder();
    if (!payment.order_status || !payment.paid) throw new Error("Payment could not be completed.");
    setOrderStep(4, "Payment successful. Your order is complete — enjoy your meal!", "Paid · Complete");
    renderOrderHistory(order, "Paid · Complete");
    cart = [];
    updateCartSummary();
    renderFoodCards(elements.foodSearch.value);
    showToast("Payment successful. Your order is complete!");
    thankyouFnc();
  } catch (error) {
    console.error("Order process failed:", error);
    elements.orderStatusPill.textContent = "Error";
    elements.orderMessage.textContent = error.message || "Something went wrong. Please try again.";
    showToast("We couldn't complete your order. Please try again.");
  } finally {
    orderInProgress = false;
    updateCartSummary();
  }
}

function openAuth(mode) {
  const isSignup = mode === "signup";
  document.getElementById("authTitle").textContent = isSignup ? "Create your account" : "Welcome back";
  document.getElementById("authDescription").textContent = isSignup
    ? "Sign up to make your next meal even easier."
    : "Log in to continue to Fork & Flame.";
  document.getElementById("authName").parentElement.classList.toggle("hidden", !isSignup);
  document.getElementById("authSubmit").textContent = isSignup ? "Create account" : "Log in";
  elements.authDialog.showModal();
}

// Event delegation handles menu buttons on both the home and menu screens.
document.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add-id]");
  if (addButton) addToCart(addButton.dataset.addId);

  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    const view = viewButton.dataset.view;
    showView(view);
    if (view === "orders") renderOrderHistory(latestOrder, latestOrder ? "Paid · Complete" : "");
  }

  const actionButton = event.target.closest("[data-action]");
  if (actionButton) {
    const action = actionButton.dataset.action;
    const messages = {
      wallet: "Your wallet is coming soon.",
      profile: "Open Signup or Login to manage your profile.",
      logout: "You are browsing as a guest.",
      blog: "Our food stories will be published here soon.",
      upcoming: "New dishes are being prepared for the menu.",
      story: "We believe every great day starts with great food.",
      social: "Follow Fork & Flame on social media — links coming soon."
    };
    showToast(messages[action] || "This section is coming soon.");
  }
});

document.querySelectorAll("[data-auth]").forEach((button) => {
  button.addEventListener("click", () => openAuth(button.dataset.auth));
});

document.getElementById("avatarButton").addEventListener("click", () => openAuth("login"));

// Use a non-submit button for the dialog close control so required form fields
// do not block closing when the user has not entered any details.
document.getElementById("closeAuthDialog").addEventListener("click", () => {
  elements.authDialog.close();
});

// Also allow users to dismiss the dialog by clicking its backdrop.
elements.authDialog.addEventListener("click", (event) => {
  if (event.target === elements.authDialog) {
    elements.authDialog.close();
  }
});
document.getElementById("orderNowButton").addEventListener("click", () => showView("menu"));
document.getElementById("viewFullMenu").addEventListener("click", () => showView("menu"));
document.getElementById("backHomeButton").addEventListener("click", () => showView("home"));
document.getElementById("placeOrderButton").addEventListener("click", () => runOrderFlow(false));
elements.checkoutButton.addEventListener("click", () => runOrderFlow(true));

elements.foodSearch.addEventListener("input", (event) => {
  renderFoodCards(event.target.value);
  if (event.target.value.trim()) showView("menu");
});

document.getElementById("mobileMenu").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});

document.getElementById("authForm").addEventListener("submit", (event) => {
  event.preventDefault();
  elements.authDialog.close();
  showToast("This is a front-end demo. Authentication is not connected yet.");
});

// Close the mobile sidebar when the user clicks outside it.
document.addEventListener("click", (event) => {
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("mobileMenu");
  if (sidebar.classList.contains("open") && !sidebar.contains(event.target) && !menuToggle.contains(event.target)) {
    sidebar.classList.remove("open");
  }
});

// Required: load the menu automatically as soon as the page is ready.
getMenu().catch(() => {
  // getMenu already displays a visible error message for the user.
});
