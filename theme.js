// Runs before first paint so a saved dark choice never flashes light.
try { if (localStorage.getItem('theme') === 'dark') document.documentElement.dataset.theme = 'dark'; } catch { /* storage blocked */ }
document.documentElement.classList.add('js');
// Motion follows the device setting until the visitor chooses with the footer switch.
(() => {
  let m = null;
  try { m = localStorage.getItem('motion'); } catch { /* storage blocked */ }
  document.documentElement.dataset.motion = m === 'full' || m === 'less' ? m : matchMedia('(prefers-reduced-motion: reduce)').matches ? 'less' : 'full';
})();
