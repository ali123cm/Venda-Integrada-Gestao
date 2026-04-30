import { useState } from "react";
import { Link } from "wouter";
import { useListSales, useListCustomers } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatMt, formatDate } from "@/lib/format";
import { ShoppingCart, ChevronRight } from "lucide-react";

const PAYMENT_LABELS: Record<string, string> = {
  cash: "Dinheiro",
  mpesa: "M-Pesa",
  emola: "e-Mola",
  mkesh: "mKesh",
  card: "Cartão",
};

export default function SalesListPage() {
  const [customerId, setCustomerId] = useState<string>("all");
  const { data: sales, isLoading } = useListSales({
    customerId: customerId !== "all" ? Number(customerId) : undefined,
    limit: 100,
  });
  const { data: customers } = useListCustomers({});

  return (
    <div className="flex-1 p-4 md:p-8 pt-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Vendas</h2>
          <p className="text-muted-foreground">Histórico das vendas registadas.</p>
        </div>
        <Link href="/vendas/nova">
          <Button size="lg" data-testid="button-new-sale">
            <ShoppingCart className="w-5 h-5 mr-2" /> Nova Venda
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4 flex-wrap">
          <CardTitle>Lista de vendas</CardTitle>
          <div className="w-[220px]">
            <Select value={customerId} onValueChange={setCustomerId}>
              <SelectTrigger data-testid="select-customer-filter">
                <SelectValue placeholder="Todos os clientes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os clientes</SelectItem>
                {customers?.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : !sales || sales.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <ShoppingCart className="w-10 h-10 mx-auto mb-3 opacity-30" />
              Nenhuma venda registada.
            </div>
          ) : (
            <div className="divide-y">
              {sales.map((s) => (
                <Link key={s.id} href={`/vendas/${s.id}`}>
                  <div className="flex items-center justify-between gap-4 p-4 hover:bg-accent/50 transition-colors cursor-pointer" data-testid={`sale-row-${s.id}`}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold">#{s.id}</span>
                        <Badge variant="outline" className="text-xs">{PAYMENT_LABELS[s.paymentMethod] ?? s.paymentMethod}</Badge>
                        {s.customerName && <span className="text-sm text-muted-foreground">{s.customerName}</span>}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {formatDate(s.createdAt)} • {s.itemCount} item(s)
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-primary">{formatMt(s.total)}</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
