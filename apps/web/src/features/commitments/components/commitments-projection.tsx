import type { CommitmentsOutput } from "@conti/validators/commitments";
import { Link } from "@tanstack/react-router";
import { MoneyValue } from "@/components/money-value";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPeriod } from "@/lib/period-presentation";
import { cn } from "@/lib/utils";

export function CommitmentsProjection({ report }: { report: CommitmentsOutput }) {
  const { projection } = report;
  return (
    <Card className="gap-4 overflow-x-auto p-5">
      <div className="grid gap-2">
        <h2 className="font-heading font-medium text-base">Projeção de saldo</h2>
        <p className="text-muted-foreground text-sm">
          Parte do saldo efetivado das contas incluídas no mês anterior e acumula a folga prevista
          da pessoa administradora. Valores futuros podem mudar.
        </p>
        {projection.firstNegativePeriod ? (
          <p className="text-destructive text-sm">
            Primeiro saldo negativo previsto em {formatPeriod(projection.firstNegativePeriod)}.
          </p>
        ) : null}
      </div>
      <Table aria-label="Projeção mensal de saldo">
        <TableHeader>
          <TableRow>
            <TableHead>Mês</TableHead>
            <TableHead className="text-right">Saldo inicial</TableHead>
            <TableHead className="text-right">Saldo projetado</TableHead>
            <TableHead>Lançamentos</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projection.months.map((month) => (
            <TableRow key={month.period}>
              <TableHead scope="row">{formatPeriod(month.period)}</TableHead>
              <TableCell className="text-right">
                <MoneyValue amount={month.openingBalance} />
              </TableCell>
              <TableCell className="text-right">
                <MoneyValue
                  amount={month.closingBalance}
                  className={cn(month.closingBalance < 0 && "text-destructive")}
                />
              </TableCell>
              <TableCell>
                <Link
                  className="text-brand-strong text-sm hover:underline"
                  search={{ period: month.period }}
                  to="/transactions"
                >
                  Consultar mês
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
