import entries from './tombKnowledge.json' with { type: 'json' };

export const ordinaryTombs = entries;
export const tombKnowledge = Object.fromEntries(entries.map(tomb => [tomb.node, tomb]));

export function tombQuestion(node, questionId) {
  return tombKnowledge[node]?.questions.find(question => question.id === questionId);
}
