# StreamVault UI Design Direction

## References

- [Uizze](https://uizze.com) — prioritize real, content-rich interface examples over generic component stacks.
- [Impeccable](https://impeccable.style) — keep the product's own visual language; remove decorative UI that competes with the task.
- [ThinkUI](https://thinkui.xyz) — use concrete product content and clear hierarchy rather than abstract placeholder panels.
- Evidence: public homepages inspected on 2026-12-11, plus screenshots of StreamVault `/` and `/browse`. Reference assets and copy are not reused.

## Direction

Keep the cinematic charcoal-and-rose identity, but make the interface feel editorial and intentional: fewer glows, fewer simultaneous labels, one obvious action, and artwork with enough contrast for its title and metadata. Browse should prioritize discovering a title; the landing page should show what the product does and move quickly into the catalog.

## Tokens

- Background: `#03040a` base, `#0c0f1e` elevated surfaces.
- Brand action: `#e11d48`, with white text; reserve purple and gold for small, meaningful states.
- Text: `#f1f5f9` primary, `#94a3b8` supporting; preserve readable contrast over imagery.
- Display/body: existing Outfit and Plus Jakarta Sans.
- Layout: wide `max-w-7xl` content, comfortable 24–64px section gutters, 16–24px surface radii.
- Motion: brief opacity/position transitions; avoid pulsing or perpetual motion except when conveying live status.

## Interface Rules

- Use one concise eyebrow at most; do not stack badges around a page title.
- Keep CTA groups wide enough for their labels and aligned consistently on desktop; stack full-width only on narrow screens.
- Use a single strong hero visual with controlled left/bottom scrims. Keep title, rating, year, and primary action in one readable cluster.
- Use restrained borders and flat surfaces; avoid nested glass cards, neon glow, and animated decorative orbs.
- Preserve keyboard focus, reduced-motion preferences, touch target size, and visible text contrast.
- Do not add screenshots, logos, or artwork from these reference sites to the product.
