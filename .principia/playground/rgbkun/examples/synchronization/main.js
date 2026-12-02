export function run({ module, inputs }) {
  const shared = { palette: inputs.palette, duration: inputs.duration, thickness: 3, placement: 'bottom' };
  const effects = ['#rgbkun-first', '#rgbkun-second', '#rgbkun-third'].map((target, index) => module.createLightbar({
    ...shared, target, sync: { group: 'demo-lights', offset: index === 2 ? inputs.offset : 0 },
  }));
  return () => effects.forEach(effect => effect.destroy());
}
