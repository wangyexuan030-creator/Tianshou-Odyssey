import { gameStore } from '../data/gameState.js';
import { active, cards } from '../data/cards.js';
import { cardReason, playOptions } from '../data/cardPlay.js';
import { ordinaryTombs, tombKnowledge, tombQuestion } from '../data/tombKnowledge.js';
import { label, pageShell, travelButton } from '../components/travel-ui.js';
import './tomb-visit.css';

let artSequence = 0;

function art(tomb, category) {
  const index = tomb.artIndex;
  const base = { landscapes: 1, portraits: 3, stamps: 5 }[category];
  const sheet = base + Math.floor(index / 9), cell = index % 9;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const column = cell % 3, row = Math.floor(cell / 3);
  let box = [column, row, 1, 1];
  if (category === 'landscapes') {
    // The generated landscape panels sit at different heights within each grid row.
    const top = index === 9 ? .235 : [.245, .13, .035][row];
    box = [column + .05, row + top, .92, .69];
  }
  svg.setAttribute('viewBox', box.join(' '));
  svg.setAttribute('preserveAspectRatio', category === 'landscapes' ? 'xMidYMid slice' : 'xMidYMid meet');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('tomb-art');
  // Clip in source coordinates as well as at the viewport. Letterboxing otherwise
  // reveals adjacent cells of the atlas even when the outer SVG has overflow hidden.
  const clipId = `tomb-art-${++artSequence}`;
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const clip = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
  clip.setAttribute('id', clipId);
  clip.setAttribute('clipPathUnits', 'userSpaceOnUse');
  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  for (const [attribute, value] of Object.entries({ x: box[0], y: box[1], width: box[2], height: box[3] })) rect.setAttribute(attribute, String(value));
  clip.append(rect);defs.append(clip);svg.append(defs);
  const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
  image.setAttribute('href', `./assets/images/tombs/sheet_tombs_0${sheet}_${category}.webp`);
  image.setAttribute('width', '3');image.setAttribute('height', '3');
  image.setAttribute('clip-path', `url(#${clipId})`);
  svg.append(image);return svg;
}

export function mountTombVisit(container) {
  const initial = gameStore.getState();
  const event = initial?.pendingNodeEvent;
  const locationTomb = tombKnowledge[event?.nodeId];
  if (!locationTomb) { location.hash = '#/map';return; }
  let startingError = '';
  try { gameStore.startTombVisit(event.id); } catch (error) { startingError = error.message; }
  const shell = pageShell(container, locationTomb.name, () => { location.hash = '#/map'; }, 'tomb-stage');
  let browsing = locationTomb.node, message = startingError;
  function act(action) {
    message = '';
    try { action(); } catch (error) { message = error.message; }
    render();
  }
  function finish() {
    act(() => {
      gameStore.resolveNodeEvent(event.id, { choice: 'complete' });
      location.hash = '#/map';
    });
  }
  function render() {
    const state = gameStore.getState(), current = state?.pendingNodeEvent;
    if (!current || current.id !== event.id) { location.hash = '#/map';return; }
    const player = active(state), visit = current.tombQuiz;
    const tomb = tombKnowledge[browsing];
    const ownVisit = browsing === current.nodeId;
    const answering = ownVisit && visit?.stage === 'question';
    const question = tombQuestion(current.nodeId, visit?.questionId);
    shell.stage.querySelector('h1').textContent = tomb.name;
    shell.stage.querySelector('.cards-return').hidden = answering;
    shell.content.replaceChildren();shell.message.textContent = message;
    const nav = document.createElement('nav');nav.className = 'tomb-navigation';
    nav.append(label('h2', '十三陵图鉴'));
    for (const entry of ordinaryTombs) {
      const acquired = player.tombs.includes(entry.node);
      const button = travelButton(`${entry.name}${acquired ? ' ✓' : ''}`, () => { browsing = entry.node;render(); }, browsing === entry.node);
      button.disabled = !acquired && entry.node !== current.nodeId;
      nav.append(button);
    }
    const panel = document.createElement('section');panel.className = 'tomb-paper travel-paper';
    const left = document.createElement('div');left.className = 'tomb-left';
    const landscape = document.createElement('div');landscape.className = 'tomb-landscape';landscape.append(art(tomb, 'landscapes'));
    left.append(landscape);
    const right = document.createElement('div');right.className = 'tomb-right';
    const identity = document.createElement('header');identity.className = 'tomb-identity';
    identity.append(art(tomb, 'portraits'), label('h2', `${tomb.emperor} ${tomb.person}`), label('p', `年号 ${tomb.era}`));right.append(identity);
    if (answering && question) {
      const form = document.createElement('section');form.className = 'tomb-question';
      form.append(label('p', question.type === 'boolean' ? '趣味判断' : '趣味问答', 'tomb-question-kind'), label('h2', question.prompt));
      const choice = state.choice;
      const removed = choice?.hint === 'remove' ? question.options.find(option => option.id !== question.answer)?.id : null;
      for (const option of question.options.filter(option => option.id !== removed)) {
        const button = document.createElement('button');button.type = 'button';button.className = 'tomb-answer';
        button.textContent = question.type === 'single' ? `${option.id}　${option.text}` : option.text;
        button.classList.toggle('is-selected', visit.selected === option.id);button.setAttribute('aria-pressed', String(visit.selected === option.id));
        button.onclick = () => act(() => gameStore.selectTombAnswer(current.id, option.id));form.append(button);
      }
      const hint = document.createElement('div');hint.className = 'tomb-question-tools';
      for (const id of ['F01', 'F04', 'Y11']) {
        if (!player.hand.includes(id)) continue;
        const reason = cardReason(state, id);
        for (const [argument, name] of playOptions(state, id)) {
          const button = travelButton(`${cards[id].name} · ${name}`, () => act(() => gameStore.useCard(id, argument)));
          button.disabled = !!reason;button.title = reason;hint.append(button);
        }
      }
      if (choice?.hint === 'hint') {
        const answer = question.options.find(option => option.id === question.answer).text;
        hint.append(label('p', `知识提示：正确答案与“${answer.slice(0, 1)}”有关。`));
      }
      if (choice?.bonus) hint.append(label('p', `本次答对并收录可额外获得 ${choice.bonus} 文脉。`));
      form.append(hint);
      const submit = travelButton('确认答案', () => act(() => gameStore.chooseCardAction(visit.selected)), true);
      submit.disabled = !visit.selected;form.append(submit);right.append(form);
      left.append(label('p', '每次探索随机一题，答对后可收录本陵印章。', 'tomb-explore-note'));
    } else {
      const acquired = player.tombs.includes(tomb.node);
      const collection = document.createElement('section');collection.className = 'tomb-collection';
      if (acquired || (ownVisit && visit?.correct)) {
        const stamp = document.createElement('div');stamp.className = `tomb-stamp ${acquired ? 'is-claimed' : ''}`;
        stamp.append(art(tomb, 'stamps'), label('strong', tomb.name));collection.append(stamp);
        collection.append(label('p', acquired ? `已收录${tomb.name}印章` : '回答正确！确认后收录本陵印章。'));
      } else {
        collection.classList.add('is-failed');collection.append(label('h2', '本次未达成印章收集条件'), label('p', '读一读陵墓故事，了解知识，下次合法到访再来挑战。'));
      }
      left.append(collection);
      if (ownVisit && question) {
        const answer = question.options.find(option => option.id === question.answer);
        right.append(label('p', `${visit.correct ? '回答正确' : '回答错误'} · 正确答案 ${question.type === 'single' ? answer.id + ' ' : ''}${answer.text}`, 'tomb-answer-result'));
        if(visit.correct&&visit.claimed)right.append(label('p', `已收录，文脉 +${5+(visit.bonus||0)}`, 'tomb-answer-result'));
      }
      const story = document.createElement('section');story.className = 'tomb-story';
      story.append(label('h2', '趣味介绍'), label('p', tomb.intro));right.append(story);
      const actions = document.createElement('nav');actions.className = 'tomb-actions';
      if (ownVisit && visit?.correct && !visit.claimed) actions.append(travelButton('收录印章', () => act(() => gameStore.claimTombStamp(current.id)), true));
      if (ownVisit) {
        const back = travelButton('返回地图', finish);
        back.disabled = !!(visit?.correct && !visit.claimed);actions.append(back);
      } else actions.append(travelButton('返回本次探索', () => { browsing = current.nodeId;render(); }));
      right.append(actions);
    }
    panel.append(left, right);shell.content.append(nav, panel);
  }
  const unsubscribe = gameStore.subscribe(render);render();
  return () => { unsubscribe();shell.destroy(); };
}
