/** The palette of the style guide. The values live in `styles.css`. */
export const colour = {
  ink: 'var(--color-ink)',
  deep: 'var(--color-deep)',
  sea: 'var(--color-sea)',
  foam: 'var(--color-foam)',
  leaf: 'var(--color-leaf)',
  forest: 'var(--color-forest)',
  sand: 'var(--color-sand)',
  sun: 'var(--color-sun)',
  coral: 'var(--color-coral)',
  berry: 'var(--color-berry)',
  bark: 'var(--color-bark)',
  white: 'var(--color-white)',
} as const;

/** The dark line around everything that is drawn. */
export const outline = (width: number) => ({
  stroke: colour.ink,
  'stroke-width': width,
  'stroke-linejoin': 'round' as const,
  'stroke-linecap': 'round' as const,
});
