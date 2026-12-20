# Medição dos cálculos de contas

Execute `pnpm benchmark:accounts` para medir resumo e fluxo de caixa com 10 mil, 50 mil e
100 mil movimentos sintéticos. O comando valida o saldo em centavos e mostra a mediana de
cinco execuções por tamanho.

Uma execução local no Windows apresentou 2,94 ms, 6,57 ms e 16,15 ms, respectivamente.
Os valores dependem da máquina e da carga. O teste mede apenas os cálculos em memória e
exclui leitura do PostgreSQL, expansão de recorrências e tempo de HTTP.

Para medir acesso ao PostgreSQL, configure `TEST_DATABASE_URL` com uma instância local de testes
e execute `pnpm benchmark:accounts:db`. O comando cria um banco temporário, aplica as migrações,
insere dados sintéticos e remove esse banco ao terminar. Exige permissão para criar bancos.

Na mesma máquina, resumo e fluxo juntos levaram 129,09 ms, 478,93 ms e 910,97 ms para
10 mil, 50 mil e 100 mil lançamentos. Cada execução realizou seis consultas. Os tempos são
medianas de três execuções e não incluem HTTP nem renderização. Compare saldos e tempos antes
de decidir por novos índices ou cache.
