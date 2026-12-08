# The six premium steps

With all 20 tells gone the page is clean but still forgettable. These six steps rebuild the hero into something that looks expensive. Do them in order.

`assets/premium-hero.html` has all six working. Port it into the site's own stack (plain CSS, Tailwind classes, a React/Vue/Svelte/Astro component), keep its structure, and swap the content.

**Collect first, from the site only, never invented:**
- the name to set huge (product or brand, one or two words);
- the cutout subject;
- 2 to 4 true specs or facts;
- the price or the one main action;
- the brand colour, if there is one.

---

## 1. Monumental type scale

Scale one bold typeface edge to edge.

- One typeface for the whole page. Headings and body can be weights of the same family.
- A heavy grotesk: weight 800–900, uppercase, tight tracking (about `-0.045em`), line-height about `0.85`. Inter Tight, Archivo, Schibsted Grotesk or Familjen Grotesk all work; pick what suits the brand. Never Instrument Serif, never an italic accent word.
- The name spans about 93% of the screen width on one line. The template's `fit()` measures and sizes it. CSS only: `font-size: clamp(6rem, 18vw, 12rem)`, with the `vw` tuned to the name's length.
- On a phone it still runs edge to edge. A long name may break into two lines, each about as wide as the screen.
- It stays the page's `<h1>`, as real text.

## 2. Image over text: break the z-axis

Float the product dead centre, overlapping the headline, for real depth.

- The giant type sits behind (`z-index: 1`), the product cutout in front (`position: relative; z-index: 2`). Part of the letters disappear behind the product: that overlap is the depth.
- The product's top edge crosses the middle of the letters, on desktop and on the phone. The template's `place()` does this. Set `--cutout-top` on `.stage` to the share of the image above the product's top edge: 0 for a tightly cropped cutout. Touching the bottom of the letters is not enough.
- The cutout is a transparent PNG, WebP or AVIF. Getting one:
  1. A transparent image already in the project.
  2. Remove the background from the best photo, using whatever this session has: a local tool such as `rembg i photo.jpg cutout.png`, or an image tool with background removal. Ask before anything that costs credits. Show the user the result.
  3. Ask the user for one.
- Never use a rectangular photo or fake the cutout with a CSS mask.
- **No physical product** (restaurant, dentist, studio, agency): the cutout is the strongest subject in their photos: the signature dish, the founder, the building, the tool of the trade.

## 3. Studio light, real shadow

Cast one directional key light and a grounded shadow.

- One key light from above (about 45°, overhead): a soft, neutral cone that brightens the stage towards the top. Never a coloured blob.
- The product agrees with that light: lit from above, with a downward `drop-shadow`, plus a grounded contact shadow (a dark, flat, blurred ellipse right under it, as if it stood on a floor).
- One light, one direction: highlights and shadows must agree.
- This replaces every glow (tell 11).

## 4. Swiss grid, 60% empty space

Pin true specs to the corners and leave the rest empty.

- The top corners carry the logo and the nav. The bottom corners carry 2 to 4 specs: a tiny uppercase label over a short value ("Driver / 40mm beryllium", "Made in / Zurich, Switzerland").
- Everything aligns to the same outer margin.
- Nothing else goes in the hero: no paragraph, no second button, no stats, no badges, no eyebrow (one faint label above the title is the most allowed).
- About 60% of the first screen stays empty. The audit reports how much is covered; aim for about 40% or less.
- Only facts the site states. Without product specs, use other facts: material, origin, size, year founded, address, opening hours (a restaurant: the address, tonight's hours, the cuisine, the chef).

## 5. Liquid glass control dock

One frosted glass dock, zero clutter.

- One frosted pill at the bottom centre holding, at most: variant swatches, the price, and one action button with a plain label (no arrow, no sparkle).
- `backdrop-filter: blur(18px) saturate(160%)`, about 7% white fill, a hairline light border, an inset top highlight, and a soft dark shadow underneath.
- It is the only container in the hero. Cards stay banned everywhere else.
- No price or variants (a service): the dock holds the one main action and at most one short fact as plain text beside it, for example "Tonight from 19:00" next to a "Book a table" button. Don't join them with a dot (tell 2).

## 6. One living hero moment

Save motion for one subtle float and a metallic light sweep.

- The only motion on the whole page: the product floats slowly (about 6s, 10–12px), its ground shadow shrinking and fading slightly in sync, and a metallic light sweep crosses the giant type every few seconds.
- The metallic face suits products in metal or glass. Otherwise set the type in the solid ink colour and keep only the sweep.
- `prefers-reduced-motion: reduce` stops all of it.
- Everything else stays still: no scroll reveals, no hover bounces, no marquees, no parallax.

---

## Colour

- The hero stage is the brand's own colour when it has one: a deep version of it, so the cutout and the type stand out.
- Without one, near-black (about `#0b0c0e`), not pure `#000`.
- Never cream (tell 4).

## The rest of the page

It inherits from the hero:
- the same single typeface;
- the same outer margins and grid;
- the same generous empty space;
- section headings without eyebrows or numbers;
- no cards;
- no motion.

Sections can stay on the stage colour or switch to white.

## Done when

- The audit shows 0 tells, and the first screen is about 40% covered or less.
- Desktop: the name spans the width, the product overlaps it, the shadow sits under the product, the specs sit in the corners, and the dock is the only control.
- Phone: the type fits, the product still overlaps it, the specs and the dock don't collide, and there is no horizontal scroll.
