import { gameStore } from '../data/gameState.js';
import { routePresentation } from '../data/routeChoices.js';
import './route-dialog.css';

export function mountRouteDialog(container) {
  const stage = container.querySelector('.game-board');
  const overlay = document.createElement('div');
  overlay.className = 'route-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <section class="route-dialog" role="dialog" aria-modal="true" aria-labelledby="route-title" aria-describedby="route-note" tabindex="-1">
      <header class="route-dialog-heading"><h2 id="route-title">路线选择</h2></header>
      <p class="route-arrival">到达岔路口 <strong></strong></p>
      <p id="route-note" class="route-note"></p>
      <div class="route-options" role="group" aria-label="可选路线"></div>
      <p class="route-error" role="alert"></p>
      <footer class="route-actions">
        <button type="button" class="route-cancel">取消</button>
        <button type="button" class="route-confirm" disabled>确认路线</button>
      </footer>
    </section>`;
  stage.append(overlay);
  const panel = overlay.querySelector('.route-dialog');
  const options = overlay.querySelector('.route-options');
  const confirm = overlay.querySelector('.route-confirm');
  const errorLabel = overlay.querySelector('.route-error');
  const background = [...stage.children].filter(child => child !== overlay);
  const originalInert = new Map(background.map(el => [el, el.inert]));
  let routeId = null;
  let previousFocus = null;
  let error = '';

  function perform(action) {
    error = '';
    try { action(); }
    catch (failure) { error = failure.message; render(); }
  }

  function hide() {
    if (overlay.hidden) return;
    overlay.hidden = true;
    background.forEach(el => { el.inert = originalInert.get(el); });
    if (previousFocus?.isConnected && !previousFocus.disabled) previousFocus.focus();
  }

  function render() {
    const state = gameStore.getState();
    const route = state?.pendingRoute;
    if (!route || route.dismissed || state.choice || state.ended) { hide(); return; }
    const presentation = routePresentation(state);
    const changed = routeId !== route.id;
    if (changed) { routeId = route.id; error = ''; }
    overlay.querySelector('.route-arrival strong').textContent = presentation.location;
    overlay.querySelector('.route-note').textContent = presentation.note;
    if (changed || !options.childElementCount) {
      options.replaceChildren();
      for (const option of presentation.options) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'route-option';
        card.dataset.route = option.id;
        card.disabled = !!option.disabled;
        const heading = document.createElement('h3');
        heading.textContent = option.title;
        const art = document.createElement('img');
        art.src = option.image;
        art.alt = '';
        art.className = `route-option-art route-art-${option.id}`;
        const cost = document.createElement('p');
        cost.className = 'route-cost';
        cost.textContent = option.cost;
        const details = document.createElement('ul');
        for (const text of option.details) {
          const item = document.createElement('li');
          item.textContent = text;
          details.append(item);
        }
        card.append(heading, art, cost, details);
        if (option.reason) {
          const reason = document.createElement('small');
          reason.textContent = option.reason;
          card.append(reason);
        }
        card.onclick = () => perform(() => gameStore.selectRoute(route.id, option.id));
        options.append(card);
      }
    }
    for (const card of options.children) {
      const selected = card.dataset.route === route.selected;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-pressed', String(selected));
    }
    confirm.disabled = !route.selected;
    errorLabel.textContent = error;
    if (overlay.hidden) {
      previousFocus = document.activeElement;
      overlay.hidden = false;
      background.forEach(el => { el.inert = true; });
      panel.focus();
    }
  }

  overlay.querySelector('.route-cancel').onclick = () => gameStore.dismissRoute();
  confirm.onclick = () => perform(() => {
    const route = gameStore.getState()?.pendingRoute;
    if (!route) return;
    gameStore.confirmRoute(route.id);
    if (route.type === 'gate') container.querySelector('.board-roll')?.click();
  });
  overlay.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); gameStore.dismissRoute(); }
    if (event.key !== 'Tab') return;
    const controls = [...panel.querySelectorAll('button:not(:disabled)')];
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  });
  const unsubscribe = gameStore.subscribe(render);
  render();
  return () => { unsubscribe(); hide(); overlay.remove(); };
}
