export function run({ module, inputs }) {
  const { palette = 'aurora', duration = 4000, motion = 'flow' } = inputs;
  const shared = { palette, duration, motion };
  const effects = [
    module.createLightbar({ ...shared, target: '#line', placement: 'bottom', thickness: 2, glow: true }),
    module.createBorder({ ...shared, target: '#border', thickness: 2 }),
    module.createGlow({ ...shared, target: '#glow', intensity: .65, glow: { blur: 18, opacity: .5 } }),
    module.createBackground({ ...shared, target: '#background', intensity: .28 }),
    module.createAmbient({ ...shared, target: '#ambient', intensity: .55, ambient: { size: 50, blur: 22 } }),
    module.createText({ ...shared, target: '#text' }),
  ];
  return () => effects.forEach(effect => effect.destroy());
}
