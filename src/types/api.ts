/**
 * Atalhos para os tipos gerados do contrato da API (src/types/api.gen.ts).
 *
 * O contrato fica em openapi/mycar-api.json, cópia do OpenAPI publicado pelo
 * backend. Para atualizar: `npm run api:baixar` e depois `npm run api:tipos`.
 * O CI confere que api.gen.ts está em dia com a cópia.
 *
 * Use estes tipos para o que o frontend ENVIA (corpos e parâmetros): assim, um
 * campo que o backend não aceita vira erro de compilação, não um 422 em produção.
 */
import type { components, paths } from "./api.gen";

/** Corpo JSON de um requestBody reaproveitado do contrato (components.requestBodies). */
export type CorpoDaApi<Nome extends keyof components["requestBodies"]> =
  components["requestBodies"][Nome] extends { content: { "application/json": infer C } } ? C : never;

/** Parâmetros de query de um GET do contrato. */
export type QueryDaApi<Caminho extends keyof paths> =
  paths[Caminho] extends { get: { parameters: { query?: infer Q } } } ? NonNullable<Q> : never;
