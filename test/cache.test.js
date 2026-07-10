import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cosineSimilarity, isCacheable, createSemanticCache, createMemoryStore } from '../src/index.js';

test('cosineSimilarity: vetores identicos dao ~1', () => {
  assert.ok(Math.abs(cosineSimilarity([1, 0, 1], [1, 0, 1]) - 1) < 1e-9);
});

test('cosineSimilarity: vetores ortogonais dao 0', () => {
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
});

test('isCacheable: bloqueia dado por usuario e dado vivo', () => {
  assert.equal(isCacheable({}), true);
  assert.equal(isCacheable({ usesUserData: true }), false);
  assert.equal(isCacheable({ usesLiveData: true }), false);
  assert.equal(isCacheable({ triggersAction: true }), false);
});

test('cache: hit acima do limiar nao chama o modelo de novo', async () => {
  let calls = 0;
  const embed = (t) => (t.includes('a') ? [1, 0] : [0, 1]);
  const callModel = async () => {
    calls += 1;
    return 'resposta';
  };
  const cache = createSemanticCache({ embed, callModel, threshold: 0.9 });

  const first = await cache.ask('pergunta a');
  const second = await cache.ask('pergunta a');

  assert.equal(first.cached, false);
  assert.equal(second.cached, true);
  assert.equal(calls, 1);
  assert.equal(cache.stats().hits, 1);
});

test('cache: pergunta nao cacheavel vai direto ao modelo', async () => {
  const cache = createSemanticCache({
    embed: () => [1, 0],
    callModel: async () => 'x',
  });
  const r = await cache.ask('status do pedido?', { usesUserData: true });
  assert.equal(r.cacheable, false);
  assert.equal(r.cached, false);
});

test('store: invalidacao remove entradas por predicado', () => {
  const store = createMemoryStore();
  store.put({ question: 'politica de reembolso', vector: [1, 0], answer: 'a' });
  store.put({ question: 'prazo de entrega', vector: [0, 1], answer: 'b' });
  store.invalidate((q) => q.includes('reembolso'));
  assert.equal(store.size(), 1);
});
