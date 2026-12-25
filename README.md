# AuraBuy — Smart Shopping & Food Ordering Platform

AuraBuy is a full-stack web application that blends a modern **e-commerce shopping marketplace** with a **local restaurant food-ordering platform** in one warm, cohesive experience. Built with **React + Vite**, **Django REST Framework**, and **MySQL**, AuraBuy delivers persistent carts, unified order tracking, Cash on Delivery checkout, and a role-protected Admin Dashboard.

---

## Features

### Storefront & Shopping
- Dynamic product catalog fetched from MySQL across **Electronics, Fashion, Home Essentials, Beauty, and Accessories**.
- Search by name/brand, filter by category and price range, and sort by popularity, price, rating, or newest.
- Detailed product pages with gallery, stock status, quantity selector capped at available stock, customer reviews (read & write), and related products.
- Best-sellers, featured collections, popular categories, and database-driven special offers with copyable promo codes (`AURA15`, `FEAST20`, `WARM10`).

### Restaurant Food Ordering
- Separate restaurant browsing experience with search, cuisine filtering, and sorting by rating, delivery time, or delivery fee.
- Restaurant detail pages with banner hero, delivery estimates, fees, minimum order, vegetarian filter, and categorized food menus.
- Single-restaurant food bag protection with a friendly confirmation modal when switching restaurants.

### Cart, Checkout & My Orders
- Persistent MySQL cart supporting **separate Shopping Bag and Food Order Bag** tabs so retail shipping and hot food delivery checkout cleanly and transparently.
- Quantity controls enforcing live product stock limits.
- **Cash on Delivery / Pay on Delivery** checkout (no online payment gateways).
- Saved delivery address picker, promo code validation, form validation, and an Order Success screen with a unique Order ID (`AB-YYYY-XXXXX`).
- **My Orders** page with a live 5-step status tracker (`Pending` → `Confirmed` → `Preparing / Processing` → `Shipped / Out for Delivery` → `Delivered`, plus `Cancelled`) and self-service cancellation for pending/confirmed orders (restoring product stock atomically).

### Authentication & Profile
- Secure registration, login, and logout using Django password hashing (PBKDF2) and JWT authentication (`djangorestframework-simplejwt`) with token blacklisting on logout.
- Protected user routes (`/checkout`, `/orders`, `/profile`) and admin-only route (`/admin`).
- Profile management, password updates, and saved delivery address CRUD.

### Admin Dashboard
- Warm AuraBuy-themed management studio accessible only to authorized admin users (`is_staff`).
- KPI overview: total users, products, restaurants, menu items, orders, revenue (excluding cancelled), Shop vs. Food revenue split, order status breakdown, and low-stock watchlist.
- Full CRUD for **Products** (with inline quick stock adjustment), **Categories**, **Restaurants**, and **Restaurant Menus**.
- Order management with live status updates and customer directory showing order counts and total spend.

---

## Color Theme

| Token | Hex | Usage |
|---|---|---|
| Main Background | `#FFF1E6` | Warm peach page canvas |
| Primary Dark | `#3D2C2E` | Typography, primary buttons, footer |
| Accent | `#B66A50` | CTAs, badges, highlights, active states |
| Card Background | `#FFFFFF` | Product, restaurant, and content cards |
| Secondary Beige | `#E8CFC0` | Soft sections, pills, accents |

---

## Technology Stack

- **Frontend:** React 18, Vite 6, React Router 6, Lucide React, Custom CSS3 Design System (`Playfair Display` + `DM Sans`)
- **Backend:** Python 3.11+, Django 5.1, Django REST Framework 3.15, SimpleJWT, django-cors-headers, PyMySQL
- **Database:** MySQL 8.0+

---

## Project Structure

```text
AuraBuy/
├── backend/
│   ├── config/          # Django settings, URLs, WSGI/ASGI, custom exception handler
│   ├── accounts/        # Custom User model, Address model, JWT auth & user management
│   ├── products/        # Category, Product, ProductReview, SpecialOffer APIs
│   ├── restaurants/     # Restaurant & MenuItem APIs
│   ├── cart/            # Persistent MySQL Cart & CartItem APIs
│   ├── orders/          # Order, OrderItem, checkout, status tracking, admin stats & seed command
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/  # Navbar, Footer, ProductCard, RestaurantCard, OrderStatusTracker, Guards
│   │   ├── context/     # AuthContext, CartContext, ToastContext
│   │   ├── pages/       # 13 routed pages (Home, Shop, Details, Restaurants, Cart, Checkout, Admin, ...)
│   │   ├── services/    # Centralized API client with JWT refresh
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Setup Instructions

### Quick One-Step MySQL Setup (Windows PowerShell)

You can run the included interactive helper script from the project root to securely create `backend/.env`, create `aurabuy_db`, apply migrations, and seed sample data:

```powershell
.\setup_mysql.ps1
```

Or follow the manual steps below:

### 1. MySQL Database Setup
Create a MySQL database named `aurabuy_db`:

```sql
CREATE DATABASE aurabuy_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend Setup (Django)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env` with your real MySQL credentials and a strong `SECRET_KEY`:

```env
SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=aurabuy_db
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_HOST=127.0.0.1
DB_PORT=3306

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Run migrations, seed sample data, and start the backend server:

```powershell
python manage.py migrate
python manage.py seed_aurabuy
python manage.py runserver
```

The API will run at `http://127.0.0.1:8000/api/`.

### 3. Frontend Setup (React + Vite)

Open a new terminal:

```powershell
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173` in your browser. (Vite automatically proxies `/api` requests to `http://127.0.0.1:8000`.)

---

## Demo Seed Accounts

Created automatically when running `python manage.py seed_aurabuy`:

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@aurabuy.com` | `Admin@1234` |
| **Customer** | `maya@aurabuy.com` | `Customer@1234` |

---

## Key API Endpoints

| Area | Method & Endpoint | Access |
|---|---|---|
| Health | `GET /api/health/` | Public |
| Auth | `POST /api/auth/register/`, `POST /api/auth/login/`, `POST /api/auth/logout/`, `POST /api/auth/refresh/` | Public / Auth |
| Profile & Addresses | `GET/PATCH /api/auth/profile/`, `POST /api/auth/change-password/`, `CRUD /api/auth/addresses/` | Auth |
| Users (Admin) | `GET /api/auth/users/` | Admin |
| Categories | `GET /api/categories/`, `POST/PATCH/DELETE /api/categories/<id>/` | Public / Admin |
| Products | `GET /api/products/`, `GET /api/products/<slug>/`, `POST /api/products/<slug>/reviews/` | Public / Auth |
| Products (Admin) | `POST /api/products/`, `PATCH/DELETE /api/products/<id>/` | Admin |
| Special Offers | `GET /api/offers/`, `POST /api/offers/validate/` | Public |
| Reviews | `GET /api/reviews/featured/` | Public |
| Restaurants | `GET /api/restaurants/`, `GET /api/restaurants/cuisines/`, `GET /api/restaurants/<slug>/` | Public |
| Menus | `GET/POST/PATCH/DELETE /api/menu-items/` | Public / Admin |
| Cart | `GET /api/cart/`, `POST /api/cart/add/`, `PATCH/DELETE /api/cart/items/<id>/`, `POST /api/cart/clear/` | Auth |
| Orders | `GET /api/orders/`, `POST /api/orders/place/`, `GET /api/orders/<id>/`, `POST /api/orders/<id>/cancel/` | Auth |
| Orders (Admin) | `GET /api/orders/all/`, `PATCH /api/orders/<id>/status/` | Admin |
| Admin Stats | `GET /api/admin-dashboard/stats/` | Admin |

---

## Screenshots

Add screenshots of your running AuraBuy instance here:

- **Home Page:** `docs/screenshots/home.png`
- **Shop & Product Details:** `docs/screenshots/shop.png`
- **Restaurants & Menu:** `docs/screenshots/restaurants.png`
- **Cart & Cash on Delivery Checkout:** `docs/screenshots/checkout.png`
- **My Orders Tracker:** `docs/screenshots/orders.png`
- **Admin Dashboard:** `docs/screenshots/admin.png`
