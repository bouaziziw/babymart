# 🛠️ Setup Guide

Welcome to **Turbo BabyMart**! This guide will help you set up the project on your local machine.

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: Version 18 or higher (LTS recommended). [Download Here](https://nodejs.org/)
- **pnpm**: Recommended package manager. [Installation Guide](https://pnpm.io/installation)
- **Git**: Version control system. [Download Here](https://git-scm.com/)
- **MongoDB**: Local installation or MongoDB Atlas account. [Get Started](https://www.mongodb.com/)

## 📦 Installation & Setup

After purchasing, you will receive a `babymart-v2.zip` file.

1.  **Unzip the file**: Extract the contents to your desired location.
2.  **Open terminal**: Navigate to the project folder.
    ```bash
    cd babymart-v2
    ```

### Using pnpm (Recommended)

We highly recommend using `pnpm` for its speed and efficiency in monorepos.

1.  **Install dependencies**:
    ```bash
    pnpm install
    ```
2.  **Start development server**:
    ```bash
    pnpm dev
    ```

### Using other package managers

If you prefer `npm`, `yarn`, or `bun`, you can use them as well, but `pnpm` is the default.

**npm:**

```bash
npm install
npm run dev
```

**yarn:**

```bash
yarn install
yarn dev
```

**bun:**

```bash
bun install
bun run dev
```

---

## 🔐 Environment Configuration

You must configure the environment variables for each application before running the project.

### 1. Rename `.env.example` files

In each of the following directories, rename `.env.example` to `.env`:

- `apps/web/.env`
- `apps/admin/.env`
- `apps/api/.env`
- `apps/mobile/.env`

### 2. Configure API Keys

Open each `.env` file and fill in your credentials.

#### **Backend (`apps/api/.env`)**

| Variable             | Description                | Where to get it                                          |
| :------------------- | :------------------------- | :------------------------------------------------------- |
| `MONGO_URI`          | MongoDB Connection String  | [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)     |
| `JWT_SECRET`         | Secret key for JWT tokens  | Generate a random string                                 |
| `STRIPE_SECRET_KEY`  | Stripe Secret Key          | [Stripe Dashboard](https://dashboard.stripe.com/apikeys) |
| `CLOUDINARY_*`       | Cloudinary Credentials     | [Cloudinary Console](https://console.cloudinary.com/)    |
| `Check .env.example` | **See file for full list** |                                                          |

#### **Web Storefront (`apps/web/.env`)**

| Variable                 | Description            | Where to get it                                          |
| :----------------------- | :--------------------- | :------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`    | Backend URL            | `http://localhost:8000` (local)                          |
| `NEXT_PUBLIC_STRIPE_*`   | Stripe Publishable Key | [Stripe Dashboard](https://dashboard.stripe.com/apikeys) |
| `NEXT_PUBLIC_FIREBASE_*` | Firebase Config        | [Firebase Console](https://console.firebase.google.com/) |

#### **Admin Dashboard (`apps/admin/.env`)**

| Variable                   | Description     | Where to get it                                          |
| :------------------------- | :-------------- | :------------------------------------------------------- |
| `VITE_NEXT_PUBLIC_API_URL` | Backend URL     | `http://localhost:8000` (local)                          |
| `VITE_FIREBASE_*`          | Firebase Config | [Firebase Console](https://console.firebase.google.com/) |

---

## 📱 Mobile App Setup

For the React Native mobile app:

1.  Navigate to the mobile directory:
    ```bash
    cd apps/mobile
    ```
2.  Install iOS pods (Mac only):
    ```bash
    cd ios && pod install && cd ..
    ```
3.  Run on Android/iOS:
    ```bash
    pnpm android
    # or
    pnpm ios
    ```

## 🚀 Deployment

Refer to `docs/PRODUCTION_READY.md` for deployment instructions.
