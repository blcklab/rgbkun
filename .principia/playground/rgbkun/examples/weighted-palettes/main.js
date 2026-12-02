export function run({ module, inputs }) {
  const colors = ['#ff4266', '#32e7d2', '#8b63ff'];
  const shared = { duration: 4000, thickness: 5, placement: 'bottom', interpolation: inputs.interpolation };
  const even = module.createLightbar({ ...shared, target: '#rgbkun-even', palette: colors });
  const weighted = module.createLightbar({ ...shared, target: '#rgbkun-weighted', palette: [
    { color: colors[0], position: 0 }, { color: colors[1], position: inputs.position }, { color: colors[2], position: 80 },
  ] });
  return () => { even.destroy(); weighted.destroy(); };
}
