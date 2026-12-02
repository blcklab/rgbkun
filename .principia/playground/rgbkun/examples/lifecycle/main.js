export function run({ module, inputs }) {
  let effect;
  let alternate = false;
  const listeners = [];
  const status = document.querySelector('#status');
  const render = () => {
    const state = effect?.getState() ?? 'destroyed';
    status.textContent = `Controller: ${state}`;
    for (const id of ['update', 'pause', 'play', 'destroy']) document.getElementById(id).disabled = state === 'destroyed';
    document.getElementById('mount').disabled = state !== 'destroyed';
  };
  const mount = () => {
    if (effect && effect.getState() !== 'destroyed') return;
    effect = module.createRGB({ target: '#target', surface: 'border', palette: inputs.palette,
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
  bind('update', () => { alternate = !alternate; effect.update({ palette: alternate ? 'sunset' : inputs.palette }); });
  bind('pause', () => effect.pause());
  bind('play', () => effect.play());
  bind('destroy', () => effect.destroy());
  bind('mount', mount);
  mount();
  return () => { listeners.forEach(remove => remove()); effect?.destroy(); };
}
