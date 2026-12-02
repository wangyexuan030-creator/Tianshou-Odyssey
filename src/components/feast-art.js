let sequence=0;
export function feastArt(index,dish=false){
  const x=index%3,y=Math.floor(index/3),ns='http://www.w3.org/2000/svg';
  const make=(tag,attrs)=>{const el=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
  const svg=make('svg',{viewBox:`${x} ${y} 1 1`,preserveAspectRatio:'xMidYMid meet','aria-hidden':'true',class:'feast-art'});
  const id=`feast-clip-${++sequence}`,defs=make('defs',{}),clip=make('clipPath',{id,clipPathUnits:'userSpaceOnUse'});
  clip.append(make('rect',{x,y,width:1,height:1}));defs.append(clip);
  svg.append(defs,make('image',{href:`./assets/images/feasts/sheet_feast_${dish?'02_dishes':'01_villages'}.webp`,width:3,height:2,preserveAspectRatio:'none','clip-path':`url(#${id})`}));
  return svg;
}
