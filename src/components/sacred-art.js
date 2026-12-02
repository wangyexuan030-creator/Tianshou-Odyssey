const sheets=['01_scenes','02_details','03_statues','04_patterns','05_marks','06_collection'];
let sequence=0;
export function sacredArt(index){
  const cell=(index-1)%4,sheet=Math.floor((index-1)/4),x=cell%2,y=Math.floor(cell/2);
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  const make=(tag,attrs)=>{const el=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);return el;};
  const clipId=`sacred-art-${++sequence}`;
  svg.setAttribute('viewBox',`${x} ${y} 1 1`);svg.setAttribute('preserveAspectRatio','xMidYMid meet');
  svg.classList.add('sacred-art');svg.setAttribute('aria-hidden','true');
  const defs=make('defs',{}),clip=make('clipPath',{id:clipId,clipPathUnits:'userSpaceOnUse'});
  clip.append(make('rect',{x,y,width:1,height:1}));defs.append(clip);
  svg.append(defs,make('image',{href:`./assets/images/sacred/sheet_sacred_${sheets[sheet]}.webp`,width:2,height:2,'clip-path':`url(#${clipId})`}));
  return svg;
}
export function sacredMark(index,character,collected=true){
  const badge=document.createElement('span');badge.className=`sacred-mark ${collected?'is-collected':''}`;
  badge.append(sacredArt(17+index));const letter=document.createElement('b');letter.textContent=character;badge.append(letter);
  return badge;
}
