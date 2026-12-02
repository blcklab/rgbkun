export function run({ module, inputs }) {
  const text = module.createText({ target: '#rgbkun-target', palette: inputs.palette,
    motion: inputs.motion, direction: inputs.direction, duration: inputs.duration,
    interpolation: inputs.interpolation });
  return () => text.destroy();
}
