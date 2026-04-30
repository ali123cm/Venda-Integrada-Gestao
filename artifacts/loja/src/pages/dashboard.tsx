import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetDashboardSummary, useGetSalesTrend, useGetTopProducts, useGetTopCustomers, useGetRestockSuggestions } from "@workspace/api-client-react";
import { formatMt } from "@/lib/format";
import { Package, TrendingUp, Users, DollarSign, AlertCircle, ShoppingCart } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

function MetricCard({ title, value, icon: Icon, loading }: { title: string; value: string; icon: any; loading: boolean }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-7 w-[100px]" />
        ) : (
          <div className="text-2xl font-bold">{value}</div>
        )}
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: trend, isLoading: isLoadingTrend } = useGetSalesTrend({ days: 14 });
  const { data: topProducts, isLoading: isLoadingTopProducts } = useGetTopProducts({ days: 30, limit: 5 });
  const { data: topCustomers, isLoading: isLoadingTopCustomers } = useGetTopCustomers({ limit: 5 });
  const { data: suggestions, isLoading: isLoadingSuggestions } = useGetRestockSuggestions();

  return (
    <div className="flex-1 p-4 md:p-8 pt-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Bom dia!</h2>
          <p className="text-muted-foreground">Aqui está o resumo da sua loja hoje.</p>
        </div>
        <Link href="/vendas/nova" className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 gap-2 shadow-md">
          <ShoppingCart className="w-5 h-5" />
          Nova Venda
        </Link>
      </div>

      {summary?.lowStockCount ? (
        <Link href="/alertas">
          <div className="bg-destructive/10 text-destructive border-destructive/20 border p-4 rounded-lg flex items-center gap-3 hover:bg-destructive/20 transition-colors cursor-pointer">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <div>
              <p className="font-semibold">Atenção ao stock!</p>
              <p className="text-sm">Existem {summary.lowStockCount} produtos com stock baixo. Clique para ver.</p>
            </div>
          </div>
        </Link>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard 
          title="Vendas Hoje" 
          value={summary?.salesToday?.toString() || "0"} 
          icon={TrendingUp} 
          loading={isLoadingSummary} 
        />
        <MetricCard 
          title="Receita Hoje" 
          value={formatMt(summary?.revenueToday)} 
          icon={DollarSign} 
          loading={isLoadingSummary} 
        />
        <MetricCard 
          title="Lucro Hoje" 
          value={formatMt(summary?.profitToday)} 
          icon={DollarSign} 
          loading={isLoadingSummary} 
        />
        <MetricCard 
          title="Vendas Mês" 
          value={summary?.salesThisMonth?.toString() || "0"} 
          icon={Package} 
          loading={isLoadingSummary} 
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Tendência de Vendas (14 dias)</CardTitle>
          </CardHeader>
          <CardContent className="pl-0">
            {isLoadingTrend ? (
              <div className="h-[300px] flex items-center justify-center"><Skeleton className="h-full w-full mx-4" /></div>
            ) : trend && trend.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={trend} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="date" 
                    stroke="#888888" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => new Date(value).toLocaleDateString('pt-MZ', { day: 'numeric', month: 'short' })}
                  />
                  <YAxis 
                    stroke="#888888" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `${value}`}
                  />
                  <Tooltip 
                    formatter={(value: number) => [formatMt(value), "Receita"]}
                    labelFormatter={(label) => new Date(label).toLocaleDateString('pt-MZ', { day: 'numeric', month: 'long', year: 'numeric' })}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorRevenue)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">Sem dados suficientes</div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Produtos Mais Vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingTopProducts ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : topProducts && topProducts.length > 0 ? (
              <div className="space-y-4">
                {topProducts.map((product) => (
                  <div key={product.productId} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center font-semibold text-xs">
                        {product.productName.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium leading-none">{product.productName}</p>
                        <p className="text-xs text-muted-foreground">{product.quantitySold} unidades vendidas</p>
                      </div>
                    </div>
                    <div className="font-medium text-sm">
                      {formatMt(product.revenue)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-4">Sem dados de produtos</div>
            )}
          </CardContent>
        </Card>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Melhores Clientes</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingTopCustomers ? (
               <div className="space-y-4">
               {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
             </div>
            ) : topCustomers && topCustomers.length > 0 ? (
              <div className="space-y-4">
                {topCustomers.map(c => (
                  <div key={c.customerId} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-xs">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-medium leading-none">{c.name}</p>
                        <p className="text-xs text-muted-foreground">{c.totalPurchases} compras</p>
                      </div>
                    </div>
                    <div className="font-medium text-sm">
                      {formatMt(c.totalSpent)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-4">Sem dados de clientes</div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Sugestões de Reposição</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingSuggestions ? (
              <div className="space-y-4">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
            ) : suggestions && suggestions.length > 0 ? (
              <div className="space-y-4">
                {suggestions.slice(0, 5).map(s => (
                  <div key={s.productId} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium leading-none">{s.productName}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Stock atual: {s.currentStock} &bull; Vendas dia: {s.avgDailySales.toFixed(1)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-primary">+{s.suggestedQuantity}</p>
                      <p className="text-xs text-muted-foreground">sugestão</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
               <div className="text-center text-muted-foreground py-4">Estoque saudável. Sem sugestões no momento.</div>
            )}
          </CardContent>
        </Card>
      </div>

    </div>
  );
}