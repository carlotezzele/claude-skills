#!/usr/bin/env bash
# unslop / grep-tells: list the source lines behind each AI tell, so a fix lands in the component
# and not in built output. Noisy on purpose: it locates, the browser audit (audit.mjs) decides.
#
#   grep-tells.sh [project dir] [max lines per tell]      defaults: .  20
set -u
root="${1:-.}"
max="${2:-20}"
[ -d "$root" ] || [ -f "$root" ] || { echo "grep-tells: no such folder: $root" >&2; exit 2; }

if command -v rg >/dev/null 2>&1; then
  search() { # $1 = flags (e.g. -i), $2 = pattern. In rg a later -g wins, so the skips come last.
    rg -n --no-heading --color never --max-columns 180 --max-columns-preview $1 \
      -g '*.{html,htm,css,scss,sass,less,js,jsx,ts,tsx,vue,svelte,astro,mdx,md,json,liquid,php,erb,njk,hbs,twig}' \
      -g '!node_modules' -g '!.git' -g '!dist' -g '!build' -g '!out' -g '!.next' -g '!.nuxt' -g '!.output' \
      -g '!.vercel' -g '!.svelte-kit' -g '!.astro' -g '!coverage' -g '!.unslop' -g '!*.min.*' -g '!*.map' \
      -g '!package-lock.json' -g '!pnpm-lock.yaml' -g '!yarn.lock' -g '!report.json' \
      -e "$2" "$root" 2>/dev/null
  }
else
  search() {
    grep -rnE $1 --binary-files=without-match \
      --exclude-dir={node_modules,.git,dist,build,out,.next,.nuxt,.output,.vercel,.svelte-kit,.astro,coverage,.unslop} \
      --include='*.'{html,htm,css,scss,sass,less,js,jsx,ts,tsx,vue,svelte,astro,mdx,md,json,liquid,php,erb,njk,hbs,twig} \
      --exclude='*.min.*' --exclude=report.json -e "$2" "$root" 2>/dev/null | cut -c1-200
  }
fi

tell() { # $1 = number, $2 = title, $3 = flags, $4 = pattern, [$5 = pattern of lines to drop]
  local hits
  hits="$(search "$3" "$4")"
  if [ -n "${5:-}" ] && [ -n "$hits" ]; then hits="$(printf '%s\n' "$hits" | grep -viE -e "$5")"; fi
  local n=0
  [ -n "$hits" ] && n=$(printf '%s\n' "$hits" | wc -l | tr -d ' ')
  printf '\n== %02d  %s  (%s lines)\n' "$1" "$2" "$n"
  [ "$n" -gt 0 ] && printf '%s\n' "$hits" | head -n "$max"
  [ "$n" -gt "$max" ] && echo "   …$((n - max)) more"
  return 0
}

echo "unslop grep-tells: $root"
tell 1  'Arrows on every button'          ''   '→|↗|↘|➔|➜|&rarr;|&#8594;|\\u2192|ArrowRight|ArrowUpRight|arrow-right|arrow-up-right|MoveRight|ChevronRight'
tell 2  'Little dots between words'       ''   '·|•|&middot;|&bull;|&#183;|\\u00b7|\\u2022'
tell 3  'Overusing eyebrows'              '-i' 'eyebrow|kicker|overline|uppercase[^"'"'"'`]*tracking-|tracking-[^"'"'"'`]*uppercase|letter-spacing:\s*0?\.[1-9][0-9]*em'
tell 4  'Cream backgrounds'               '-i' 'cream|beige|ivory|linen|parchment|eggshell|off-?white|#f4f1ea|#faf7f2|#fbf8f3|#f5f1e8|#f7f3ed|#fdfbf7|#f9f6f0|#f8f5f0|#faf8f5|#f5f0e8|#fffaf0|#fdf6e3|bg-stone-(50|100)|bg-amber-50|bg-orange-50'
tell 5  'One italic word in the headline' '-i' '<h[1-3][^\n]*<(em|i)[ >]|font-style:\s*italic|\bitalic\b'
tell 6  'Sparkle icons'                   ''   '✨|✦|✧|❇|[Ss]parkle|WandSparkles|Wand2'
tell 7  'Everything in a card'            ''   '\bcards?\b|<Card\b|\bborder\b[^"'"'"'`\n]*\brounded|\brounded[^"'"'"'`\n]*\bborder\b'
tell 8  'The word "quiet"'                '-i' '\bquiet'
tell 9  'Numbered sections'               ''   '>\s*0[1-9]\s*[<./—–-]|["'"'"'`]0[1-9]["'"'"'`]|number:\s*["'"'"']0[1-9]'
tell 10 'Pulsing green dots'              '-i' 'animate-ping|animate-pulse|@keyframes\s+(pulse|ping|blink)|status-dot|live-dot|bg-(green|emerald|lime)-[345]00'
tell 11 'Blurry glows behind the hero'    '-i' 'blur-(2xl|3xl|\[)|filter:\s*blur\(|radial-gradient|\bglow|\borbs?\b|\bblobs?\b'
tell 12 'Instrument Serif'                '-i' 'instrument[ _+-]?serif'
tell 13 'Coloured left borders'           '-i' 'border-l-([2-9]|\[)|border-left:\s*[2-9]px|border-left-width|border-inline-start'
tell 14 'Three icon cards in a row'       ''   'grid-cols-3|repeat\(\s*3\s*,'
tell 15 'Pills above the headline'        '-i' '\bbadge\b|\bpill\b|\bchip\b|announcement|rounded-full[^"'"'"'`\n]*text-(xs|sm)|text-(xs|sm)[^"'"'"'`\n]*rounded-full'
tell 16 'The word "real"'                 '-i' '\breal\b' 'real[ -]?(estate|time)'
tell 17 'Made-up stats'                   '-i' '\b\d{1,3}(\.\d)?%|\d\.\d\s*(★|⭐|/5|stars?)|\b\d+(\.\d+)?[KMB]\+|\b\d{1,3}(,\d{3})+\+|\b\d+\+\s*(customers|clients|users|teams|projects|reviews|happy)' '(radius|width|height|top|left|right|bottom|translate|opacity|gradient|calc\(|keyframes|transform|inset|scale|flex|grid|margin|padding|font-size|line-height|position|background|offset|%\s*[{,)])'
tell 18 'Two-word sentences'              ''   '\b[A-Z][a-z]+ [a-z]+\. [A-Z][a-z]+ [a-z]+\.|\b[A-Z][a-z]+\. [A-Z][a-z]+\. [A-Z][a-z]+\.'
tell 19 'Sections fading on scroll'       ''   'data-aos|aos\.(js|css)|AOS\.init|ScrollReveal|scrollreveal|data-sal|whileInView|useInView|IntersectionObserver|ScrollTrigger|\breveal\b|fade-?(in|up)|animate-on-scroll|wow\.js|data-scroll'
tell 20 'Dithering'                       '-i' 'dither|halftone|bayer|pixelat|image-rendering|ascii-?art'
echo
