# The 20 AI tells

Each one alone is small. Together they are why people can tell in half a second that a model built the page. Remove every one the audit finds, then check by eye: the detector can't see tells drawn inside images.

The video's demo page is used as the running example: headphones called KOVA One.

---

## 1. Arrows on every button

**Looks like:** → or ↗ after the label on every button and link ("Get started →", "Explore specs ↗"), often an arrow icon from an icon set.
**Fix:** remove them. The label says what happens: "Order KOVA One", "See the specs".
**Not a tell:** an arrow that *is* the control (carousel previous/next, back to top).

## 2. Little dots between words

**Looks like:** words strung together with interpuncts (· or •): "Titanium · Spatial · 60h battery · Free shipping", "5 min read · Design".
**Fix:** write it as one sentence ("Milled titanium, a 60-hour battery and free delivery."). For true metadata, give it real layout: separate lines, a definition list, a table.
**Not a tell:** list bullets at the start of lines.

## 3. Overusing eyebrows

**Looks like:** a tiny all-caps, letter-spaced (often monospace) label above every heading: HOW IT WORKS, FEATURES, WHY US. The video puts this on 93% of AI pages.
**Fix:** delete them; the heading carries the section.
**Allowed:** one, small and faint, above the hero title. The video's premium version keeps one.
**Not a tell:** navigation, table headers, form labels, the small labels on the premium corner specs (they label data, not a heading).

## 4. Cream backgrounds

**Looks like:** a warm beige or off-white page, often `#F4F1EA` (also `#FAF7F2`, `#F5F1E8`, Tailwind `stone-50` / `amber-50`), sometimes as a soft gradient.
**Fix:** pure white, a true neutral, or the brand's own colour. The video's clean version went pure white; its premium hero is near-black.
**Not a tell:** a brand whose identity really is that colour (logo, packaging, signage). Ask.

## 5. One italic word in the headline

**Looks like:** one emotional word set in italic (usually serif) in the middle of the headline: "Sound worth *feeling* every day." On about half of AI sites.
**Fix:** one face and one style for the whole headline. Emphasis comes from what the sentence says.

## 6. Sparkle icons

**Looks like:** ✨, ✦ or a "sparkles" icon in buttons, badges and headings, even where nothing is AI.
**Fix:** remove them. If the product really has an AI feature, name it in words.

## 7. Everything in a card

**Looks like:** every block in a bordered or shadowed rounded box: stats, features, testimonials, FAQs. The video calls it Gemini's favourite.
**Fix:** drop the box and group with spacing, alignment and type. In the video the stats became plain numbers in a row and the features plain text columns.
**Allowed:** a container that does a job (a form, a dialog, a comparison table that needs it, the premium dock).

## 8. The word "quiet"

**Looks like:** "quiet luxury", "your quiet mornings", "quietly powerful". The video says Claude loves it.
**Fix:** delete it, or say the concrete thing instead ("isolates 34 dB").
**Not a tell:** when it literally describes sound, and even then prefer the number.

## 9. Numbered sections

**Looks like:** 01, 02, 03 above section headings or on feature items. On 17% of AI pages.
**Fix:** remove the numbers.
**Not a tell:** steps whose order truly matters (a booking process, a recipe), and numbers in a nav.

## 10. Pulsing green dots

**Looks like:** a small green dot pulsing next to "Live", "Available now", "Shipping live from Zurich", "All systems operational", on a page where nothing is live.
**Fix:** remove the dot, and usually the whole line.
**Not a tell:** a status page or app showing a real live state.

## 11. Blurry glows behind the hero

**Looks like:** soft coloured gradient orbs or blobs blurred behind the hero: light that comes from nowhere.
**Fix:** remove them. If the hero needs light, that is premium step 3: one neutral key light from one direction, with a shadow that agrees with it.

## 12. Instrument Serif

**Looks like:** Instrument Serif as the display face, AI's go-to, usually together with tell 5.
**Fix:** replace it with one deliberate typeface. For the premium hero, that's one bold sans used across the page (premium step 1). Don't swap in another trendy serif used the same way: the problem is the move, not only the font.

## 13. Coloured left borders

**Looks like:** a thick coloured bar on the left of quotes, callouts, testimonials or cards. The video calls it Claude's callout look.
**Fix:** remove the bar. Let the quote stand on type: size, weight, and the attribution under it.

## 14. Three icon cards in a row

**Looks like:** three equal boxes, each with an icon, a short title and one line of text. The video calls it the biggest tell.
**Fix:** drop the icons and the boxes. In the video the three became plain text columns: a title and one specific sentence each. Even better when the content allows: one large product image with the details beside it.

## 15. Pills above the headline

**Looks like:** a rounded badge right above the H1: "New", "v2.4 · Spatial Audio is here →", "✨ Introducing…".
**Fix:** remove it. If the news matters, it goes in the headline or the sentence under it.

## 16. The word "real"

**Looks like:** "built with real acoustics for real listeners", "real results", "real people". A filler word doing zero work, often in bold.
**Fix:** delete it, or replace it with the specific fact.
**Not a tell:** real estate, real-time.

## 17. Made-up stats

**Looks like:** 99.9%, 4.9★, 12M+, 10,000+ customers, 10x faster. Nobody measured them.
**Fix:** keep a number only if the site or the user can say where it comes from. Otherwise replace the row with true specs (the video used driver size 40mm, weight 248g, range 5–40kHz) or remove it. Never invent the replacements; ask when unsure.

## 18. Two-word sentences

**Looks like:** fragment pairs as headlines and taglines: "Built different. Ships fast." The video calls them GPT's favourite.
**Fix:** one full, specific sentence that only this business could say, for example "Tuned flat in our Zurich studio, so your mix sounds the same everywhere."

## 19. Sections fading on scroll

**Looks like:** every section slides up and fades in as you scroll (AOS, framer-motion `whileInView`, GSAP ScrollTrigger reveals, IntersectionObserver plus `.reveal` classes).
**Fix:** remove the reveal so the content is simply there. Delete the attributes, wrappers and initial `opacity: 0`, then check nothing stays invisible. Motion is saved for the one hero moment (premium step 6).

## 20. Dithering

**Looks like:** photos turned into dot or pixel patterns (dither, halftone, ASCII, pixelated shaders) so they look handmade.
**Fix:** use the actual photo, clean and sharp.
