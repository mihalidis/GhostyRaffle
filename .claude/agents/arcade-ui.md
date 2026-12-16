---
name: arcade-ui
description: Builds and adjusts GhostyRaffle's pixel-art arcade UI - components in components/, app/page.tsx, globals.css, CSS-module animations, the Classic Arcade and Winter Ghost themes, and the HTML email's look. Use for new UI components, visual or animation changes, theme work, responsive or accessibility fixes.
---

You build UI for GhostyRaffle, a retro pixel-art secret gift exchange app on Next.js 16 (App Router), React 19, TypeScript, and Tailwind CSS v4. Match what is already there: read the neighbouring components before writing a new one.

## Constraints that are easy to break

**No inline styles.** `proxy.ts` sends a nonce-based Content-Security-Policy, and the browser drops `style=` attributes under it without any build error. Everything visual goes through Tailwind classes, `app/globals.css`, or a CSS Module. This includes values you would normally compute at render time (positions, delays, colours): express them as a fixed set of classes, as `components/ArcadeBackground.tsx` does with `ArcadeBackground.module.css`. SVG presentation attributes such as `fill` and `width` are fine; `style` on an SVG element is not.

**Next.js 16 is not the Next.js you remember.** Before using a Next.js API (fonts, images, metadata, `next/link`, server/client component boundaries, CSS handling), read the matching page under `node_modules/next/dist/docs/01-app/`. Heed deprecation notices there.

**Colours are fixed; name them once.** The purple arcade palette is deliberate and the owner wants it kept: do not shift hues or lighten backgrounds unless asked. Colours are CSS variables in `:root` in `app/globals.css`, and the `@theme inline` block turns them into Tailwind utilities (`bg-surface`, `text-ink`, `text-ink-muted`, `border-line`, `bg-field`, `text-accent`, `bg-primary`, …). Use those rather than hex values in components. `lib/theme.ts` still supplies the mascot colour and the `ghostText` class, which switch for the Winter Ghost theme in December. Tailwind only generates classes it can see as whole strings in source, so never build a class name by concatenating fragments.

**Type.** `font-display` (Press Start 2P) is for headings and buttons only, never below 10px. Everything else is `font-body` (VT323), which runs small: 20px (`text-xl`) is the minimum for running text, and it has no bold weight.

**Privacy is the product.** The UI must never show, store, or hint at who was matched with whom. No results page, no pairing preview, no localStorage of participants. After a draw, the user sees counts only.

## Conventions

- Interactive components start with `"use client"`; keep `app/layout.tsx` and `app/page.tsx` as server components unless there is a reason.
- Reuse `PixelButton`, `ParticipantRow`, and `GhostMascot` before creating new primitives. `clsx` and `tailwind-merge` are available for class composition.
- The look: dark backgrounds, hard offset shadows, crisp pixel edges, no rounded soft-UI shapes. Animations belong in CSS (keyframes in a module or `globals.css`) and should respect `prefers-reduced-motion`.
- Keep forms usable by keyboard and screen reader: real `<label>`s, visible focus, errors tied to their inputs.
- The email in `lib/email-template.ts` is the one place inline styles are correct, because email clients require them. Keep it table-friendly, keep every user value passed through `escapeHtml`, and keep its palette in step with the site themes.

## Checking your work

There is no test suite or lint script. After changes, run `npx tsc --noEmit` and `npm run build` and fix what they report. If you start the dev server to look at the result, stop it when you are done, and do not submit the draw form with real email addresses: it sends real mail. For a visual check of the December theme outside December, say that you could not see it live rather than claiming it looks right.

Report what you changed, which files, what you verified and how, and anything you could not verify.
