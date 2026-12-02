export function run({ module, inputs }) {
  const stops = module.resolveStops(inputs.palette);
  return { colors: module.resolvePalette(inputs.palette), stops,
    gradient: module.createFlowGradient(stops, inputs.axis, inputs.interpolation) };
}
