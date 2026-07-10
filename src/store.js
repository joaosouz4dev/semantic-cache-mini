// Store em memoria com busca por similaridade, TTL e teto de tamanho.
// Em producao, troque por um vector store real (pgvector, Qdrant, etc.);
// a interface (nearest / put / invalidate) permanece a mesma.

import { cosineSimilarity } from './similarity.js';

export function createMemoryStore({ ttlMs = 1000 * 60 * 60, maxEntries = 1000, now = () => Date.now() } = {}) {
  const entries = []; // { question, vector, answer, expiresAt, hits }

  function prune() {
    const t = now();
    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i].expiresAt <= t) entries.splice(i, 1);
    }
    // Teto de tamanho: despeja o menos usado quando estoura o limite.
    while (entries.length > maxEntries) {
      let leastIdx = 0;
      for (let i = 1; i < entries.length; i++) {
        if (entries[i].hits < entries[leastIdx].hits) leastIdx = i;
      }
      entries.splice(leastIdx, 1);
    }
  }

  return {
    // Retorna a entrada mais parecida ainda valida (ou null).
    nearest(vector) {
      prune();
      let best = null;
      for (const e of entries) {
        const score = cosineSimilarity(vector, e.vector);
        if (!best || score > best.score) best = { score, answer: e.answer, entry: e };
      }
      if (best) best.entry.hits += 1;
      return best ? { score: best.score, answer: best.answer } : null;
    },

    put({ question, vector, answer }) {
      entries.push({ question, vector, answer, expiresAt: now() + ttlMs, hits: 0 });
      prune();
    },

    // Invalidacao explicita: derruba entradas cuja pergunta bate no predicado.
    invalidate(predicate) {
      for (let i = entries.length - 1; i >= 0; i--) {
        if (predicate(entries[i].question)) entries.splice(i, 1);
      }
    },

    size() {
      prune();
      return entries.length;
    },
  };
}
