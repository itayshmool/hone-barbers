# HONE Barbers — Claude Code Handoff

Copy everything below the line into Claude Code to finish the site.

---

I have a Wix Headless site for **HONE Barbers** (a barber shop in Bermondsey, London) that's been provisioned, mostly built, and deployed via Cowork — but it needs verification and a few finishing touches. I'm handing off to you to take it across the line.

## The business

- **Name:** HONE Barbers
- **Tagline:** Sharpened to perfection.
- **Location:** 78 Bermondsey Street, London SE1 3UD
- **Phone:** +44 20 7403 0078
- **Email:** hello@honebarbers.co.uk
- **Hours:** Tue–Sat 9:00–19:00, closed Sun & Mon

## Stack & identifiers

- **Project root:** `/Users/itays/dev/wix/headless/hone-barbers/`
- **Stack:** Astro + React, `@wix/astro` + `@wix/astro-pages` + `@wix/cloud-provider-fetch-adapter`
- **Wix App ID:** `d542c334-325b-4f50-8bbb-49ee173a92b5`
- **Wix Site ID:** `59f81b1d-9ef5-4688-a572-178fb96b2c0f`
- **Dashboard:** https://manage.wix.com/dashboard/59f81b1d-9ef5-4688-a572-178fb96b2c0f
- **Deployed URL:** https://honebarber-56ddb1e9-itayshmool.wix-site-host.com/
- **Reference projects** (working deployed Wix Headless sites in the same repo):
  - `/Users/itays/dev/wix/headless/grndstudio/` — fitness, full stack
  - `/Users/itays/dev/wix/headless/ember/` — restaurant, minimal
- **Lessons-learned doc:** `/Users/itays/dev/wix/headless/cowork-lessons-learned.md` (read this if anything goes sideways with provisioning or CDN routing)

## What's already done

**Wix-side (via Wix REST API):**
- Wix Bookings, Blog, and Forms apps installed
- 4 booking services seeded under a "Barbering" category, all APPOINTMENT type, in-person GBP payments, assigned to the default staff member:
  - Classic Cut — £25 / 30 min
  - Skin Fade — £30 / 45 min
  - Hot Towel Shave — £20 / 30 min
  - The Full Works — £45 / 60 min
- 3 blog posts published (slugs in parens):
  - "How to Keep Your Fade Sharp Between Visits" (`how-to-keep-your-fade-sharp-between-visits`)
  - "The HONE Story — Six Years on Bermondsey Street" (`the-hone-story-six-years-on-bermondsey-street`)
  - "Summer Styles 2026 — What's Trending in the Chair" (`summer-styles-2026-what-s-trending-in-the-chair`)

**Local project (already written, 15 source files):**
- `src/consts.ts` — site info + hardcoded services list
- `src/styles/global.css` — full brand palette tokens, typography, base styles
  - Background `#F5F2ED`, ink `#1A1A1A`, accent `#A0522D` (copper), mute `#6B6560`, rule `#D6D0C4`
  - Serif headings (Times New Roman/Georgia), system sans body, all-caps eyebrows
- `src/layouts/Layout.astro` + `src/layouts/BlogPost.astro`
- `src/components/`: `Navigation.astro`, `Footer.astro`, `FormattedDate.astro`, `ContactForm.tsx`, `RicosViewer.tsx`
- `src/lib/blog.ts` — wraps `@wix/blog` queryPosts / getPostBySlug
- `src/pages/`: `index.astro` (home), `services.astro`, `blog/index.astro`, `blog/[...slug].astro`, `contact.astro`
- `public/favicon.svg`

The site was successfully deployed with `npx wix build && npx wix release`. The release output reported "Site published on https://honebarber-56ddb1e9-itayshmool.wix-site-host.com".

## What needs your attention

### 1. Verify the deployment actually renders (highest priority)
I couldn't confirm whether the live URL renders properly — the verification fetch came back empty. Please:

- `curl -sI https://honebarber-56ddb1e9-itayshmool.wix-site-host.com/` — confirm 200, check for `x-wix-kore-duration` header (presence = CDN is correctly routing to K8s; absence + plain 404 = HEADLESS_OAUTH routing issue, see lessons-learned doc).
- Open each page in a browser and verify:
  - `/` — hero "Sharpened to perfection.", 4 service cards, story strip, recent posts, visit/hours footer
  - `/services` — 4 numbered service rows with prices
  - `/blog` — 3 published posts in a grid
  - `/blog/how-to-keep-your-fade-sharp-between-visits` (and the other two slugs)
  - `/contact` — info + form-or-fallback
- Check browser devtools console for runtime errors.

If pages 5xx or blank, run `npx wix dev` locally to debug — most likely culprits are SDK auth (verify `.env.local` matches `wix.config.json`), missing dep, or an Astro SSR error in one of the page scripts.

### 2. Wire up the contact form

The Wix Forms REST API rejects `createForm` on a brand-new headless site with `UNSUPPORTED_FORM_NAMESPACE` until any form is touched in the dashboard once — known activation quirk. The contact page (`src/pages/contact.astro`) already gracefully falls back to showing email + phone when no form exists.

To complete the form:

1. Go to https://manage.wix.com/dashboard/59f81b1d-9ef5-4688-a572-178fb96b2c0f/forms and click "+ New Form" (any template) — this activates the `wix.form_app.form` namespace.
2. Once activated, create the proper form via the Wix REST API (the namespace will now accept it). Required fields per the original spec:
   - Full name (required, `CONTACTS_FIRST_NAME`)
   - Email (required, `CONTACTS_EMAIL`)
   - Phone (optional, `CONTACTS_PHONE`)
   - Service interest — dropdown: Classic Cut, Skin Fade, Hot Towel Shave, The Full Works, Not sure yet
   - Preferred day — dropdown: Tuesday, Wednesday, Thursday, Friday, Saturday, No preference
   - Message — optional textarea (use `TEXT_INPUT` componentType; `LONG_TEXT_INPUT` is rejected per Wix docs)
   - Submit button
3. Each dropdown option must have a unique GUID `id` (this caught me — easy to forget).
4. Form namespace must be `wix.form_app.form`. Use endpoint `POST https://www.wixapis.com/form-schema-service/v4/forms`. Refer to https://dev.wix.com/docs/api-reference/crm/forms/skills/create-form for the full request shape.
5. After creating the form, `src/pages/contact.astro` will auto-pick it up via the `listForms` call at the top — no code change needed, just rebuild + release.

### 3. Optional polish

- The home + blog + services pages currently have no images. The reference projects use `static.wixstatic.com` images uploaded via the Media Manager. Consider importing 3–5 stock photos (barbershop interior, classic cut shot, shaving setup) via `POST https://www.wixapis.com/site-media/v1/files/import` and adding them to: hero background, blog post cover images, and an "about" decorative slot.
- Blog posts have no cover images right now — they'd look better in the listing grid with them.
- Consider adding an `og:image` meta tag in `Layout.astro` once images exist.
- The favicon is a minimal SVG with "H&" in copper italic — fine but trivial to upgrade.

### 4. Deploy after any change

```bash
cd /Users/itays/dev/wix/headless/hone-barbers
npx wix build && npx wix release
```

The deploy URL pattern is stable across releases (`honebarber-56ddb1e9-itayshmool.wix-site-host.com`).

## Critical gotcha: don't re-provision

**Do NOT run `npm create @wix/new` again** — the site is already linked correctly with a HEADLESS_OAUTH-enabled app. Running create-new again would either fail (existing wix.config.json) or create a second site and you'd have to start over. If `wix.config.json` is missing or `.env.local` is broken, restore from the values above rather than re-provisioning.

## Want a quick mental model?

- **Local Astro code** (`src/`) is the rendered frontend. It runs on Wix's K8s cluster as SSR.
- **Wix-side data** (Bookings services, Blog posts, Forms) lives in the Wix backend and is fetched by the Astro code at request time via the `@wix/*` SDKs.
- **`wix.config.json`** binds local code to the app+site IDs. **`.env.local`** holds the OAuth client credentials. Both were generated by `headless link`.
- **CDN routing** depends on the app having a `HEADLESS_OAUTH` component (provisioned automatically by `headless link`; impossible to add via REST API after the fact).

Start with step 1 (verify deployment). Report back what you find.
