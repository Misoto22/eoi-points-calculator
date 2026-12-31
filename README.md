<div align="center">

# Australia EOI Points Calculator

<img width="2160" height="2160" alt="878_2x_shots_so" src="https://github.com/user-attachments/assets/f23703cf-0cf8-4848-ab24-82fc6c9a37aa" />

*A comprehensive tool for calculating Expression of Interest points for Australian immigration, featuring real-time calculations, bilingual support, and modern responsive design.*

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)

</div>

## ✨ Features

- 📊 **Real-time Calculation**: Instant EOI points calculation based on current immigration rules
- 🧭 **Multiple Skills Assessments**: Hold several nominated occupations side by side — shared criteria (age, English, education, partner, bonuses) apply to all, while work experience and Professional Year are entered per occupation
- 🗺️ **Per-state Pathways**: 189 / 190 / 491 evaluated per assessment, including each state & territory's own 190/491 occupation list — the tool tags which states can nominate your occupation
- 📅 **Score Timeline**: Enter real months (birth, work start, test/assessment dates) to project your score over the next 5 years — age-bracket drops, work milestones, and credential expiries (English test, skills assessment per authority, NAATI CCL) plotted on a step chart
- ⚖️ **Current vs 2027 Points Test**: Score the same answers under the current test and the one starting 1 July 2027, with the change per factor and per visa. Unpublished values are shown as ranges (see [`docs/POINTS-TEST-2027.md`](docs/POINTS-TEST-2027.md))
- 🖼️ **Share Card Export**: Generate a light or dark PNG summary card of your result
- 🌐 **Bilingual Support**: Full support for English and Simplified Chinese (简体中文)
- 📱 **Responsive Design**: Optimized for all devices from mobile to desktop
- 🎨 **Dark/Light Mode**: System preference detection with manual override
- 🔗 **Shareable Links**: Full form state encoded in the URL for one-click sharing
- 💾 **Persistent Storage**: Form data saved locally for convenience
- 🔍 **SEO Optimized**: Complete Open Graph and Twitter Cards integration, with a dynamic per-score OG image for shared links

All point values, pathway rules and per-state occupation lists live in `src/data/` (`pointsCriteria.ts`, `pointsCriteria2027.ts`, `skillLevels.ts`, `occupations.ts`, `stateLists.ts`) — nothing is hardcoded in the UI or the calculation engine.

## 🛠️ Tech Stack

<div align="center">

| Category       | Technologies                             |
|----------------|------------------------------------------|
| **Framework**  | Next.js 16 (App Router)                |
| **Language**   | TypeScript 6 (Strict Mode)             |
| **UI Library** | React 19, folio, Lucide icons          |
| **Motion**     | Motion (`motion/react`), CSS           |
| **Styling**    | Tailwind CSS 4 (CSS-first config)      |
| **Type**       | Host Grotesk + Inter + system Chinese  |
| **Export**     | Canvas share-card renderer             |
| **i18n**       | i18next + react-i18next                |
| **Testing**    | Vitest                                 |
| **Deployment** | Vercel                                  |

</div>

### Styling notes

- `src/styles/theme.css` holds the theme: every colour, corner and shadow, in light and dark.
- Components come from [`@misoto22/folio`](https://github.com/Misoto22/folio), which reads the names in `theme.css`. `globals.css` must import its stylesheet first.
- TypeScript stays on 6.x and ESLint on 9.x until `eslint-config-next` and its plugins support newer majors.

## 🚀 Getting Started

### Prerequisites

- Node.js 22.12 or later (Vitest 5 requires it; the app itself runs on 20.9+)
- npm

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Misoto22/eoi-points-calculator.git
   cd eoi-points-calculator
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## 📦 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run test` - Run the Vitest unit suite

## 🌐 Deployment

Deployment runs **through the GitHub Actions pipeline** (`.github/workflows/ci.yml`): every push to
`main` is type-checked, tested and built, then deployed to Vercel production; pull requests get preview
deployments. See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the one-time secret setup
(`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`).

- Production: [https://eoi-calculator.misoto22.com](https://eoi-calculator.misoto22.com) (Chinese: [/zh](https://eoi-calculator.misoto22.com/zh))
