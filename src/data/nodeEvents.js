import { boardNodes } from './boardLayout.js';
import { getNodeFunction } from './nodeFunctions.js';
// Fill these per-node entries as rules and event content are confirmed.
export const nodeEvents=Object.fromEntries(boardNodes.map(node=>[node.id,{
  nodeId:node.id,title:getNodeFunction(node.id)?.name||node.name,
  description:'此处的故事与玩法即将开启。',
  effects:{stamina:null,culture:null,folk:null},
}]));
for(const node of boardNodes){
  if(node.type==='tomb')Object.assign(nodeEvents[node.id],{
    variant:['M22','M12','M23'].includes(node.id)?'tomb':'unconfigured-tomb',
    description:`你已到达${node.name}，是否进入探索？`,
  });
  if(getNodeFunction(node.id)?.kind==='uphill')Object.assign(nodeEvents[node.id],{
    variant:'uphill',automatic:true,title:'慢行上坡',description:'',
    effects:{stamina:-2,culture:0,folk:0},
  });
}
// Original illustrations are displayed using SVG windows; source PNGs remain intact.
Object.assign(nodeEvents.M22,{description:'定陵：万历皇帝朱翊钧之陵，以地下宫殿著称，是十三陵中唯一被发掘的帝陵。',illustration:['6定陵.webp','55 220 1340 710',1448,1086]});
Object.assign(nodeEvents.M12,{description:'长陵：明成祖朱棣与徐皇后的合葬陵，是十三陵中规模最大、保存最完整的一座，也是神道尽头最具代表性的皇陵。',illustration:['左边长陵、右边昭陵水彩古建双景.webp','0 75 1000 620',2020,778]});
Object.assign(nodeEvents.M23,{description:'昭陵：明穆宗朱载垕与三位皇后的合葬陵，依山而建，格局端整雅致，是十三陵中极具代表性的中期皇陵之一。',illustration:['左边长陵、右边昭陵水彩古建双景.webp','1020 75 1000 620',2020,778]});
