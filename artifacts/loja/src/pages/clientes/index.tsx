import { useState } from "react";
import { Link } from "wouter";
import { useListCustomers } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMt, formatPhone, formatDate, getInitials } from "@/lib/format";
import { Search, Plus, Users, ChevronRight } from "lucide-react";

export default function CustomersListPage() {
  const [search, setSearch] = useState("");
  const { data: customers, isLoading } = useListCustomers({
    search: search || undefined,
  });

  return (
    <div className="flex-1 p-4 md:p-8 pt-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Clientes</h2>
          <p className="text-muted-foreground">A sua base de clientes.</p>
        </div>
        <Link href="/clientes/novo">
          <Button size="lg" data-testid="button-new-customer">
            <Plus className="w-5 h-5 mr-2" /> Novo Cliente
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou telefone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !customers || customers.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
              Nenhum cliente cadastrado.
            </div>
          ) : (
            <div className="divide-y">
              {customers.map((c) => (
                <Link key={c.id} href={`/clientes/${c.id}`}>
                  <div className="flex items-center gap-3 p-4 hover:bg-accent/50 transition-colors cursor-pointer" data-testid={`customer-row-${c.id}`}>
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-sm">
                      {getInitials(c.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{c.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatPhone(c.phone)}
                        {c.lastPurchaseAt && <> • Última: {formatDate(c.lastPurchaseAt, "dd MMM")}</>}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-sm">{formatMt(c.totalSpent)}</div>
                      <div className="text-xs text-muted-foreground">{c.totalPurchases} compras</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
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
