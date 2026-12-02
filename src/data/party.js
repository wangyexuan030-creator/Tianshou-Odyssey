const storageKey = 'jinyi-party';
const validIds = ['blue', 'orange', 'green', 'purple'];
let memory = { playerCount: 1, characterIds: ['blue'] };

export function readSelection() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (saved && [1, 2].includes(saved.playerCount) && Array.isArray(saved.characterIds)) {
      memory = { playerCount: saved.playerCount, characterIds: [...new Set(saved.characterIds.filter(id => validIds.includes(id)))].slice(0, saved.playerCount) };
    }
  } catch { /* 存储不可用时仍允许在当前页面游玩。 */ }
  return { ...memory, characterIds: [...memory.characterIds] };
}
export function saveSelection(selection) {
  memory = { ...selection, characterIds: [...selection.characterIds] };
  try { sessionStorage.setItem(storageKey, JSON.stringify(memory)); } catch { /* 使用内存状态。 */ }
}
export function changePlayerCount(selection, playerCount) {
  return { playerCount, characterIds: selection.characterIds.slice(0, playerCount) };
}
export function toggleCharacter(selection, id) {
  if (selection.playerCount === 1) return { selection: { playerCount: 1, characterIds: [id] } };
  if (selection.characterIds.includes(id)) return { selection: { ...selection, characterIds: selection.characterIds.filter(value => value !== id) } };
  if (selection.characterIds.length === selection.playerCount) return { selection, message: '已选满两位角色，请先取消一位再更换' };
  return { selection: { ...selection, characterIds: [...selection.characterIds, id] } };
}
