# BudgetWise Website

Marketing and landing page for the BudgetWise budgeting app. Features a modern design with dark/light theme toggle and particle animation background.

## Pages

- Homepage with features overview and pricing
- FAQ page
- Privacy Policy
- Terms of Service

## Tech Stack

- HTML, CSS, JavaScript
- Dark/Light theme toggle
- Particle animation (Canvas API)

## Getting Started

Open `index.html` in your browser, or serve with any static file server:

```bash
npx serve .
```

## Languages, search and AI

The site is in English, French (`/fr/`) and German (`/de/`). The French and German
pages, the search tags in each page's `<head>`, `sitemap.xml`, `robots.txt`,
`llms.txt` and `llms-full.txt` are all made by one script:

```bash
node i18n/build.mjs
```

The site address, app address and contact email live in `site.config.mjs`.
See `i18n/README.md` for details.
