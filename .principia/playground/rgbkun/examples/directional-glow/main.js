export function run({ module, inputs }) {
  const effect = module.createLightbar({ target: '#rgbkun-target', placement: inputs.placement,
    palette: inputs.palette, thickness: 1.5, direction: inputs.direction, duration: 4000,
    glow: { direction: inputs.emission, extent: inputs.extent, blur: inputs.blur,
      opacity: inputs.opacity, falloff: inputs.falloff, blendMode: inputs['blend-mode'] } });
  return () => effect.destroy();
}
