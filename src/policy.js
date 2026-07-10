// Filtro de cacheabilidade: nem toda pergunta pode virar cache.
// O cache semantico assume "mesma pergunta = mesma resposta". Quando a
// resposta depende do usuario, do instante ou dispara acao, essa premissa
// nao vale e cachear passa a servir dado errado.

export function isCacheable(ctx = {}) {
  // Resposta depende do usuario: status do pedido, saldo, dado pessoal.
  if (ctx.usesUserData) return false;

  // Resposta depende do agora: preco, estoque, disponibilidade, cotacao.
  if (ctx.usesLiveData) return false;

  // Pergunta que dispara acao (cancelar, reembolsar) nunca e cacheavel.
  if (ctx.triggersAction) return false;

  // FAQ estavel, explicacao de politica, definicao: pode cachear.
  return true;
}
