export function run({ module, inputs }) {
  let effect;
  let alternate = false;
  const listeners = [];
  const status = document.querySelector('#rgbkun-status');
  const render = () => {
    const state = effect?.getState() ?? 'destroyed';
    status.textContent = `Controller: ${state}`;
    for (const id of ['rgbkun-update', 'rgbkun-pause', 'rgbkun-play', 'rgbkun-destroy']) document.getElementById(id).disabled = state === 'destroyed';
    document.getElementById('rgbkun-mount').disabled = state !== 'destroyed';
  };
  const mount = () => {
    if (effect && effect.getState() !== 'destroyed') return;
    effect = module.createRGB({ target: '#rgbkun-target', surface: 'border', palette: inputs.palette,
      thickness: 2, duration: 4000, speed: inputs.speed, autoPause: inputs['auto-pause'] });
    alternate = false;
    render();
  };
  const bind = (id, action) => {
    const button = document.getElementById(id);
    const handler = () => { action(); render(); };
    button.addEventListener('click', handler);
    listeners.push(() => button.removeEventListener('click', handler));
  };
  bind('rgbkun-update', () => { alternate = !alternate; effect.update({ palette: alternate ? 'sunset' : inputs.palette }); });
  bind('rgbkun-pause', () => effect.pause());
  bind('rgbkun-play', () => effect.play());
  bind('rgbkun-destroy', () => effect.destroy());
  bind('rgbkun-mount', mount);
  mount();
  return () => { listeners.forEach(remove => remove()); effect?.destroy(); };
}
