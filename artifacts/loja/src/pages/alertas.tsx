import { Link } from "wouter";
import {
  useGetLowStockAlerts,
  useGetRestockSuggestions,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMt } from "@/lib/format";
import { AlertCircle, Package, TrendingUp, ChevronRight } from "lucide-react";

export default function AlertsPage() {
  const { data: lowStock, isLoading: loadingLow } = useGetLowStockAlerts();
  const { data: suggestions, isLoading: loadingSugg } = useGetRestockSuggestions();

  return (
    <div className="flex-1 p-4 md:p-8 pt-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Alertas</h2>
        <p className="text-muted-foreground">Produtos que precisam da sua atenção.</p>
      </div>

      <Card className={lowStock && lowStock.length > 0 ? "border-destructive/30" : ""}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className={`w-5 h-5 ${lowStock && lowStock.length > 0 ? "text-destructive" : "text-muted-foreground"}`} />
            Stock baixo
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loadingLow ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : !lowStock || lowStock.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Tudo em ordem. Sem alertas de stock.</p>
            </div>
          ) : (
            <div className="divide-y">
              {lowStock.map((p) => (
                <Link key={p.productId} href={`/produtos/${p.productId}`}>
                  <div className="flex items-center justify-between p-4 hover:bg-accent/50 cursor-pointer" data-testid={`low-${p.productId}`}>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium">{p.productName}</div>
                      {p.category && (
                        <div className="text-xs text-muted-foreground">{p.category}</div>
                      )}
                      <div className="text-xs text-muted-foreground mt-1">Mínimo recomendado: {p.minStock} un</div>
                    </div>
                    <Badge variant="destructive" className="text-xs">
                      {p.stock} un
                    </Badge>
                    <ChevronRight className="w-4 h-4 text-muted-foreground ml-2" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" /> Sugestões de reposição
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loadingSugg ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : !suggestions || suggestions.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              Estoque saudável. Sem sugestões agora.
            </div>
          ) : (
            <div className="divide-y">
              {suggestions.map((s) => (
                <Link key={s.productId} href={`/produtos/${s.productId}`}>
                  <div className="flex items-center justify-between gap-3 p-4 hover:bg-accent/50 cursor-pointer" data-testid={`suggestion-${s.productId}`}>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium">{s.productName}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Stock: {s.currentStock} • Vendas/dia: {s.avgDailySales.toFixed(1)} • Resta {s.daysOfStockLeft}d
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-primary text-lg">+{s.suggestedQuantity}</div>
                      <div className="text-[10px] text-muted-foreground uppercase">repor</div>
                    </div>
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
