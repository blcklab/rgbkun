export function run({ module, inputs }) {
  const background = module.createBackground({ target: '#rgbkun-target', palette: inputs.palette,
    motion: inputs.motion, direction: inputs.direction, duration: inputs.duration,
    intensity: inputs.intensity });
  return () => background.destroy();
}
