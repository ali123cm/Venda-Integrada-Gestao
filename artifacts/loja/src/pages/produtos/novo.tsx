import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  useCreateProduct,
  getListProductsQueryKey,
  getGetDashboardSummaryQueryKey,
} from "@workspace/api-client-react";
import { queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";

interface VariationDraft {
  key: string;
  name: string;
  sku: string;
  costPrice: string;
  salePrice: string;
  stock: string;
}

export default function NewProductPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createProduct = useCreateProduct();

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [stock, setStock] = useState("0");
  const [minStock, setMinStock] = useState("5");
  const [variations, setVariations] = useState<VariationDraft[]>([]);

  function addVariation() {
    setVariations((v) => [
      ...v,
      { key: String(Date.now()), name: "", sku: "", costPrice: "", salePrice: "", stock: "0" },
    ]);
  }

  function updateVariation(key: string, patch: Partial<VariationDraft>) {
    setVariations((v) => v.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  }

  function removeVariation(key: string) {
    setVariations((v) => v.filter((x) => x.key !== key));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !sku.trim() || !category.trim()) {
      toast({ title: "Dados em falta", description: "Preencha nome, SKU e categoria.", variant: "destructive" });
      return;
    }
    const cp = Number(costPrice);
    const sp = Number(salePrice);
    if (!Number.isFinite(cp) || !Number.isFinite(sp) || cp < 0 || sp < 0) {
      toast({ title: "Preços inválidos", description: "Verifique os preços de custo e venda.", variant: "destructive" });
      return;
    }
    try {
      await createProduct.mutateAsync({
        data: {
          name: name.trim(),
          sku: sku.trim(),
          category: category.trim(),
          costPrice: cp,
          salePrice: sp,
          stock: Number(stock) || 0,
          minStock: Number(minStock) || 0,
          variations: variations.length
            ? variations.map((v) => ({
                name: v.name.trim(),
                sku: v.sku.trim(),
                costPrice: Number(v.costPrice) || 0,
                salePrice: Number(v.salePrice) || 0,
                stock: Number(v.stock) || 0,
              }))
            : undefined,
        },
      });
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      toast({ title: "Produto criado", description: name });
      setLocation("/produtos");
    } catch (e: any) {
      toast({ title: "Erro", description: e?.message ?? "Falha ao criar produto.", variant: "destructive" });
    }
  }

  return (
    <div className="flex-1 p-4 md:p-8 pt-6 max-w-3xl mx-auto space-y-4">
      <Link href="/produtos">
        <Button variant="ghost" size="sm" data-testid="button-back">
          <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
        </Button>
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Novo Produto</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Nome *</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Coca-Cola 500ml" data-testid="input-name" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sku">SKU *</Label>
                <Input id="sku" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="COCA500" data-testid="input-sku" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="category">Categoria *</Label>
                <Input id="category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Bebidas" data-testid="input-category" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="costPrice">Preço de custo (MT) *</Label>
                <Input id="costPrice" type="number" step="0.01" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} data-testid="input-cost" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="salePrice">Preço de venda (MT) *</Label>
                <Input id="salePrice" type="number" step="0.01" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} data-testid="input-price" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="stock">Stock inicial</Label>
                <Input id="stock" type="number" value={stock} onChange={(e) => setStock(e.target.value)} data-testid="input-stock" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="minStock">Stock mínimo (alerta)</Label>
                <Input id="minStock" type="number" value={minStock} onChange={(e) => setMinStock(e.target.value)} data-testid="input-min-stock" />
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base">Variações</Label>
                  <p className="text-xs text-muted-foreground">Use para tamanhos, cores, embalagens.</p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addVariation} data-testid="button-add-variation">
                  <Plus className="w-4 h-4 mr-1" /> Adicionar
                </Button>
              </div>

              {variations.map((v) => (
                <div key={v.key} className="border rounded-lg p-3 space-y-3 bg-muted/30">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Variação</span>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeVariation(v.key)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div className="grid md:grid-cols-2 gap-3">
                    <Input placeholder="Nome (ex: 1L)" value={v.name} onChange={(e) => updateVariation(v.key, { name: e.target.value })} />
                    <Input placeholder="SKU" value={v.sku} onChange={(e) => updateVariation(v.key, { sku: e.target.value })} />
                    <Input type="number" step="0.01" placeholder="Custo" value={v.costPrice} onChange={(e) => updateVariation(v.key, { costPrice: e.target.value })} />
                    <Input type="number" step="0.01" placeholder="Venda" value={v.salePrice} onChange={(e) => updateVariation(v.key, { salePrice: e.target.value })} />
                    <Input type="number" placeholder="Stock" value={v.stock} onChange={(e) => updateVariation(v.key, { stock: e.target.value })} />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-3 pt-2">
              <Link href="/produtos" className="flex-1">
                <Button type="button" variant="outline" className="w-full">Cancelar</Button>
              </Link>
              <Button type="submit" className="flex-1" disabled={createProduct.isPending} data-testid="button-submit">
                {createProduct.isPending ? "A criar..." : "Criar Produto"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
