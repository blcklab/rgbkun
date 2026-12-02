export function run({ module, inputs }) {
  const ambient = module.createAmbient({ target: '#rgbkun-target', palette: inputs.palette,
    motion: inputs.motion, duration: inputs.duration, intensity: inputs.intensity,
    ambient: { size: inputs.size, blur: inputs.blur } });
  return () => ambient.destroy();
}
