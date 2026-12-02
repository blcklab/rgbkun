export function run({ module, inputs }) {
  return { axis: module.getMotionAxis(inputs.direction), reverse: module.isReverseDirection(inputs.direction),
    cycleMs: module.getEffectiveDuration(inputs.duration, inputs.speed) };
}
