import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import {
  useGetCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
  getGetCustomerQueryKey,
  getListCustomersQueryKey,
} from "@workspace/api-client-react";
import { queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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
import { formatMt, formatPhone, formatDate, getInitials } from "@/lib/format";
import { ArrowLeft, Trash2, Save, ShoppingCart } from "lucide-react";

const PAYMENT_LABELS: Record<string, string> = {
  cash: "Dinheiro", mpesa: "M-Pesa", emola: "e-Mola", mkesh: "mKesh", card: "Cartão",
};

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: customer, isLoading } = useGetCustomer(id, {
    query: { enabled: !!id, queryKey: getGetCustomerQueryKey(id) },
  });
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();

  const [form, setForm] = useState({ name: "", phone: "", notes: "" });

  useEffect(() => {
    if (customer) {
      setForm({ name: customer.name, phone: customer.phone, notes: customer.notes ?? "" });
    }
  }, [customer]);

  if (isLoading || !customer) {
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
      await updateCustomer.mutateAsync({
        id,
        data: { name: form.name.trim(), phone: form.phone.trim(), notes: form.notes.trim() || undefined },
      });
      queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetCustomerQueryKey(id) });
      toast({ title: "Cliente atualizado" });
    } catch (e: any) {
      toast({ title: "Erro", description: e?.message ?? "Falha ao atualizar.", variant: "destructive" });
    }
  }

  async function handleDelete() {
    try {
      await deleteCustomer.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
      toast({ title: "Cliente eliminado" });
      setLocation("/clientes");
    } catch (e: any) {
      toast({ title: "Erro", description: e?.message ?? "Falha ao eliminar.", variant: "destructive" });
    }
  }

  return (
    <div className="flex-1 p-4 md:p-8 pt-6 max-w-3xl mx-auto space-y-4">
      <Link href="/clientes">
        <Button variant="ghost" size="sm" data-testid="button-back">
          <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
        </Button>
      </Link>

      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-lg">
              {getInitials(customer.name)}
            </div>
            <div className="flex-1">
              <CardTitle>{customer.name}</CardTitle>
              <p className="text-sm text-muted-foreground">{formatPhone(customer.phone)}</p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-destructive" data-testid="button-delete">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Eliminar cliente?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação não pode ser desfeita. O histórico de vendas associado será preservado.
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
        <CardContent className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="border rounded-lg p-3 bg-muted/30">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">Total gasto</div>
              <div className="text-xl font-bold text-primary mt-1">{formatMt(customer.totalSpent)}</div>
            </div>
            <div className="border rounded-lg p-3 bg-muted/30">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">Compras</div>
              <div className="text-xl font-bold mt-1">{customer.totalPurchases}</div>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nome</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="input-name" />
            </div>
            <div className="space-y-1.5">
              <Label>Telefone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} data-testid="input-phone" />
            </div>
            <div className="space-y-1.5">
              <Label>Notas</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} />
            </div>
            <Button type="submit" className="w-full" disabled={updateCustomer.isPending} data-testid="button-save">
              <Save className="w-4 h-4 mr-2" />
              {updateCustomer.isPending ? "A guardar..." : "Guardar Alterações"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Compras recentes</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {customer.recentSales.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Sem compras ainda.</p>
            </div>
          ) : (
            <div className="divide-y">
              {customer.recentSales.map((s) => (
                <Link key={s.id} href={`/vendas/${s.id}`}>
                  <div className="flex items-center justify-between p-4 hover:bg-accent/50 cursor-pointer">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">#{s.id}</span>
                        <Badge variant="outline" className="text-[10px]">{PAYMENT_LABELS[s.paymentMethod] ?? s.paymentMethod}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">{formatDate(s.createdAt)}</div>
                    </div>
                    <div className="font-bold text-primary">{formatMt(s.total)}</div>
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
