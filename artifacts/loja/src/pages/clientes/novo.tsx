import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  useCreateCustomer,
  getListCustomersQueryKey,
} from "@workspace/api-client-react";
import { queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";

export default function NewCustomerPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createCustomer = useCreateCustomer();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      toast({ title: "Dados em falta", description: "Preencha nome e telefone.", variant: "destructive" });
      return;
    }
    try {
      await createCustomer.mutateAsync({
        data: { name: name.trim(), phone: phone.trim(), notes: notes.trim() || undefined },
      });
      queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
      toast({ title: "Cliente criado", description: name });
      setLocation("/clientes");
    } catch (e: any) {
      toast({ title: "Erro", description: e?.message ?? "Falha ao criar cliente.", variant: "destructive" });
    }
  }

  return (
    <div className="flex-1 p-4 md:p-8 pt-6 max-w-xl mx-auto space-y-4">
      <Link href="/clientes">
        <Button variant="ghost" size="sm" data-testid="button-back">
          <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
        </Button>
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Novo Cliente</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Nome *</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Maria João" data-testid="input-name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Telefone *</Label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+258 84 123 4567" data-testid="input-phone" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Notas</Label>
              <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Cliente regular, prefere M-Pesa..." rows={3} data-testid="input-notes" />
            </div>

            <div className="flex gap-3 pt-2">
              <Link href="/clientes" className="flex-1">
                <Button type="button" variant="outline" className="w-full">Cancelar</Button>
              </Link>
              <Button type="submit" className="flex-1" disabled={createCustomer.isPending} data-testid="button-submit">
                {createCustomer.isPending ? "A criar..." : "Criar Cliente"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
