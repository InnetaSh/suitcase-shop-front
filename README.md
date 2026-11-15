# Suitcase E-Shop

A responsive multi-page e-commerce website for luggage and suitcases based on a Figma design specification. The application is built using semantic **HTML5**, modular **SCSS** (following BEM methodology), and modern **Vanilla JavaScript (ES6+ Modules)** without any external CSS or JS frameworks.

🌐 **Live Demo:** [https://fundamentals-project-template-delta.vercel.app](https://fundamentals-project-template-delta.vercel.app)

---

## 📋 Table of Contents

- [Live Demo](#-live-demo)
- [Features & Pages](#-features--pages)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation and Running](#-installation-and-running)
- [Available Scripts](#-available-scripts)
- [Code Quality & Linting](#-code-quality--linting)
- [Technologies](#-technologies)

---

## 🌐 Live Demo

The project is deployed and available online at:
🔗 **[https://fundamentals-project-template-delta.vercel.app](https://fundamentals-project-template-delta.vercel.app)**

---

## ✨ Features & Pages

The application is structured as a multi-page web store with client-side state management using `localStorage`:

- **Homepage (`index.html`)**:
  - Interactive hero slider featuring suitcase collections with dynamic hover effects (zoom & shadow) and randomized text overlays.
  - Featured products and new arrivals loaded dynamically from local JSON data.
  - Testimonials section and quick "Add to Cart" functionality with real-time header counter updates.
- **Catalog Page (`src/html/catalog.html`)**:
  - Dynamic client-side filtering by category, color, size, and sales status with visually highlighted active filters and a "Reset" option.
  - Sorting by price (ascending / descending), popularity, and rating.
  - Real-time product search with a "Product not found" modal alert.
  - Asynchronous pagination (12 items per page) with a dynamic "Showing X–Y of Z results" counter.
  - "Top Best Sets" showcase with randomized recommendations.
- **Product Details Page (`src/html/product.html`)**:
  - Dynamic product rendering based on selected item (name, rating, price, images).
  - Interactive quantity selector (`+/-`) with validation (minimum value 1).
  - "Add to Cart" integration updating both `localStorage` and the header counter.
  - Review submission tab with feedback messages displayed without page reloads.
  - "You May Also Like" recommendation block showing 4 randomly selected products.
- **Shopping Cart Page (`src/html/cart.html`)**:
  - Item merging: groups products when name, size, and color match; keeps entries separate otherwise.
  - Interactive quantity adjustments with instant recalculation of line totals and grand total.
  - 10% discount automatically applied when order subtotal exceeds $3,000.
  - Item removal and complete cart clearing with empty-state messaging.
  - Checkout simulation with order confirmation.
  - Full persistence of cart state via `localStorage`.
- **About Us Page (`src/html/about.html`)**:
  - Company story, feature highlights, and team member profile cards.
  - Direct call-to-action link to the catalog page.
- **Contact Us Page (`src/html/contact.html`)**:
  - Interactive contact form with real-time email RegEx validation and required fields enforcement.
  - Asynchronous form submission with inline success and error notifications.
- **Global Components**:
  - **Sticky Header**: fixed at top on scroll, interactive navigation menu, real-time cart badge counter.
  - **Login Modal**: accessible via account icon, email validation, password visibility toggle.
  - **Responsive Design**: optimized across mobile (<=768px), tablet (<=1024px), and desktop (<=1440px+).

---

## 📁 Project Structure

```text
fundamentals-project-template/
├── dist/                    # Production build output (CSS and copied assets)
├── src/
│   ├── assets/              # Static assets and mock data
│   │   ├── icons/           # Categorized SVG icons (benefits, social, UI, etc.)
│   │   ├── images/          # Product and banner images
│   │   ├── data.json        # Main product catalogue JSON
│   │   └── filters.json     # Filter options JSON
│   ├── css/                 # Compiled CSS output for development
│   ├── html/                # Multi-page HTML templates
│   │   ├── about.html
│   │   ├── cart.html
│   │   ├── catalog.html
│   │   ├── contact.html
│   │   └── product.html
│   ├── js/                  # Vanilla JS ES6 modules
│   │   ├── data/            # Modular datasets (*Data.js: suitcases, team, etc.)
│   │   ├── about.js         # About page interactions
│   │   ├── cart.js          # Cart page view and rendering
│   │   ├── cartManager.js   # Centralized cart state & LocalStorage logic
│   │   ├── catalog.js       # Filtering, sorting, and pagination
│   │   ├── contact.js       # Form validation and handling
│   │   ├── header.js        # Navigation, sticky header, and auth modal
│   │   ├── home.js          # Homepage logic and slider
│   │   ├── product.js       # Product details & recommendations
│   │   └── selectManager.js # Dropdown/select UI helpers
│   ├── scss/                # Modular SCSS architecture
│   │   ├── abstracts/       # _variables.scss, _mixins.scss
│   │   ├── base/            # _reset.scss, _fonts.scss
│   │   ├── components/      # _buttons, _forms, _product-card, modals, etc.
│   │   ├── layouts/         # header.scss, footer.scss
│   │   ├── pages/           # _home, _catalog, _cart, _about, _contact, etc.
│   │   └── main.scss        # Primary SCSS entry point
│   └── index.html           # Main homepage entry point
├── package.json             # NPM dependencies, metadata, and scripts
└── README.md                # Project documentation
```

---

## ⚙️ Prerequisites

Before running this project, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (version 18.x or higher recommended)
- [npm](https://www.npmjs.com/) (bundled with Node.js)

---

## 🚀 Installation and Running

Follow these steps to set up the project locally:

1. **Clone the repository:**
   ```bash
   git clone https://autocode.git.epam.com/inneta3/fundamentals-project-template.git
   ```

2. **Navigate to the project root:**
   ```bash
   cd fundamentals-project-template
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

> 💡 **Note**: The project is launched using two primary commands: `npm install` (to install dependencies) and `npm run dev` (which watches and compiles SCSS in the background and serves the site with live reloading).

---

## 📜 Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Launches live-server and starts SCSS watch mode concurrently. |
| `npm run compile:scss` | Compiles `src/scss/main.scss` into `src/css/main.css`. |
| `npm run watch:scss` | Watches SCSS files for changes and automatically recompiles. |
| `npm run build` | Compiles production SCSS into `dist/css/` and copies all assets into `dist/assets/`. |
| `npm run lint` | Runs both ESLint and Stylelint to verify JS and SCSS code quality. |
| `npm run lint:js` | Checks JavaScript files using ESLint. |
| `npm run lint:scss` | Checks SCSS files using Stylelint. |
| `npm run lint:fix` | Automatically fixes code style issues in both JS and SCSS files. |

---

## 🔍 Code Quality & Linting

The project enforces clean code and consistent formatting using industry-standard linters:

- **ESLint**: Configured for modern JavaScript (ES6+ Modules) and browser environments, catching syntax errors, scope issues, and unused variables.
- **Stylelint**: Configured with `stylelint-config-standard-scss` for SCSS syntax verification, ensuring property consistency, eliminating duplicate declarations, and adhering to BEM naming conventions.

To verify your code before submitting:
```bash
npm run lint
```

To automatically fix formatting and autofixable issues:
```bash
npm run lint:fix
```

---

## 🛠️ Technologies

- **Markup & Layout**: Semantic HTML5, CSS Grid, Flexbox, BEM methodology.
- **Styling**: SCSS (Sass), CSS custom properties (variables), mixins, responsive media queries.
- **Scripting**: Vanilla JavaScript (ES6+ Modules, Async/Await, Fetch API, LocalStorage).
- **Tooling & Build**: npm, Sass CLI, Concurrently, Live Server, CPX2.
- **Code Quality**: ESLint, Stylelint (`stylelint-config-standard-scss`).
