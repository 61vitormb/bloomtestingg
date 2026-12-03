# 07 — Relatório de execução

## Ambiente

| Item | Valor |
|---|---|
| Data | 03/12/2026 (execução final após o redesign com personagens) |
| Sistema | Linux (contêiner), Node.js 22.23 |
| Vitest | 5.1.0 + @vitest/coverage-v8 5.1.0 |
| Playwright | 1.65.0, Chromium (Google Chrome do sistema) |
| Fuso dos testes | America/Sao_Paulo |
| Dispositivos E2E | Desktop 1440×900; Pixel 7 (412×915, toque) |
| Backend | Simulado em memória (Auth + PostgREST + RLS) — ver LIM-05 |

## Comandos executados

```bash
npm run typecheck        # sem erros
npm run test:coverage    # 15 arquivos, 235 testes
npm run test:e2e         # 40 execuções (20 cenários × 2 dispositivos)
npm run metrics
```

## Resultado consolidado

| Nível | Total | Aprovados | Reprovados | Ignorados | Aprovação |
|---|---:|---:|---:|---:|---:|
| Unitário | 183 | 183 | 0 | 0 | 100% |
| Integração | 38 | 38 | 0 | 0 | 100% |
| Aceitação | 14 | 14 | 0 | 0 | 100% |
| E2E desktop | 20 | 20 | 0 | 0 | 100% |
| E2E mobile | 20 | 20 | 0 | 0 | 100% |
| **Total** | **275** | **275** | **0** | **0** | **100%** |

Cobertura (escopo `src/domain`, `src/services`, `src/lib`, `src/hooks`): **linhas 87,94%** (773/879), instruções 87,04%, ramos 84,51%, funções 87,85%. Por arquivo: [`evidencias/cobertura-por-arquivo.txt`](evidencias/cobertura-por-arquivo.txt). A camada de domínio sozinha tem 97,37% de linhas.

Duração aproximada: Vitest ≈ 6 s; Playwright ≈ 8,2 min com 2 workers (máquina de 2 CPUs).

## Histórico honesto da execução

Os 100% acima são da **execução final**. Durante o ciclo, os testes reprovaram e revelaram defeitos, todos registrados no [Defect Log](defeitos/defect-log.md):

| Momento | Teste que reprovou | Causa | Defeito |
|---|---|---|---|
| Unitários | UT-CNT-02 | Erro no próprio script (regex) | DEF-012 |
| Integração | IT-CFG-03 | Mensagem de "mesma senha" não reconhecida | DEF-013 |
| Aceitação | AT-03, AT-04 | Validação ignorada antes do histórico carregar | DEF-014 |
| Aceitação | AT-11 | Seletor ambíguo no teste (texto "Cólicas" aparece 2×) — ajuste do teste, não defeito do produto | — |
| E2E | E2E-01 | Usuária devolvida ao onboarding | DEF-015 |
| E2E | E2E-01 | Teste agia antes da hidratação do React — sincronização adicionada (`data-hydrated`) | — |
| E2E | E2E-08 | Carregamento prolongado com a nuvem fora do ar | DEF-016 |
| E2E | E2E-01 (paralelo) | Tempo-limite do teste | DEF-019 |
| Revisão visual (E2E-14) | — | Humor futuro na Home; texto do insight | DEF-017, DEF-018 |
| Redesign — revisão das capturas (E2E-14) | E2E-14 | Filtros de desfoque pesados; logo gigante; barras de sono invisíveis; fundos de fase fortes | DEF-020, DEF-021, DEF-022, DEF-025 |
| Redesign — revisão de código | — | Cronômetro da respiração não zerava ao recomeçar | DEF-023 |
| E2E (novas telas) | E2E-14, E2E-18 | Seletores ambíguos ("Mais", "Começar") — defeito do teste | DEF-024 |
| E2E (paralelo) | E2E-01, E2E-08, E2E-18 | Máquina de 2 CPUs saturada com 3 workers | DEF-026 |
| E2E (estilo minimalista) | E2E-14 | Rolagem horizontal na tela Humor (celular) | DEF-027 |
| E2E (estilo minimalista) | E2E-12 | Aviso de modo discreto ficou só ícone | DEF-028 |

## Defeitos

28 identificados · 28 corrigidos · 0 pendentes. Distribuição por origem: 9 pela auditoria (Fase 1), 1 pela revisão das regras de ciclo, 1 pelo build, 1 pela revisão de código do redesign, 16 pelos testes automatizados e revisão das evidências (8 antes, 6 durante o redesign com personagens e 2 na unificação com o estilo minimalista).

## Como reproduzir

Siga os comandos acima; os relatórios aparecem em `reports/` e as métricas são regeneradas em `docs/evidencias/metricas-execucao.md`. No GitHub, o workflow "Testes do Bloom" executa tudo e anexa os relatórios ao run.
