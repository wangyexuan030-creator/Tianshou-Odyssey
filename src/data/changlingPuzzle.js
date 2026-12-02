const base='./assets/images/changling game/';
export const changlingPieces=[
 {id:'dou',name:'斗',image:base+'derived/dou.webp'},
 {id:'gong',name:'拱',image:base+'derived/gong.webp'},
 {id:'ang',name:'昂',image:base+'derived/ang.webp'},
 {id:'qiao',name:'翘',image:base+'derived/qiao.webp'},
];
// Coordinates use the cropped architecture's original 1420 × 805 canvas.
// Proposed answer mapping, isolated so it can be changed without touching input logic.
export const changlingTargets=[
 {id:'upper',piece:'qiao',x:785,y:105,w:580,h:232},
 {id:'middle',piece:'gong',x:875,y:300,w:350,h:135},
 {id:'lower',piece:'dou',x:955,y:415,w:265,h:145},
];

