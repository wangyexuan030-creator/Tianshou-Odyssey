import { boardEdges, boardNodes } from './boardLayout.js';
const nodes=new Map(boardNodes.map(n=>[n.id,n]));
export function nextMainStep(nodeId){
  // User-selected travel direction: leave M01 to the left, via M25.
  // Keep the confirmed drawing unchanged; traverse its main edges in reverse.
  const edge=boardEdges.find(e=>e.to===nodeId&&e.direction==='forward'&&e.from.startsWith('M'));
  if(!edge)throw new Error(`节点 ${nodeId} 没有主线出口`);
  return {node:nodes.get(edge.from),points:[nodes.get(nodeId),...[...(edge.waypoints||[])].reverse(),nodes.get(edge.from)]};
}

export function nextTravelStep(nodeId, route = 'main') {
  if (nodeId.startsWith('S') || (nodeId === 'M01' && route === 'sacred')) {
    const edge = boardEdges.find(e => e.from === nodeId && e.to.startsWith('S'))
      || boardEdges.find(e => e.from === nodeId && nodeId.startsWith('S') && e.to === 'M12');
    if (!edge) throw new Error(`节点 ${nodeId} 没有神道出口`);
    return {
      node: nodes.get(edge.to),
      points: [nodes.get(nodeId), ...(edge.waypoints || []), nodes.get(edge.to)],
    };
  }
  return nextMainStep(nodeId);
}
