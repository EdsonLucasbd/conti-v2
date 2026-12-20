# Medição dos cálculos de contas

Execute `pnpm benchmark:accounts` para medir resumo e fluxo de caixa com 10 mil, 50 mil e
100 mil movimentos sintéticos. O comando valida o saldo em centavos e mostra a mediana de
cinco execuções por tamanho.

Uma execução local no Windows apresentou 2,94 ms, 6,57 ms e 16,15 ms, respectivamente.
Os valores dependem da máquina e da carga. O teste mede apenas os cálculos em memória e
exclui leitura do PostgreSQL, expansão de recorrências e tempo de HTTP.

Para avaliar consultas reais, registre tempos e quantidade de consultas com uma base de teste
representativa antes de decidir por novos índices ou cache. Compare os saldos antes e depois.
