export function run({ module, inputs }) {
  const light = module.createLightbar({
    target: '#rgbkun-target', palette: inputs.palette, motion: inputs.motion,
    direction: inputs.direction, duration: inputs.duration,
    placement: inputs.placement, thickness: inputs.thickness,
    length: `${inputs.length}%`, align: 'center',
    glow: inputs.glow ? { direction: 'inside', extent: 75, blur: 14, opacity: .4 } : false,
  });
  return () => light.destroy();
}
