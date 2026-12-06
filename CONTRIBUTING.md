# Como contribuir (frontend)

Este é o repositório do frontend do MyCar (React + TypeScript + Vite). A API fica em `joaoalexandre2/mycar`, com o mesmo fluxo; os dois evoluem e sobem para produção de forma independente.

## Fluxo

1. Crie um branch a partir de `main`, com o prefixo do tipo de mudança:

   | Prefixo | Quando |
   | --- | --- |
   | `feature/` | funcionalidade nova |
   | `fix/` | correção de bug |
   | `hotfix/` | correção urgente em produção |
   | `refactor/` | mudança de estrutura sem mudar comportamento |
   | `test/` | só testes |
   | `docs/` | só documentação |
   | `ci/` | pipeline e automação |
   | `chore/` | dependências e manutenção |

   O nome depois do prefixo diz o assunto, em minúsculas e com hífens: `feature/agenda-semanal`, `fix/foco-no-modal`.

2. Faça commits no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/), em português: `tipo(escopo opcional): descrição no imperativo`.
   - Tipos: `feat`, `fix`, `refactor`, `test`, `docs`, `ci`, `chore`, `perf`.
   - Exemplos: `feat(frota): agenda semanal`, `fix: foco volta ao botão ao fechar o modal`.

3. Abra um pull request para `main`. `main` é protegido: só entra por PR, com o CI verde.

## Antes de abrir o PR

| O quê | Comando |
| --- | --- |
| Dependências vulneráveis | `npm audit --omit=dev --audit-level=high` |
| Lint | `npm run lint` |
| Testes | `npm test` |
| Tipos e build | `npm run build` |
| Ponta a ponta (API simulada) | `npx playwright install chromium` uma vez, depois `npm run test:e2e` |

Os testes de integração com a API real (`e2e/integracao.spec.ts`) só rodam com um backend no ar e `E2E_EMAIL`/`E2E_SENHA` definidos; sem eles, são pulados.

## Convenções do código

- Chamadas à API só em `src/services/`. Página e componente não chamam `api.get/post` direto.
- TypeScript estrito (padrão do TypeScript 6) e sem `any`.
- Erro de tela fica no `ErroDeTela`, que mostra o aviso e manda o erro ao Sentry quando `VITE_SENTRY_DSN` está definido.
- Sessão só no cookie HttpOnly da API; nada de token no `localStorage`.

## Contrato com a API

O contrato é o OpenAPI publicado pelo backend (`https://api.mycar.joaokirst.com.br/docs`). Mudança na API é só aditiva; para remover ou renomear um campo, o backend marca `deprecated`, o frontend para de usar e só então o backend remove (ver o `CONTRIBUTING.md` do backend).

## Versões

Versionamento semântico (`MAJOR.MINOR.PATCH`), com tag `vX.Y.Z` em `main` e uma entrada no `CHANGELOG.md`.

## Variáveis de ambiente

Veja `.env.example`. Sem `VITE_API_URL`, o build de produção usa `https://api.mycar.joaokirst.com.br/api`; sem `VITE_SENTRY_DSN`, não há rastreio de erros.
