let sequence=0;
export function changlingSceneArt(completed=false){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),img=document.createElementNS(ns,'image');
 svg.setAttribute('viewBox','14 140 1420 805');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.classList.add('core-art');
 img.setAttribute('href',completed?'./assets/images/core-games/changling-completed.webp':'./assets/images/changling game/ChatGPT 图像 2026年12月1日 16_41_14-3.webp');
 img.setAttribute('width','1448');img.setAttribute('height','1086');img.setAttribute('preserveAspectRatio','none');svg.append(img);return svg;
}
export function coreArt(index){
 const cell=(index-1)%6,col=cell%3,row=Math.floor(cell/3),ns='http://www.w3.org/2000/svg';
 const make=(tag,attrs)=>{const el=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
 const svg=make('svg',{viewBox:`${col} ${row} 1 1`,preserveAspectRatio:'none',class:'core-art','aria-hidden':'true'}),id=`core-clip-${++sequence}`;
 const defs=make('defs',{}),clip=make('clipPath',{id,clipPathUnits:'userSpaceOnUse'});clip.append(make('rect',{x:col,y:row,width:1,height:1}));defs.append(clip);
 svg.append(defs,make('image',{href:`./assets/images/core-games/sheet_core_games_${index<=6?'01_scenes_relics':'02_zhaoling_buildings'}.webp`,width:3,height:2,preserveAspectRatio:'none','clip-path':`url(#${id})`}));return svg;
}
