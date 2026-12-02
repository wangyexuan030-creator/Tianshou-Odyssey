import './home.css';

export function mountHome(container) {
  document.title = '天寿山行记 · 十三陵寻踪';
  container.innerHTML = `
    <section class="home-screen" aria-label="天寿山行记 · 十三陵寻踪">
      <div class="home-stage">
        <img class="home-background" src="./assets/images/home/天寿山十三陵寻踪.webp" alt="天寿山行记，十三陵寻踪。两位旅人站在通往明十三陵的石板路旁。" fetchpriority="high">
        <a class="start-game" href="#/character-select" aria-label="开始游戏">
          <img src="./assets/images/home/金色花饰红色“开始游戏”按钮.webp" alt="" draggable="false">
        </a>
        <button class="instructions-trigger" type="button" aria-haspopup="dialog">玩法说明</button>
      </div>
      <dialog class="instructions-dialog" aria-labelledby="instructions-title">
        <div class="instructions-panel">
          <h2 class="instructions-title" id="instructions-title">
            <img src="./assets/images/home/深红鎏金华丽横幅牌__end__.webp" alt="" draggable="false">
            <span>玩法说明</span>
          </h2>
          <button class="instructions-close" type="button" aria-label="关闭玩法说明" autofocus>×</button>
          <div class="instructions-content"><!-- 后续在这里添加玩法说明内容。 --></div>
        </div>
      </dialog>
    </section>`;

  const dialog = container.querySelector('.instructions-dialog');
  container.querySelector('.instructions-trigger').addEventListener('click', () => dialog.showModal());
  container.querySelector('.instructions-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}
