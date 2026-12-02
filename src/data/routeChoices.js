import { boardEdges } from './boardLayout.js';

const villageNames = {
  V01: { name: '上口村', meal: '驴打滚宴', benefit: '直接入席，获得补给与两次赶路减耗' },
  V02: { name: '康陵村', meal: '春饼宴', benefit: '选择用餐份量，可使用已预约席位' },
  V03: { name: '悼陵监村', meal: '烙糕宴', benefit: '开席掷骰，获得体力与烟火分' },
  V04: { name: '仙人洞村', meal: '素食宴', benefit: '一键选择完整套餐，获得补给与游历效果' },
};

export const villageBranches = Object.fromEntries(boardEdges
  .filter(edge => villageNames[edge.to])
  .map(edge => [edge.from, { id: edge.to, ...villageNames[edge.to] }]));

export function createVillageRoute(state, nodeId, rollId) {
  const branch = villageBranches[nodeId];
  const player = state.players.find(p => p.id === state.currentPlayerId);
  if (!branch || player.meals.includes(branch.name)) return null;
  return {
    id: `${rollId}:${nodeId}:route`,
    type: 'village',
    playerId: player.id,
    nodeId,
    villageId: branch.id,
    village: branch.name,
    selected: null,
    dismissed: false,
  };
}

export function routePresentation(state) {
  const route = state.pendingRoute;
  const player = state.players.find(p => p.id === route.playerId);
  const remaining = state.pendingMove?.remainingSteps ?? 0;
  const mainArt = './assets/images/maps/水墨云 mist中的中式神道园林.webp';
  const main = {
    id: 'main', title: '继续主路线', image: mainArt,
    details: ['沿外环方向继续游历', '探访十三陵，收录游历印章'],
    cost: route.type === 'gate' ? '正常掷骰，按实际路线扣费'
      : remaining ? `继续本次剩余 ${remaining} 步` : '步数已用完，继续处理落格事件',
  };
  if (route.type === 'gate') {
    return {
      location: '大红门 · M01',
      note: '掷骰前选择本回合路线',
      options: [{
        id: 'sacred', title: '进入神道',
        image: './assets/images/maps/ChatGPT 图像 2026年11月27日 23_20_31-3.webp',
        cost: '入场消耗 5 体力，移动另计',
        details: ['经 S01—S05 前往长陵', '抵达长陵后，剩余步数继续外环'],
        disabled: player.stats.stamina < 5,
        reason: player.stats.stamina < 5 ? '体力不足 5，无法进入神道' : '',
      }, main],
    };
  }
  const branch = villageBranches[route.nodeId];
  return {
    location: `${branch.name}岔口 · ${branch.id}`,
    note: remaining ? `当前剩余 ${remaining} 步，请选择前进路线` : '本次已到达最终落点，请选择是否入村',
    options: [{
      id: 'village', title: `前往${branch.name}（${branch.id} 支线）`,
      image: './assets/images/JourneyStart/大红门与江南秘境插画四联屏.webp',
      cost: '支路往返不消耗体力和步数',
      details: [`可参与${branch.meal}`, branch.benefit],
    }, main],
  };
}

