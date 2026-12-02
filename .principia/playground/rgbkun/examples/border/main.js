export function run({ module, inputs }) {
  const edge = module.createBorder({ target: '#rgbkun-target', palette: inputs.palette,
    motion: inputs.motion, direction: inputs.direction, duration: inputs.duration,
    thickness: inputs.thickness, interpolation: inputs.interpolation,
  });
  // Optional exterior halo, outside the library's masked border ring.
  edge.element.style.filter = inputs.halo ? 'drop-shadow(0 0 5px #8abaff) drop-shadow(0 0 10px #536dba)' : '';
  return () => edge.destroy();
}
