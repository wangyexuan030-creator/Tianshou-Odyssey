import { mountHome } from './home.js';
import { mountCharacterSelect } from './character-select.js';
import { mountJourney } from './journey.js';
import { mountBoard } from './board.js';
import { mountMinigame } from './minigame.js';
import { mountCardsPage } from './cards-page.js';
import { mountInventory } from './inventory.js';
import { mountBroadcast } from './broadcast.js';
import { mountTombVisit } from './tomb-visit.js';
import { mountTasks } from './tasks.js';
import { mountSacred } from './sacred.js';
import { mountFeast } from './feast.js';
import { mountJourneyEnd } from './journey-end.js';
import { gameStore } from '../data/gameState.js';

export function mountPage(container) {
  let cleanup;
  const destination=()=>{
    const state=gameStore.getState();
    if(state?.journeyPhase==='main-complete')return '#/journey-complete';
    const publicRoutes=['','#/','#/character-select','#/journey','#/settlement'];
    if(state?.players.length===1&&state.ended&&!publicRoutes.includes(location.hash))return '#/settlement';
    return null;
  };
  const render = () => {
    cleanup?.();cleanup=null;
    const required=destination();if(required&&required!==location.hash){location.hash=required;return;}
    if (location.hash === '#/character-select') cleanup = mountCharacterSelect(container);
    else if (location.hash === '#/journey') cleanup = mountJourney(container);
    else if (location.hash === '#/map') cleanup = mountBoard(container);
    else if (location.hash === '#/minigame') cleanup = mountMinigame(container);
    else if (location.hash === '#/hand') cleanup = mountCardsPage(container);
    else if (location.hash === '#/cards-catalog') cleanup = mountCardsPage(container, { catalog: true });
    else if (location.hash === '#/inventory') cleanup = mountInventory(container);
    else if (location.hash === '#/broadcast') cleanup = mountBroadcast(container);
    else if (location.hash === '#/tomb-visit') cleanup = mountTombVisit(container);
    else if (location.hash === '#/tasks') cleanup = mountTasks(container);
    else if (location.hash === '#/sacred') cleanup = mountSacred(container);
    else if (location.hash === '#/feast') cleanup = mountFeast(container);
    else if (location.hash === '#/journey-complete') cleanup = mountJourneyEnd(container,{completion:true});
    else if (location.hash === '#/settlement') cleanup = mountJourneyEnd(container);
    else cleanup = mountHome(container);
  };
  window.addEventListener('hashchange', render);
  gameStore.subscribe(()=>{const required=destination();if(required&&required!==location.hash)location.hash=required;});
  render();
}
