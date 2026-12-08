---
name: unslop
description: Strip the 20 tells that make a website look AI-made, then rebuild its hero premium in six steps (monumental type, product cutout over the headline, studio light with a grounded shadow, Swiss grid with true specs and 60% empty space, one frosted glass dock, one living motion). Use when the user types /unslop, or gives a site (project folder, HTML file or URL) and asks to unslop it, remove AI slop, make it stop looking ChatGPT/Claude/AI-made, or make it look premium, expensive or like a $10k site. Design, UI, UX and the words on the page only, never hosting, frameworks or backend.
---

# Unslop

Two passes on one website. First remove every AI tell (20 of them), then make the hero premium (6 steps).

The rules come from a short video that took a generic AI landing page for headphones (cream background, one italic serif word in the headline, icon cards, made-up stats) and fixed it this way. Its point: with all 20 tells gone the page is clean but still forgettable. The six steps are what make it memorable.

## Scope

- **In:** layout, type, colour, imagery, spacing, components, motion, and the words on the page.
- **Out:** framework, hosting, build tools, dependencies, routing, backend, data, SEO setup, analytics. Never migrate, install or uninstall anything. When a tell comes from a library (an animate-on-scroll package), remove its use in the page and say the package can now be removed.
- **Never invent facts.** Every word, number and spec you write must come from the site or from the user.

## Input

- **A project folder or HTML file:** edit it in place. A static file is audited as it is. A framework project is audited through its dev server, started with the project's own script (`npm run dev` or similar). Commit nothing unless the user asks.
- **A live URL with no source:** rebuild it as a static copy in `./unslop-<domain>/index.html` in the current folder (same content, same order, images linked from their original URLs), then run both passes on the copy. The live site is never touched. The premium cutout needs the photo as a file: ask the user for it.
- **Nothing given:** ask for the folder, file or URL.

## Tools in this folder

| File | What it does |
|---|---|
| `scripts/audit.mjs` | `node ~/.claude/skills/unslop/scripts/audit.mjs <url\|file\|folder> --out .unslop/before`. Opens the page in headless Chrome at 1440×900 and 390×844, scrolls it like a visitor, checks all 20 tells, measures how much of the first screen is covered, and saves `hero-desktop.png`, `hero-mobile.png`, `page-desktop.jpg` and `report.json`. Each tell comes back FOUND, CHECK (look yourself) or clear. `--compare <earlier out dir>` also writes `compare.png` (before beside after). Exits 1 while any tell is found. Needs Node 22+ and an installed Chrome, Edge, Brave or Chromium. |
| `scripts/grep-tells.sh [dir]` | Lists the source lines behind each tell, so a fix lands in the component and not in built output. Noisy on purpose: it locates, the audit decides. |
| `scripts/tells.js` | The detector the audit injects. If Chrome can't be launched, paste it into a browser tool's JavaScript runner, then call `__unslop.audit()`. |
| `references/tells.md` | The 20 tells: what each looks like, the fix, and what doesn't count. |
| `references/premium.md` | The 6 premium steps with their CSS, and how to adapt them (no product, brand colour, frameworks, phone). |
| `assets/premium-hero.html` | A working hero with all six steps, to port into the site's own stack. |

The detector helps; you judge. It misses tells drawn inside images and flags some false positives, so read every screenshot it saves.

## Workflow

### 1. Audit

1. Run `audit.mjs` into `.unslop/before` and `grep-tells.sh` on the source.
2. Read `references/tells.md`, look at the screenshots, and decide each of the 20 yourself.
3. Show the user one table with all 20 rows, the clear ones included:

   | # | Tell | Found | Where |
   |---|---|---|---|
   | 1 | Arrows on every button | yes, 4 of 5 buttons | Hero CTAs, nav "Order" |

### 2. Unslop

Fix every tell found, at the source, with the fix in `references/tells.md`.

- Fix the tell, keep the content. Removing a pill or an eyebrow is fine; losing a section's information is not.
- Rewrite copy in a plain, specific voice from facts already on the site. Fragment pairs become one concrete sentence.
- Never add a number, claim, review or spec the source doesn't have. Made-up stats are replaced by true specs from the site, or removed. When it's unclear whether a number is true, ask the user.
- Don't swap one tell for another: cards into bordered list items, an arrow into a chevron, Instrument Serif into another italic serif accent.

### 3. Re-audit

Run `audit.mjs` into `.unslop/clean`. Repeat steps 2 and 3 until it reports 0 tells found. Give every remaining CHECK a one-line reason it's fine (for example: one faint label above the hero title, which is allowed).

### 4. Premium

Read `references/premium.md` and apply the six steps to the hero, in order, porting `assets/premium-hero.html` into the site's stack. The rest of the page inherits from the hero: the same single typeface, the same grid and margins, the same generous empty space, and no motion outside the hero.

### 5. Final check

Run `audit.mjs` into `.unslop/after --compare .unslop/before`. It must show:

- 0 tells. The dock is the only container, the key light the only light, the hero the only motion.
- The first screen about 40% covered or less (60% empty).
- No horizontal scroll on the phone.

Then look at `hero-desktop.png` and `hero-mobile.png`: the type spans the width, the product overlaps it, the shadow sits under the product, the specs sit in the corners, and the dock is the only control. Fix and rerun until all of it holds.

### 6. Report

Show `compare.png` and the phone screenshot, then:

- the 20-row table, before and after;
- what each of the 6 steps became on this site;
- the files changed;
- anything you needed and didn't have (a cutout, true specs, a brand colour).

Say that `.unslop/` only holds screenshots and can be deleted.

## Decisions already made with the user

- The hero gets all six premium steps. The rest of the page inherits the type, grid, empty space and the no-motion rule.
- A site with no product to float uses its strongest photo subject as the cutout (a dish, a person, the building), background removed.
- The hero stage is the brand's own colour when it has one, otherwise near-black.
- Tell 3 is about *overusing* eyebrows: one small, faint label above the hero title is allowed.
- Tell 9 is about numbers on section headings. A number in the nav is fine.
