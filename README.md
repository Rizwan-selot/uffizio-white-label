# Dynamic White-Label Preview Generator

A full-stack, single-page **Dynamic White-Label Preview Generator** styled with the **Uffizio Web Design** system (`#07163d` navigation rail, `#234292` header bar, `#1542b7` cobalt actions, `#eceef2` canvas frame, and Open Sans typography).

## Features

- **Real Live Logo Extraction (Node.js + Express + Playwright + Cheerio + Sharp)**
  - Renders target websites in headless Chromium to detect dynamic and lazy-loaded logos.
  - Inspects `<header>`, `<nav>`, and `[role="banner"]` elements via Playwright DOM evaluation and Cheerio HTML parsing.
  - Supports **PNG, JPG, WebP, external SVG, inline SVG** (including `<use>` symbol resolution and `currentColor` preservation), and **CSS `background-image`** logos.
  - Converts all relative paths to absolute URLs and preserves original colors, transparency, and aspect ratio.
  - **Strictly excludes** favicons (`.ico`, `favicon`, `apple-touch-icon`), browser tab icons, third-party social media icons, and unrelated images.
  - Returns multiple ranked logo candidates when detected so you can pick the best one, plus manual upload (PNG/JPG/WebP/SVG) as an override or fallback.
- **6 Reusable White-Label Product Templates**
  - Website
  - Admin Web Dashboard
  - Admin Mobile App
  - Driver App
  - Parent App
  - Login Screen
  - Powered by a reusable `<LogoSlot />` component (`object-fit: contain`) and `client/src/templates/registry.js` so new screens can be added easily without touching existing layouts, colors, or typography.
- **PNG Export & Full-Size Inspection**
  - Download any individual branded template preview as a 2x high-resolution PNG.
  - Expand any template into a full-size preview modal.
- **Built-in Security**
  - HTTP/HTTPS-only URL validation.
  - SSRF protection via DNS resolution and IPv4/IPv6 private/loopback/link-local CIDR blocking (including redirect hops).
  - Strict SVG sanitization (strips scripts, event handlers, foreignObject, external hrefs, and XXE declarations).
  - Request timeouts (35s hard limit) and Express rate limiting (20 requests/min/IP).

## Prerequisites

- **Node.js** 18+ (tested on Node v24.16.0)
- **npm** 9+

## Dependencies

- **Backend (`server/`)**: `express`, `cors`, `helmet`, `express-rate-limit`, `playwright`, `cheerio`, `sharp`
- **Frontend (`client/`)**: `react`, `react-dom`, `tailwindcss`, `vite`, `lucide-react`, `html-to-image`

## Installation

```bash
cd white-label-preview
npm run install:all
npm run install:browsers
```

## Startup Commands

Run the backend and frontend in two separate terminals:

**Terminal 1 — Backend (Express + Playwright on `http://localhost:4000`):**
```bash
cd white-label-preview
npm run dev:server
```

**Terminal 2 — Frontend (React + Vite on `http://localhost:5173`):**
```bash
cd white-label-preview
npm run dev:client
```

Open **http://localhost:5173** in your browser.

## Deploying Live (Render or Railway — Single URL)

This repository includes a production `Dockerfile` and `render.yaml` that build the React frontend and serve both the UI and the Express + Playwright + Sharp backend from a single container.

### Deploy on Render (Free Tier Available)
1. Go to [https://dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint** (or **Web Service**).
2. Connect your GitHub repository (`Rizwan-selot/uffizio-white-label`).
3. Render automatically detects `render.yaml` / `Dockerfile` → click **Apply / Create Web Service**.
4. Once built, share the live `https://uffizio-white-label.onrender.com` URL.

### Deploy on Railway
1. Go to [https://railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
2. Select `Rizwan-selot/uffizio-white-label`. Railway automatically detects the `Dockerfile`.
3. Under **Settings → Networking**, click **Generate Domain** to get your shareable HTTPS URL.

## Adding New Product Templates

1. Create a new component in `client/src/templates/YourTemplate.jsx` and place `<LogoSlot logo={logo} ... />` in the designated branding area(s).
2. Register it in `client/src/templates/registry.js` with `id`, `title`, `category`, `spanClass`, and `component`.
