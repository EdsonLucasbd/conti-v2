# Plano de evolução do Conti

## Objetivo

Reduzir divergências financeiras, facilitar a manutenção e ampliar o planejamento mensal.
Cada etapa deve ser validada isoladamente antes de avançar.

## Estado da primeira rodada

As etapas financeiras receberam testes de reconciliação e documentação. A manutenção isolou
o leitor de planilhas e padronizou os finais de linha. As medições cobrem cálculos em memória e
consultas de contas no PostgreSQL, com otimização da busca de ocorrências por série. A projeção mensal está disponível
em Compromissos futuros, junto com links para os lançamentos do mês.

Ainda falta medir a latência de ponta a ponta da Visão geral. O histórico patrimonial completo depende de definir a cobertura de bens e dívidas
ao longo do tempo. As metas existentes continuam disponíveis para acompanhamento individual.

## 1. Consistência financeira

- Documentar as diferenças entre responsabilidade da pessoa, movimentação da conta e competência.
- Cobrir saldo, entradas, saídas e fluxo de caixa com valores em centavos, ajustes e períodos.
- Preservar as regras pessoais do painel e explicitar sua diferença em relação ao extrato.
- Validar lançamentos divididos, baixas, transferências e recorrências com integrações PostgreSQL.

Critério de conclusão: testes de domínio e integrações relacionados passam e os indicadores
reconciliam com a soma dos movimentos efetivos.

## 2. Manutenção e desenvolvimento

- Extrair casos de uso independentes do serviço de transações gradualmente.
- Manter contratos HTTP, direção de dependências e comportamento existente.
- Padronizar finais de linha e verificar o processo de testes no Windows.

Critério de conclusão: testes de regressão, tipagem e verificações dos arquivos alterados passam.

## 3. Desempenho

- Medir tempos e quantidade de consultas com históricos de 10 mil, 50 mil e 100 mil lançamentos.
- Identificar consultas dominantes antes de alterar índices ou introduzir cache.
- Comparar resultados financeiros e tempos antes e depois de cada otimização.

Critério de conclusão: relatório reproduzível com métricas e resultados equivalentes.

## 4. Planejamento e experiência

- Evoluir a visão de compromissos com saldo inicial, receita, compromissos e saldo projetado.
- Diferenciar projeção de saldo efetivado e indicar os limites dos dados disponíveis.
- Exibir a composição dos indicadores e facilitar a navegação aos lançamentos de origem.
- Avaliar histórico patrimonial e metas após validar a projeção com dados reais.

Critério de conclusão: cálculo testado em centavos, contrato documentado e interface com estados
de carregamento, ausência de dados e erro.

## Publicação

Branches locais isolam mudanças por etapa. Versões e tags seguem o fluxo de release do projeto
quando houver solicitação explícita de publicação.
