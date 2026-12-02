export function run({ module, inputs }) {
  const glow = module.createGlow({ target: '#rgbkun-target', palette: inputs.palette,
    motion: inputs.motion, duration: inputs.duration, intensity: inputs.intensity,
    glow: { blur: inputs.blur, opacity: inputs.opacity, direction: 'both' },
  });
  return () => glow.destroy();
}
