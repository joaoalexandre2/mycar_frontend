# MyCar Frontend

Interface em React e TypeScript para o [MyCar API](https://github.com/joaoalexandre2/mycar), a plataforma de gestão de veículos. A mesma API atende quatro perfis de conta, e a interface mostra telas e menus conforme o perfil de quem entrou: **frota**, **oficina**, **pessoa** e **estética automotiva**. Há também uma área de **administração do sistema**.

O backend e a documentação da API estão no repositório [joaoalexandre2/mycar](https://github.com/joaoalexandre2/mycar).

## Demonstração

Um passeio pela área de frota: início, veículos, agenda, motoristas, painel, ocorrências e relatórios.

![Demonstração da área de frota do MyCar](docs/demo-frota.gif)

A gravação foi feita com o sistema rodando localmente, com uma empresa fictícia ("Transportes Exemplo") criada só para isso. Nomes, placas e números de CNH são inventados.

## Tecnologias

- React 19 com TypeScript
- Vite e Tailwind CSS 4
- React Router para as rotas
- Axios para as chamadas à API
- Tesseract.js (leitura de texto em imagem, usada no hodômetro) e qrcode (QR code do veículo)
- Vitest e Testing Library para os testes de unidade e de componentes
- Playwright para os testes de ponta a ponta

## Funcionalidades por perfil

A tela inicial e o menu lateral mudam conforme o perfil da conta.

| Perfil | Telas principais | Rotas |
|---|---|---|
| Frota | Painel, ocorrências, cadastros, multas, financeiro, relatórios, checklists, configurações, leitura do hodômetro e QR code do veículo | `/frota/...` |
| Oficina | Dashboard, clientes, veículos, ordens de serviço, manutenções e configurações | `/`, `/clientes`, `/veiculos`, `/ordens-servico`, `/manutencoes`, `/configuracoes` |
| Pessoa (cuidados com seu carro) | Despesas, alertas e comparador de modelos | `/conta/...` |
| Estética automotiva | Pátio, histórico por placa, serviços e pacotes, financeiro | `/estetica/...` |
| Administração do sistema | Painel do operador | `/admin` |

Telas comuns a todos: login, login social, cadastro, confirmação de e-mail, recuperação e redefinição de senha, sugestões, termos e privacidade.

## Arquitetura

```mermaid
flowchart LR
    U([Usuário]) --> F[React + Vite]
    F -- "HTTP com cookie de sessão" --> A[API Laravel]
    A --> D[(Banco de dados)]
```

- **`src/services`:** chamadas à API com Axios. A instância `api.ts` envia as credenciais do navegador (`withCredentials`).
- **`src/contexts` e `src/hooks`:** `AuthContext` e `useAuth` guardam o usuário logado e controlam o acesso às rotas.
- **`src/components/auth`:** rotas protegidas, separadas por perfil e por papel (por exemplo, `FrotaRoute`, `FrotaGestorRoute`, `AdminRoute`, `MenuRoute`).
- **`src/components/layout`:** cabeçalho, menu lateral e seleção de MyCar, para as contas que têm mais de um.
- **`src/pages`:** uma pasta por área (Frota, Estética, Clientes, Veículos e outras).
- **`src/utils`:** armazenamento local, preferências e leitura de imagem.

## Autenticação e integração com a API

- O login é feito em `POST /api/login`. O token da sessão vai em um **cookie `HttpOnly`** que o navegador guarda e envia sozinho. O JavaScript não tem acesso ao token.
- O frontend guarda no `localStorage` só os dados públicos do usuário, para montar a tela enquanto a sessão é validada. Não guarda o token.
- Ao abrir a aplicação, o frontend consulta `GET /api/me` para confirmar a sessão e receber o perfil e as permissões. Se a sessão não existir, volta para o login.
- Para trocar de MyCar, a interface usa a lista de contas do usuário (`/api/meus-mycars`).

## Começando

### Pré-requisitos

- Node.js 22, como no CI
- A [API MyCar](https://github.com/joaoalexandre2/mycar) rodando. O padrão é `http://localhost:8000`

### Instalação e execução

```bash
git clone https://github.com/joaoalexandre2/mycar_frontend.git
cd mycar_frontend
npm ci
npm run dev
```

Para apontar para outra API, crie um arquivo `.env` na raiz:

```env
VITE_API_URL=http://localhost:8000/api
```

Se `VITE_API_URL` não for definida, o padrão é `http://localhost:8000/api`. O repositório também versiona `.env` e `.env.production`, que só têm essa variável.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Checagem de tipos e build de produção |
| `npm run preview` | Pré-visualiza o build |
| `npm run lint` | Roda o ESLint |
| `npm test` | Roda os testes de unidade e de componentes uma vez |
| `npm run test:e2e` | Roda os testes de ponta a ponta com Playwright |

## Testes

- **Unidade e componentes (Vitest):** cobrem as rotas protegidas por perfil e papel, o contexto de autenticação, componentes de frota e dashboard, e regras de exibição de status e valores.
- **Ponta a ponta (Playwright):** `e2e/gestao-da-frota.spec.ts` e `e2e/integracao.spec.ts`.
- **CI:** o workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) roda lint, testes, build e os testes de ponta a ponta a cada push na `main` e em pull requests.

## Telas

Prints de contas de demonstração, com dados de exemplo. Os nomes e números de CNH são fictícios.

### Frota

| Painel da frota | Agenda de veículos |
|---|---|
| ![Painel da frota, com alertas e uso de cada veículo](docs/frota/painel.png) | ![Agenda com usos concluídos, em andamento e agendados](docs/frota/agenda.png) |
| **Ocorrências** | **Relatórios** |
| ![Ocorrências registradas, com tipo, status e prejuízo estimado](docs/frota/ocorrencias.png) | ![Relatório de utilização dos veículos](docs/frota/relatorios.png) |
| **Veículos da frota** | **Motoristas e centros de custo** |
| ![Veículos da frota](docs/frota/veiculos.png) | ![Motoristas, com alerta de CNH perto de vencer](docs/frota/motoristas.png) |
| **Início** | |
| ![Início da frota, com consumo médio e gastos do mês](docs/frota/inicio.png) | |

### Oficina

| Dashboard | Ordens de serviço |
|---|---|
| ![Dashboard](docs/dashboard.png) | ![Ordens de serviço](docs/ordens-servico.png) |
| **Clientes** | **Veículos** |
| ![Clientes](docs/clientes.png) | ![Veículos](docs/veiculos.png) |
| **Manutenções** | |
| ![Manutenções](docs/manutencoes.png) | |

## Estrutura

```
src/
├── components/   # auth, conta, dashboard, estetica, feedback, frota, layout, ui e veiculos
├── contexts/     # AuthContext e notificações
├── hooks/        # useAuth e hooks de formulário e listagem
├── pages/        # telas por área
├── services/     # chamadas à API (Axios)
├── types/        # tipos TypeScript
└── utils/        # armazenamento, preferências e leitura de imagem
e2e/              # testes de ponta a ponta
```

## Problemas conhecidos

- **Arquivos de ambiente versionados:** `.env` e `.env.production` estão no repositório. Hoje só têm `VITE_API_URL`, sem segredos. Remover do Git exige antes confirmar como o deploy lê o `.env.production`.
- **Documentação antiga:** o README anterior descrevia autenticação por token no corpo da resposta e só as telas de oficina. Esta versão reflete o código atual.

## Backend

A API está em [joaoalexandre2/mycar](https://github.com/joaoalexandre2/mycar).
