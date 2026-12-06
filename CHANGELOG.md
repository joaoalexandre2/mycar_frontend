# Changelog

Mudanças relevantes do frontend do MyCar. Formato inspirado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/); versões no padrão semântico (ver `CONTRIBUTING.md`).

## [Não lançado]

### Adicionado
- Rastreio de erros com Sentry, ligado só com `VITE_SENTRY_DSN`, sem dados pessoais.
- Erro de tela pego pelo `ErroDeTela` vai ao Sentry, e o aviso some ao trocar de tela.

### Segurança
- `react-router` 7.18.7, com as correções dos alertas publicados em dezembro de 2026.
