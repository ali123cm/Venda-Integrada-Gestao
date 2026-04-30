import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import {
  useGetProduct,
  useUpdateProduct,
  useDeleteProduct,
  getGetProductQueryKey,
  getListProductsQueryKey,
  getGetDashboardSummaryQueryKey,
} from "@workspace/api-client-react";
import { queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { formatMt, getInitials } from "@/lib/format";
import { ArrowLeft, Trash2, Save } from "lucide-react";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: product, isLoading } = useGetProduct(id, {
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id) },
  });
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const [form, setForm] = useState({
    name: "",
    sku: "",
    category: "",
    costPrice: "",
    salePrice: "",
    stock: "",
    minStock: "",
  });

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name,
        sku: product.sku,
        category: product.category,
        costPrice: String(product.costPrice),
        salePrice: String(product.salePrice),
        stock: String(product.stock),
        minStock: String(product.minStock),
      });
    }
  }, [product]);

  if (isLoading || !product) {
    return (
      <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      await updateProduct.mutateAsync({
        id,
        data: {
          name: form.name.trim(),
          sku: form.sku.trim(),
          category: form.category.trim(),
          costPrice: Number(form.costPrice),
          salePrice: Number(form.salePrice),
          stock: Number(form.stock),
          minStock: Number(form.minStock),
        },
      });
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id) });
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      toast({ title: "Produto atualizado" });
    } catch (e: any) {
      toast({ title: "Erro", description: e?.message ?? "Falha ao atualizar.", variant: "destructive" });
    }
  }

  async function handleDelete() {
    try {
      await deleteProduct.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      toast({ title: "Produto eliminado" });
      setLocation("/produtos");
    } catch (e: any) {
      toast({ title: "Erro", description: e?.message ?? "Falha ao eliminar.", variant: "destructive" });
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
        <CardHeader className="border-b">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-lg bg-secondary text-secondary-foreground flex items-center justify-center font-bold text-lg">
              {getInitials(product.name)}
            </div>
            <div className="flex-1">
              <CardTitle>{product.name}</CardTitle>
              <p className="text-sm text-muted-foreground">{product.category} • SKU {product.sku}</p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-destructive" data-testid="button-delete">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Eliminar produto?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação não pode ser desfeita. O produto será removido do catálogo.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Eliminar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Nome</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="input-name" />
              </div>
              <div className="space-y-1.5">
                <Label>SKU</Label>
                <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Categoria</Label>
                <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Stock atual</Label>
                <Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} disabled={product.hasVariations} />
              </div>
              <div className="space-y-1.5">
                <Label>Custo (MT)</Label>
                <Input type="number" step="0.01" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Venda (MT)</Label>
                <Input type="number" step="0.01" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Stock mínimo</Label>
                <Input type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} />
              </div>
            </div>

            {product.hasVariations && product.variations && (
              <div className="space-y-2 pt-2">
                <Label>Variações</Label>
                <div className="space-y-2">
                  {product.variations.map((v) => (
                    <div key={v.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <div className="font-medium text-sm">{v.name}</div>
                        <div className="text-xs text-muted-foreground">SKU {v.sku}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-primary">{formatMt(v.salePrice)}</div>
                        <Badge variant="outline" className="text-[10px] mt-1">{v.stock} un</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={updateProduct.isPending} data-testid="button-save">
              <Save className="w-4 h-4 mr-2" />
              {updateProduct.isPending ? "A guardar..." : "Guardar Alterações"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
