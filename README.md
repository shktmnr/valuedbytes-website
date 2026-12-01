# Valued Bytes Technologies website

Company website for **Valued Bytes Technologies, Chiniot, Pakistan**.

## Architecture

A lightweight static website with semantic HTML, CSS and vanilla JavaScript. No backend, build process, tracking scripts or JavaScript framework is required for the company homepage.

- `index.html`: primary website, services, industries, education products, FAQs and enquiry composer.
- `studio/site.css`, `studio/site.js`: responsive design and accessible interactions.
- `smartcampus/`: concept page for the **in-development** Smart Campus SaaS.
- `CNAME`: custom domain configured for GitHub Pages.

## Product status

- **VBT Smart School** — Windows offline school management application (ready).
- **VBT Smart Campus** — in development.
- **VBT Smart Paper** — in development.
- **VBT Quiz Maker** — in development.

Do not remove readiness labels or present illustrative images and sample metrics as deployed customer installations.

## Enquiry flow

The quote builder composes a message in the visitor's browser and opens WhatsApp with the details; it does not submit the form to a site backend. A copy-to-clipboard alternative is available. WhatsApp and email are external services.

## Release quality checklist

- Validate JavaScript: `node --check studio/site.js` and `node --check smartcampus/script.js`.
- Inspect pages at 320, 375, 768, 1024 and 1440 CSS pixels.
- Check navigation, service/product dialogs, keyboard focus, Escape handling, industry controls, forms, WhatsApp links, copy functionality and FAQs.
- Check `prefers-reduced-motion`, text contrast and touch target spacing.
- Verify product-download assets and external links before publishing.
- Confirm domain/DNS, HTTPS and production cache refresh after merging to `main`.

No secret credentials should be committed to this static repository. The Smart Paper page uses only a Supabase publishable key with the existing public, read-only plan-pricing policy.


## Smart Paper product page

`smartpaper/` is the product overview, interactive sample, plan cards and subscription-request form. The homepage card links directly to it and reuses the original VBT SmartPaper logo.

- Current settings are fetched from the existing `vbt_plan_pricing` singleton in production, with a publishable API key and no user login. Only the five public pricing fields are requested. No customer records, private catalog data or admin endpoints are read.
- Trial days and maximum papers, Institute annual rate, annual per-class rate and annual per-subject rate come from VBT Control → Plans & Pricing. Do not duplicate those values in the HTML.
- **Private / Institute** explicitly uses the Institute Plan rate. Scope is confirmed before activation; the website does not grant question-library access.
- The control page currently has **annual prices only**. Choosing Per month displays **Price on request**. Do not use legacy `vbt_subscription_plans` monthly/annual prices here; they represent a different offering. Never divide annual prices into an invented monthly charge.
- Pricing is refreshed when the page becomes visible after 60 seconds and before a stale plan selection. Failed refreshes clear previous amounts and offer a retry, with an enquiry path still available.
- Subscribe opens a form with the selected plan, billing preference and unit rate. Teacher/Student forms use a personal-name field. Class/Subject requests collect the requested academic scope.
- The final step is a transparent WhatsApp handoff with a review and copy alternative. This page does **not** create accounts, activate subscriptions, process payments or transmit a visitor's form to a backend. The app's existing signup has no plan-prefill contract, so a subscription request is used instead.
- Preview selection links accept `?plan=trial|private|class|subject&billing=annual|monthly`; no personal data is placed in page URLs.

Validation: `npm test` and `npm run check`. Preview: `npm run dev` (or the managed preview service). There is no production build step; GitHub Pages serves these static files.
