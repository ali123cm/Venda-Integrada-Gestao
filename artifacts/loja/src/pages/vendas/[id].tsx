import { Link, useParams } from "wouter";
import { useGetSale } from "@workspace/api-client-react";
import { getGetSaleQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { formatMt, formatDate } from "@/lib/format";
import { ArrowLeft, Receipt } from "lucide-react";

const PAYMENT_LABELS: Record<string, string> = {
  cash: "Dinheiro",
  mpesa: "M-Pesa",
  emola: "e-Mola",
  mkesh: "mKesh",
  card: "Cartão",
};

export default function SaleDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { data: sale, isLoading } = useGetSale(id, {
    query: { enabled: !!id, queryKey: getGetSaleQueryKey(id) },
  });

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!sale) {
    return (
      <div className="p-8 text-center text-muted-foreground">Venda não encontrada.</div>
    );
  }

  const subtotal = sale.items.reduce((s, i) => s + i.subtotal, 0);

  return (
    <div className="flex-1 p-4 md:p-8 pt-6 max-w-2xl mx-auto space-y-4">
      <Link href="/vendas">
        <Button variant="ghost" size="sm" data-testid="button-back">
          <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
        </Button>
      </Link>

      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <Receipt className="w-6 h-6" />
              </div>
              <div>
                <CardTitle>Venda #{sale.id}</CardTitle>
                <p className="text-sm text-muted-foreground">{formatDate(sale.createdAt)}</p>
              </div>
            </div>
            <Badge variant="outline">{PAYMENT_LABELS[sale.paymentMethod] ?? sale.paymentMethod}</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Cliente</div>
            <div className="font-medium mt-1">
              {sale.customerName ? (
                sale.customerId ? (
                  <Link href={`/clientes/${sale.customerId}`} className="text-primary hover:underline">
                    {sale.customerName}
                  </Link>
                ) : sale.customerName
              ) : "Cliente avulso"}
            </div>
          </div>

          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Itens</div>
            <div className="space-y-2">
              {sale.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2 border-b last:border-b-0" data-testid={`item-${item.id}`}>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">{item.productName}</div>
                    {item.variationName && (
                      <div className="text-xs text-muted-foreground">{item.variationName}</div>
                    )}
                    <div className="text-xs text-muted-foreground">
                      {item.quantity} × {formatMt(item.unitPrice)}
                    </div>
                  </div>
                  <div className="font-semibold">{formatMt(item.subtotal)}</div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Subtotal</span>
              <span>{formatMt(subtotal)}</span>
            </div>
            {sale.discount && sale.discount > 0 ? (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Desconto</span>
                <span>- {formatMt(sale.discount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between text-xl font-bold pt-2 border-t">
              <span>Total</span>
              <span className="text-primary">{formatMt(sale.total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
