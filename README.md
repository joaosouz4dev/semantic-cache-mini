# semantic-cache-mini

Cache semântico mínimo para LLM em JavaScript. Em vez de casar a pergunta por texto exato, casa por **significado**: transforma a pergunta em embedding, procura a mais parecida no histórico e, se a similaridade passar de um limiar calibrado, devolve a resposta já gerada sem chamar o modelo. O resultado é menos custo de token e menos latência em perguntas repetidas, sem trocar economia por resposta errada.

Companheiro de código do artigo [Cache semântico para reduzir custo de LLM](https://joaovictorsouza.dev/blog/cache-semantico-reduzir-custo-llm).

## Por que existe

Cache tradicional casa a chave por igualdade byte a byte. Em linguagem natural isso quase nunca acerta: "qual o prazo?" e "em quantos dias chega?" têm hash diferente e resposta idêntica. O cache semântico captura a família inteira de variações de uma mesma pergunta, ao preço de uma classe de erro nova, o **falso positivo** (casar perguntas parecidas mas diferentes). Este projeto mostra como manter o ganho controlando esse risco.

## O que tem dentro

- **Similaridade de cosseno** (`src/similarity.js`) entre embeddings.
- **Filtro de cacheabilidade** (`src/policy.js`): pergunta com dado vivo ou por usuário nunca entra no cache.
- **Store com TTL e teto de tamanho** (`src/store.js`): expiração, invalidação explícita e despejo do menos usado.
- **Cache semântico** (`src/index.js`): limiar calibrado, métricas de hit rate e caminho de miss que alimenta o próximo acerto.

## Uso

```js
import { createSemanticCache } from 'semantic-cache-mini';

const cache = createSemanticCache({
  embed: minhaFuncaoDeEmbedding, // (texto) => number[]
  callModel: minhaChamadaAoModelo, // (pergunta) => Promise<string>
  threshold: 0.92, // calibre por domínio
});

const r = await cache.ask('Como cancelo meu pedido?', {
  usesUserData: false,
  usesLiveData: false,
});
// r.cached === true quando serviu do cache
console.log(cache.stats()); // { hits, misses, skipped, hitRate }
```

## Rodar a demo

```bash
npm start
```

A demo usa um embedding de bolso (sem chave de API) só para ilustrar hit, miss e skip. Em produção, troque `fakeEmbed` por um provedor real de embeddings; a lógica do cache não muda.

## Testes

```bash
npm test
```

## Cuidados de produção

- **Calibre o limiar por domínio.** Domínio sensível (cobrança, saúde) pede corte mais alto: miss custa token, falso positivo custa confiança.
- **Meça o falso positivo.** Amostre hits e compare com o que o modelo daria. Falso positivo subindo é ordem direta para elevar o limiar.
- **Não cacheie dado dinâmico.** Status, saldo, preço e qualquer dado por usuário ou por instante ficam de fora.
- **Use TTL e invalidação.** Sem expiração, o cache fica rápido e barato, mas cada vez mais desatualizado.

## Licença

MIT. Copyright (c) 2026 Joao Victor Souza.
