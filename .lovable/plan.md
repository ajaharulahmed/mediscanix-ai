All four areas selected — too much for one safe pass. Proposing a phased plan so each phase ships verified.

## Phase 1 — UI Refactor (this turn)
- Remove duplicate "Vegetable Guide" button from `ActionDashboard.tsx`.
- Merge Fruit Nutrition + Vegetable Guide into a single **Nutrition Guide** card (🥗 icon, gradient lime→amber). Clicking opens a unified modal at `/nutrition-guide` (route-driven, instant transition).
- Keep **Food Calories** as a distinct button (already exists).
- Build `NutritionGuideModal.tsx` with unified search input ("Search any fruit or vegetable…"), AI output rendered in a **Neumorphic card** containing:
  - Data table (Vitamins, Minerals, Protein, Fiber, Calories per serving)
  - Visual analytics: horizontal progress bars (% RDA) for each nutrient, side-by-side on desktop / stacked on mobile
  - Sections: Health Impact, Pros vs Cons, Best Practices, mandatory medical disclaimer
- Add `/nutrition-guide` route in `App.tsx` for deep-linking; modal also opens via dashboard click.
- Wire AI: new `nutrition-guide` edge function (Gemini Flash, sanitized input, rate-limited 30/hr, JWT-checked, language-aware) returning structured nutrition + benefits + side effects + best time.
- Apply same visual-analytics treatment to `FoodCaloriesModal` results (progress bars for macros vs daily target).
- All new strings added to `i18n/translations.ts` so language toggle works.
- Bump footer/branding to **v0.2.1**.

## Phase 2 — Per-route SEO + sitemap (next turn)
- Add `<Helmet>` to `Index`, `ResetPassword`, `NotFound` with unique title/description/canonical/og:url/og:type. (Provider already added previously.)
- Update `public/sitemap.xml` to include `/nutrition-guide`.
- Confirm `index.html` static canonical removed to avoid dual-canonical conflict.

## Phase 3 — Accessibility + LCP (next turn)
- Audit `HeroSection.tsx`: add `fetchpriority="high"` + `loading="eager"` + explicit width/height to hero img; preload tag in `index.html`; ensure headline uses semantic `<h1>` with `text-foreground` token.
- Sweep low-contrast `text-muted-foreground/50` and arbitrary gray colors → semantic tokens meeting WCAG AA.
- Bump tap targets to `min-h-11 min-w-11` on icon-only buttons.

## Phase 4 — Sample PDFs + GSC verify (needs user action)
- Generate sample PDFs (analytics, activity, audit, feedback, blood-donor) to `/mnt/documents/` via headless script using existing `src/lib/pdf.ts` watermark logic, surfaced as `<presentation-artifact>`.
- Add vitest spec verifying Feedback CSV/PDF export rows match active filter+search state.
- Google Search Console: I'll fetch a verification token, inject the `<meta>` into `index.html`, ask you to publish, then call verify + add site + submit sitemap.

## Skipped (not in selected priorities)
- Forgot-password e2e harness with mocked email/OTP. Tell me later if you want that.

## Technical notes
- New edge function: `supabase/functions/nutrition-guide/index.ts` — same shape as `food-calories`, schema includes `vitamins[]`, `minerals[]`, `macros`, `benefits[]`, `side_effects[]`, `best_time`, `consumption_tips`, `disclaimer`.
- Progress bars: use existing `@/components/ui/progress` with `value` clamped 0-100 from AI's percent_rda fields.
- Modal route pattern: keep modal-first UX, add `useEffect` in `Index` that opens NutritionGuideModal when `pathname === "/nutrition-guide"` so deep-links work without a separate page component.

**Approve to start Phase 1 now.** I'll deliver Phases 2-4 in subsequent turns to keep each verified.