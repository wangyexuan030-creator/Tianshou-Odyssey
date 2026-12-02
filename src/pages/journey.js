import { readSelection } from '../data/party.js';
import './journey.css';

const asset = (suffix) => `./assets/images/JourneyStart/ChatGPT 图像 2026年11月27日 ${suffix}.webp`;
const icon = (suffix, cls = '') => `<span class="journey-icon ${cls}"><img src="${asset(suffix)}" alt="" draggable="false"></span>`;
const plaque = (text, tag = 'h2', cls = '') => `<${tag} class="journey-plaque ${cls}"><span>${text}</span></${tag}>`;

export function mountJourney(container) {
  const selection = readSelection();
  if (selection.characterIds.length !== selection.playerCount) {
    location.hash = '#/character-select';
    return;
  }
  document.title = '大红门 · 启程 — 天寿山行记';
  container.innerHTML = `
    <section class="journey-screen" aria-labelledby="journey-title">
      <div class="journey-stage">
        <header class="journey-header">
          <svg class="journey-logo" viewBox="40 290 1360 480" role="img" aria-label="天寿山行记 · 十三陵寻踪"><image href="${asset('15_08_33-1')}" width="1456" height="1088" /></svg>
          <h1 class="journey-plaque journey-heading" id="journey-title"><span>大红门 · 启程</span></h1>
        </header>
        <div class="journey-gate">
          <svg class="journey-gate-art" viewBox="0 0 894 495" preserveAspectRatio="xMidYMid slice" role="img" aria-label="蓝天白云下的大红门，金色屋顶、朱红宫墙与石狮，石板路通向山间"><image href="./assets/images/JourneyStart/大红门与江南秘境插画四联屏.webp" width="1672" height="941" /></svg>
        </div>
        <section class="journey-panel journey-introduction" aria-labelledby="intro-title">
          <h2 class="journey-plaque" id="intro-title"><span>启程介绍</span></h2>
          <div class="journey-intro-body">
            ${icon('15_09_49-3', 'journey-gate-icon')}
            <p>大红门是天寿山行记的起点，<br>也是探访十三陵与周边村落的出发之地。<br>从这里启程，踏上穿越陵寝、山水与烟火村落的完整游历之旅。</p>
          </div>
        </section>
        <section class="journey-panel journey-guide" aria-labelledby="guide-title">
          <h2 class="journey-plaque" id="guide-title"><span>游历说明</span></h2>
          <ul>
            <li>${icon('15_10_01-4')}<p>以大红门为起点，自由规划路线，<br>探访十三座陵寝与沿线村庄。</p></li>
            <li>${icon('15_10_14-5')}<p>在游历中获取体力、文脉分与烟火分，<br>解锁景致、人物与地方故事。</p></li>
            <li>${icon('15_10_27-6')}<p>完成各处探访，收集天寿山的历史与人文图鉴，书写属于你的「十三陵寻踪」之旅。</p></li>
          </ul>
        </section>
        <section class="journey-panel journey-preparation" aria-label="启程准备">
          <div class="journey-pack">
            ${plaque('启程准备')}
            <svg class="journey-bag" viewBox="1035 20 460 460" aria-hidden="true"><image href="./assets/images/JourneyStart/大红门与江南秘境插画四联屏.webp" width="1672" height="941" /></svg>
          </div>
          <div class="journey-supplies">
            <p class="journey-declaration">今日由大红门启程，正式开启天寿山的游历之旅！</p>
            <ul class="journey-stats">
              <li>${icon('15_10_40-7')}<span>体力: —</span></li>
              <li>${icon('15_11_35')}<span>文脉分: —</span></li>
              <li>${icon('15_11_49')}<span>烟火分: —</span></li>
            </ul>
          </div>
        </section>
        <nav class="journey-actions" aria-label="游历导航">
          <a class="journey-map-link journey-plaque" href="#/map">${icon('15_10_01-4')}<span>开始游历 · 返回地图</span></a>
          <a class="journey-back" href="#/character-select">返回</a>
        </nav>
      </div>
    </section>`;
  const screen = container.querySelector('.journey-screen');
  const stage = container.querySelector('.journey-stage');
  const resize = () => {
    const scale = Math.min(screen.clientWidth / 1280, screen.clientHeight / 720);
    stage.style.setProperty('--journey-scale', String(scale));
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(screen);
  return () => observer.disconnect();
}
