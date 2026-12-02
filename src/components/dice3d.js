// Opposites: front/back 1/6, right/left 2/5, top/bottom 3/4.
export const diceFaces=[
  {value:1,transform:'rotateY(0deg)'},{value:6,transform:'rotateY(180deg)'},
  {value:2,transform:'rotateY(90deg)'},{value:5,transform:'rotateY(-90deg)'},
  {value:3,transform:'rotateX(90deg)'},{value:4,transform:'rotateX(-90deg)'},
];
export const resultAngles={1:[0,0],6:[0,180],2:[0,-90],5:[0,90],3:[-90,0],4:[90,0]};
export function mountDice3d(host){
  host.innerHTML=`<div class="dice-perspective"><div class="dice-lift"><div class="dice-tilt"><div class="dice-cube">${diceFaces.map(f=>`<div class="dice-face" style="transform:${f.transform} translateZ(55px)"><img src="./assets/images/maps/dice-faces/face-${f.value}.webp" alt="${f.value}点"></div>`).join('')}</div></div></div><div class="dice-shadow"></div></div>`;
  const cube=host.querySelector('.dice-cube'),lift=host.querySelector('.dice-lift');
  let animations=[];
  const show=value=>{const [x,y]=resultAngles[value];cube.style.transform=`rotateX(${x}deg) rotateY(${y}deg)`;cube.dataset.value=value;cube.setAttribute('aria-label',`${value}点`);};
  return {show,async roll(value){
    const [x,y]=resultAngles[value];
    const spin=cube.animate([{transform:'rotateX(0deg) rotateY(0deg)'},{transform:`rotateX(${720+x}deg) rotateY(${1080+y}deg)`}],{duration:1050,easing:'cubic-bezier(.12,.65,.25,1)',fill:'forwards'});
    const bounce=lift.animate([{transform:'translateY(0)',offset:0},{transform:'translateY(-65px)',offset:.28},{transform:'translateY(0)',offset:.75},{transform:'translateY(-12px)',offset:.86},{transform:'translateY(0)',offset:1}],{duration:1050,easing:'ease-in-out'});
    animations=[spin,bounce];
    try{await Promise.all(animations.map(a=>a.finished));}catch{/* Navigation cancels presentation only. */}
    show(value);animations.forEach(a=>a.cancel());animations=[];
  },destroy(){animations.forEach(a=>a.cancel());}};
}

