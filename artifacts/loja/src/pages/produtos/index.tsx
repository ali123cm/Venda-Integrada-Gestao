import { useState, useMemo } from "react";
import { Link } from "wouter";
import { useListProducts } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { formatMt, getInitials } from "@/lib/format";
import { Search, Plus, Package, ChevronRight } from "lucide-react";

export default function ProductsListPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");

  const { data: products, isLoading } = useListProducts({
    search: search || undefined,
    category: category !== "all" ? category : undefined,
  });

  const { data: allProducts } = useListProducts({});
  const categories = useMemo(() => {
    if (!allProducts) return [];
    return Array.from(new Set(allProducts.map((p) => p.category))).sort();
  }, [allProducts]);

  return (
    <div className="flex-1 p-4 md:p-8 pt-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Produtos</h2>
          <p className="text-muted-foreground">Catálogo da loja.</p>
        </div>
        <Link href="/produtos/novo">
          <Button size="lg" data-testid="button-new-product">
            <Plus className="w-5 h-5 mr-2" /> Novo Produto
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar produto..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search"
              />
            </div>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="sm:w-[200px]" data-testid="select-category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas categorias</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !products || products.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
              Nenhum produto encontrado.
            </div>
          ) : (
            <div className="divide-y">
              {products.map((p) => {
                const stock = p.hasVariations ? p.totalStock : p.stock;
                const low = !p.hasVariations && p.stock <= p.minStock;
                return (
                  <Link key={p.id} href={`/produtos/${p.id}`}>
                    <div className="flex items-center gap-3 p-4 hover:bg-accent/50 transition-colors cursor-pointer" data-testid={`product-row-${p.id}`}>
                      <div className="w-12 h-12 rounded-lg bg-secondary text-secondary-foreground flex items-center justify-center font-bold">
                        {getInitials(p.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{p.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {p.category} • SKU {p.sku}
                          {p.hasVariations && " • c/ variações"}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-primary">{formatMt(p.salePrice)}</div>
                        <Badge variant={low ? "destructive" : "outline"} className="text-[10px] mt-1">
                          {stock} un
                        </Badge>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
