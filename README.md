# Fork & Flame — Restaurant Ordering Website

A responsive two-screen restaurant website based on the supplied reference images. It uses the uploaded `json.json` file as the source for the 25 menu items.

## Project files

- `index.html` — Home page, menu page, order history area, and sign-up/login dialog.
- `styles.css` — Dark restaurant-themed layout and responsive styling.
- `script.js` — Loads menu JSON, renders food cards, manages the cart, and handles the promise-based order flow.
- `json.json` — Food item data supplied for the assignment.

## Run locally

The project uses `fetch()` to load `json.json`, so open it through a local web server instead of double-clicking `index.html`.

### Option 1: VS Code Live Server

1. Open this folder in VS Code.
2. Install or enable the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.

### Option 2: Python

From this folder, run:

```bash
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Required functions

1. `getMenu()` — fetches and displays the supplied JSON menu on page load.
2. `TakeOrder()` — returns a Promise resolved after 2,500 ms. By default, it randomly selects three menu items. The separate cart-checkout button passes the cart into the same function.
3. `orderPrep()` — returns `{ order_status: true, paid: false }` after 1,500 ms.
4. `payOrder()` — returns `{ order_status: true, paid: true }` after 1,000 ms.
5. `thankyouFnc()` — displays the required thank-you alert after successful payment.

The order flow uses `async/await` to run these steps sequentially. Error handling is included for menu loading and order processing.

## Notes

- Prices and food images come from the supplied JSON data and are displayed as provided.
- Signup and Login are front-end demo interactions only; no authentication service is connected.
- Food images are loaded from the image URLs in the JSON file, so an internet connection is needed for those images.
