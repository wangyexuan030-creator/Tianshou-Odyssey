import './styles/global.css';
import { mountPage } from './pages/index.js';

// 固定入口：加载全局样式，把页面放进 HTML 的 #app。
mountPage(document.querySelector('#app'));
