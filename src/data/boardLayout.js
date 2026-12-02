import layout from './confirmedBoardLayout.json' with { type: 'json' };
export const boardCanvas = layout.canvas;
export const boardNodes = layout.nodes;
export const boardEdges = layout.edges;
export const boardPawns = layout.pawns;
export const pawnCrops = {blue:[0,0,500,809],orange:[500,0,470,809],green:[970,0,455,809],purple:[1425,0,517,809]};
