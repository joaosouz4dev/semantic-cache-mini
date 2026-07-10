// Similaridade de cosseno entre dois vetores de embedding.
// Retorna um valor em [-1, 1], onde 1 e "significado identico".

export function cosineSimilarity(a, b) {
  if (a.length !== b.length) {
    throw new Error('vetores de tamanhos diferentes nao sao comparaveis');
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}
