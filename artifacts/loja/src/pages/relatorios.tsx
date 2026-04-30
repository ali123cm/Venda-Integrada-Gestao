import { useState } from "react";
import {
  useGetProfitReport,
  useGetTopProducts,
  useGetIdleProducts,
  useGetSalesTrend,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatMt } from "@/lib/format";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp, TrendingDown, Package, DollarSign } from "lucide-react";

export default function ReportsPage() {
  const [days, setDays] = useState("30");
  const numDays = Number(days);

  const { data: profit, isLoading: loadingProfit } = useGetProfitReport({ days: numDays });
  const { data: topProducts, isLoading: loadingTop } = useGetTopProducts({ days: numDays, limit: 10 });
  const { data: idle, isLoading: loadingIdle } = useGetIdleProducts({ days: numDays });
  const { data: trend, isLoading: loadingTrend } = useGetSalesTrend({ days: numDays });

  return (
    <div className="flex-1 p-4 md:p-8 pt-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Relatórios</h2>
          <p className="text-muted-foreground">Análise do desempenho da loja.</p>
        </div>
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger className="w-[200px]" data-testid="select-period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Últimos 7 dias</SelectItem>
            <SelectItem value="30">Últimos 30 dias</SelectItem>
            <SelectItem value="90">Últimos 90 dias</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Receita</CardTitle>
            <DollarSign className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loadingProfit ? <Skeleton className="h-8 w-32" /> : (
              <div className="text-2xl font-bold">{formatMt(profit?.revenue)}</div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Custo</CardTitle>
            <Package className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loadingProfit ? <Skeleton className="h-8 w-32" /> : (
              <div className="text-2xl font-bold">{formatMt(profit?.cost)}</div>
            )}
          </CardContent>
        </Card>
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-primary">Lucro</CardTitle>
            <TrendingUp className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            {loadingProfit ? <Skeleton className="h-8 w-32" /> : (
              <>
                <div className="text-2xl font-bold text-primary">{formatMt(profit?.profit)}</div>
                <p className="text-xs text-muted-foreground mt-1">Margem: {profit?.margin?.toFixed(1) ?? 0}%</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Vendas por dia</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingTrend ? (
            <Skeleton className="h-[300px] w-full" />
          ) : trend && trend.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={trend}>
                <XAxis
                  dataKey="date"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => new Date(v).toLocaleDateString("pt-MZ", { day: "numeric", month: "short" })}
                />
                <YAxis fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(v: number) => [formatMt(v), "Receita"]}
                  labelFormatter={(l) => new Date(l).toLocaleDateString("pt-MZ", { day: "numeric", month: "long" })}
                />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">Sem dados.</div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" /> Mais vendidos
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loadingTop ? (
              <div className="p-4 space-y-2">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : !topProducts || topProducts.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">Sem dados.</div>
            ) : (
              <div className="divide-y">
                {topProducts.map((p, i) => (
                  <div key={p.productId} className="flex items-center gap-3 p-3" data-testid={`top-product-${p.productId}`}>
                    <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">{p.productName}</div>
                      <div className="text-xs text-muted-foreground">{p.quantitySold} un</div>
                    </div>
                    <div className="font-semibold text-sm">{formatMt(p.revenue)}</div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-muted-foreground" /> Produtos parados
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loadingIdle ? (
              <div className="p-4 space-y-2">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : !idle || idle.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">Tudo a vender. Boa!</div>
            ) : (
              <div className="divide-y">
                {idle.slice(0, 10).map((p) => (
                  <div key={p.productId} className="flex items-center justify-between p-3" data-testid={`idle-${p.productId}`}>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">{p.productName}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.daysSinceLastSale === null ? "Nunca vendido" : `${p.daysSinceLastSale} dias parado`}
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px]">{p.stock} un</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
