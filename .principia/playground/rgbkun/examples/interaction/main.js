export function run({ module, inputs }) {
  const shared = { palette: inputs.palette, duration: 4000, thickness: 2, intensity: .35 };
  const pointer = module.createBorder({ ...shared, target: '#rgbkun-pointer', interaction: { mode: 'pointer', radius: inputs.radius, intensity: inputs.intensity } });
  const hover = module.createBorder({ ...shared, target: '#rgbkun-hover', interaction: { mode: 'hover', intensity: inputs.intensity } });
  return () => { pointer.destroy(); hover.destroy(); };
}
