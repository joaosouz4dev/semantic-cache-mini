// Demo executavel: `npm start`.
// Usa um embedding de bolso (bag-of-words normalizado) so para o exemplo
// rodar sem chave de API. Em producao, troque `fakeEmbed` por um provedor
// real (ex.: Anthropic/OpenAI embeddings). A logica do cache nao muda.

import { createSemanticCache } from './index.js';

// Vocabulario fixo para o embedding de bolso do exemplo.
const VOCAB = [
  'cancelar', 'cancelo', 'pedido', 'compra', 'prazo', 'entrega',
  'dias', 'chega', 'assinatura', 'reembolso', 'como', 'qual', 'meu',
];

function stripAccents(text) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

function fakeEmbed(text) {
  const words = stripAccents(text.toLowerCase()).split(/\W+/);
  return VOCAB.map((term) => (words.includes(term) ? 1 : 0));
}

let modelCalls = 0;
async function fakeModel(question) {
  modelCalls += 1;
  return `[resposta gerada pelo modelo para: "${question}"]`;
}

const cache = createSemanticCache({
  embed: fakeEmbed,
  callModel: fakeModel,
  threshold: 0.8,
});

const run = async () => {
  const perguntas = [
    'Como cancelo meu pedido?',
    'Como cancelo o meu pedido?', // variacao de forma: deve casar (HIT)
    'Qual o prazo de entrega?',
    'Qual o prazo da entrega em dias?', // parcialmente parecida
  ];

  for (const q of perguntas) {
    const r = await cache.ask(q, { usesUserData: false, usesLiveData: false });
    const tag = r.cached ? `HIT  (sim=${r.score.toFixed(2)})` : 'MISS';
    console.log(`${tag.padEnd(18)} ${q}`);
  }

  // Pergunta com dado por usuario nunca entra no cache.
  const dinamica = await cache.ask('Qual o status do meu pedido?', { usesUserData: true });
  console.log(`SKIP (nao cacheavel) ${'Qual o status do meu pedido?'} -> cacheable=${dinamica.cacheable}`);

  console.log('\nMetricas:', cache.stats());
  console.log('Chamadas reais ao modelo:', modelCalls);
};

run();
