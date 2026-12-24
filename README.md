# Tarangini Packaging Private Limited — FileSure MCA Filing Story

A production-quality, client-side financial intelligence application built for **FileSure** that transforms raw Ministry of Corporate Affairs (MCA) filing JSON into an auditable, plain-English business story for **Chartered Accountants (CAs)**, **Corporate Lawyers**, and **Business Owners**.

## Key Capabilities

- **60-Second Executive Story & KPIs:** Reconstructs Tarangini Packaging's journey from incorporation (Jul 2016) to ₹11.25 Cr revenue (FY 2024-25), highlighting capital raises, board changes, profitability swings, and compliance caveats.
- **Forensic Normalization Engine (`src/engine/`):**
  - Normalizes heterogeneous monetary scales (`rupees`, `lakhs`, `crores`, `*_inr`) to canonical INR internally with an instant `Auto | Cr | L | ₹` global unit switcher.
  - Parses mixed date formats (`DD/MM/YYYY` like `29/10/2019` alongside ISO `YYYY-MM-DD`) and maps event filings to Indian Financial Years (`Apr–Mar`).
  - Deduplicates identical filing IDs (`S1081`) without losing raw audit records.
  - Resolves statutory revisions (`S1171` revised FY 2021-22 statement superseding `S1166`) with exact restatement deltas.
- **Four-Tier Anomaly & Compliance Taxonomy:**
  1. **Data Errors:** Duplicate `S1081`, mixed units/dates, unsorted input array, quarantined malformed rows.
  2. **Potentially Legitimate Revisions:** `S1171` restatement of FY 2021-22 accounts (`+₹10.00 L` revenue, `-₹1.70 L` profit).
  3. **Unusual but Valid Financial Changes:** FY 2019-20 pandemic/debt loss swing (`-₹22.60 L`) and Jan 2021 filing date.
  4. **Requires Human Verification:**
     - **Suspected Unit Mislabelling (`S1239`, FY 2023-24):** Reported as `8.91 lakhs` despite `8.64%` margin consistency between `6.38 crores` and `1124.6 lakhs`. Preserved literally with a non-destructive **"Preview FY 2023-24 if Crores"** toggle.
     - **Loan Chronology Paradox (`S1190` vs `S1102`):** ₹1.20 Cr Sample Bank repayment dated `2019-06-30` precedes `2020-01-20` registration while ID `S1190` sits between late-2022 and late-2023.
     - **Missing FY 2020-21 & Annual Return Gaps:** Preserved as explicit uninterpolated gaps across charts, timeline, and the coverage matrix.
- **Resilience & Scale:** Includes a built-in **Load / Test JSON** drawer supporting file upload, paste, and 1-click presets (*Empty*, *Malformed*, *Partial Corrupt*, and *10,000-Record Stress Test*).

## Tech Stack

- **React 18 + TypeScript (strict) + Vite 6**
- **Tailwind CSS v4**
- **Recharts** + **Lucide React**
- **Vitest + React Testing Library**

## Local Development & Verification

```bash
npm install
npm run dev        # Start local dev server
npm test           # Run unit, integration, UI, and 10k-record stress tests
npm run build      # Type-check + production bundle into dist/
```

## Deployment

This application is a zero-backend static SPA (`dist/`). Deploy directly via **Vercel**, **Netlify**, or **GitHub Pages** with build command `npm run build` and output directory `dist`.
