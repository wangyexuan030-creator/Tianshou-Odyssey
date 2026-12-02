import {gameStore} from '../data/gameState.js';
import {nodeEvents} from '../data/nodeEvents.js';
import {mountCoreGamePage} from './core-game-page.js';
export function mountMinigame(container){
 const e=gameStore.getState()?.pendingNodeEvent;
 if(!e?.explorationStarted){location.hash='#/map';return;}
 return mountCoreGamePage(container,e);
}
