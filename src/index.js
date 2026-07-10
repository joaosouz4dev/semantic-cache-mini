// Cache semantico minimo para LLM.
// Casa a pergunta por significado (embedding + similaridade), nao por texto.
// So devolve do cache se a similaridade passar do limiar calibrado, e so
// consulta o cache quando a pergunta e cacheavel (isCacheable).

import { isCacheable } from './policy.js';
import { createMemoryStore } from './store.js';

export { cosineSimilarity } from './similarity.js';
export { isCacheable } from './policy.js';
export { createMemoryStore } from './store.js';

export function createSemanticCache({
  embed,
  callModel,
  store = createMemoryStore(),
  threshold = 0.92,
} = {}) {
  if (typeof embed !== 'function') throw new Error('embed e obrigatorio');
  if (typeof callModel !== 'function') throw new Error('callModel e obrigatorio');

  // Metricas: sem elas nao da para saber se o cache ajuda ou atrapalha.
  const metrics = { hits: 0, misses: 0, skipped: 0 };

  async function ask(question, ctx = {}) {
    // Pergunta com dado vivo ou por usuario nunca passa pelo cache.
    if (!isCacheable(ctx)) {
      metrics.skipped += 1;
      const answer = await callModel(question);
      return { answer, cached: false, cacheable: false };
    }

    const vector = await embed(question);
    const best = await store.nearest(vector);

    // So e hit se a similaridade passar do limiar calibrado.
    if (best && best.score >= threshold) {
      metrics.hits += 1;
      return { answer: best.answer, cached: true, score: best.score };
    }

    // Miss: chama o modelo e alimenta o cache para o proximo acerto.
    metrics.misses += 1;
    const answer = await callModel(question);
    await store.put({ question, vector, answer });
    return { answer, cached: false, score: best ? best.score : null };
  }

  function stats() {
    const total = metrics.hits + metrics.misses;
    const hitRate = total === 0 ? 0 : metrics.hits / total;
    return { ...metrics, hitRate };
  }

  return { ask, stats, store };
}
