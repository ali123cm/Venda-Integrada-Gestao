import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import {
  useListProducts,
  useListCustomers,
  useCreateProduct,
  useCreateCustomer,
  useCreateSale,
  getListProductsQueryKey,
  getListSalesQueryKey,
  getGetDashboardSummaryQueryKey,
  getListCustomersQueryKey,
  getGetLowStockAlertsQueryKey,
  CreateSaleInputPaymentMethod,
} from "@workspace/api-client-react";
import type { Product, ProductVariation, Customer } from "@workspace/api-client-react";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { formatMt, getInitials } from "@/lib/format";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  User,
  X,
  Check,
  Banknote,
  Smartphone,
  CreditCard,
} from "lucide-react";

interface CartLine {
  key: string;
  productId: number;
  productName: string;
  variationId?: number;
  variationName?: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
}

const PAYMENT_OPTIONS = [
  { value: CreateSaleInputPaymentMethod.cash, label: "Dinheiro", icon: Banknote },
  { value: CreateSaleInputPaymentMethod.mpesa, label: "M-Pesa", icon: Smartphone },
  { value: CreateSaleInputPaymentMethod.emola, label: "e-Mola", icon: Smartphone },
  { value: CreateSaleInputPaymentMethod.mkesh, label: "mKesh", icon: Smartphone },
  { value: CreateSaleInputPaymentMethod.card, label: "Cartão", icon: CreditCard },
];

export default function NewSalePage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<typeof CreateSaleInputPaymentMethod[keyof typeof CreateSaleInputPaymentMethod]>(
    CreateSaleInputPaymentMethod.cash,
  );
  const [customerId, setCustomerId] = useState<number | undefined>(undefined);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [variationProduct, setVariationProduct] = useState<Product | null>(null);
  const [newCustomerOpen, setNewCustomerOpen] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");

  const { data: products, isLoading: isLoadingProducts } = useListProducts({
    search: search || undefined,
  });
  const { data: customers } = useListCustomers({
    search: customerSearch || undefined,
  });
  const createCustomer = useCreateCustomer();
  const createSale = useCreateSale();

  const selectedCustomer = useMemo(
    () => customers?.find((c) => c.id === customerId),
    [customers, customerId],
  );

  const total = useMemo(
    () => cart.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0),
    [cart],
  );

  function addProduct(product: Product) {
    if (product.hasVariations) {
      setVariationProduct(product);
      return;
    }
    if (product.stock <= 0) {
      toast({ title: "Sem stock", description: `${product.name} está esgotado.`, variant: "destructive" });
      return;
    }
    const key = `p-${product.id}`;
    setCart((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        if (existing.quantity >= existing.maxStock) {
          toast({ title: "Stock insuficiente", description: `Só restam ${existing.maxStock} unidades.`, variant: "destructive" });
          return prev;
        }
        return prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          productName: product.name,
          unitPrice: product.salePrice,
          quantity: 1,
          maxStock: product.stock,
        },
      ];
    });
  }

  function addVariation(product: Product, variation: ProductVariation) {
    if (variation.stock <= 0) {
      toast({ title: "Sem stock", description: `${product.name} - ${variation.name} esgotado.`, variant: "destructive" });
      return;
    }
    const key = `v-${product.id}-${variation.id}`;
    setCart((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        if (existing.quantity >= existing.maxStock) {
          toast({ title: "Stock insuficiente", description: `Só restam ${existing.maxStock} unidades.`, variant: "destructive" });
          return prev;
        }
        return prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          productName: product.name,
          variationId: variation.id,
          variationName: variation.name,
          unitPrice: variation.salePrice,
          quantity: 1,
          maxStock: variation.stock,
        },
      ];
    });
    setVariationProduct(null);
  }

  function changeQty(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((l) => {
          if (l.key !== key) return l;
          const next = l.quantity + delta;
          if (next > l.maxStock) {
            toast({ title: "Stock insuficiente", description: `Só restam ${l.maxStock} unidades.`, variant: "destructive" });
            return l;
          }
          return { ...l, quantity: next };
        })
        .filter((l) => l.quantity > 0),
    );
  }

  function removeLine(key: string) {
    setCart((prev) => prev.filter((l) => l.key !== key));
  }

  async function handleCreateCustomer() {
    if (!newCustomerName.trim() || !newCustomerPhone.trim()) {
      toast({ title: "Dados obrigatórios", description: "Nome e telefone são obrigatórios.", variant: "destructive" });
      return;
    }
    const created: Customer = await createCustomer.mutateAsync({
      data: { name: newCustomerName.trim(), phone: newCustomerPhone.trim() },
    });
    queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
    setCustomerId(created.id);
    setNewCustomerName("");
    setNewCustomerPhone("");
    setNewCustomerOpen(false);
    toast({ title: "Cliente criado", description: created.name });
  }

  async function handleFinalize() {
    if (cart.length === 0) {
      toast({ title: "Carrinho vazio", description: "Adicione produtos antes de finalizar.", variant: "destructive" });
      return;
    }
    try {
      await createSale.mutateAsync({
        data: {
          customerId: customerId ?? null,
          items: cart.map((l) => ({
            productId: l.productId,
            variationId: l.variationId ?? null,
            quantity: l.quantity,
          })),
          paymentMethod,
        },
      });
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetLowStockAlertsQueryKey() });
      toast({ title: "Venda registada", description: `${formatMt(total)} • ${cart.length} item(s).` });
      setCart([]);
      setCustomerId(undefined);
      setLocation("/vendas");
    } catch (e: any) {
      toast({ title: "Erro ao registar", description: e?.message ?? "Tente novamente.", variant: "destructive" });
    }
  }

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden">
      {/* Products panel */}
      <div className="flex-1 flex flex-col overflow-hidden border-r">
        <div className="p-4 border-b bg-card">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar produto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-12 text-base"
              data-testid="input-product-search"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {isLoadingProducts ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-32" />
              ))}
            </div>
          ) : !products || products.length === 0 ? (
            <div className="text-center text-muted-foreground py-12">Nenhum produto encontrado.</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
              {products.map((p) => {
                const out = !p.hasVariations && p.stock <= 0;
                return (
                  <button
                    key={p.id}
                    onClick={() => addProduct(p)}
                    disabled={out}
                    data-testid={`button-product-${p.id}`}
                    className="group text-left bg-card border rounded-lg p-3 hover:border-primary hover:shadow-md transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="aspect-square w-full rounded-md bg-secondary text-secondary-foreground flex items-center justify-center mb-2 font-bold text-2xl">
                      {getInitials(p.name)}
                    </div>
                    <div className="font-medium text-sm leading-tight line-clamp-2 mb-1">{p.name}</div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-primary text-sm">{formatMt(p.salePrice)}</span>
                      {p.hasVariations ? (
                        <Badge variant="outline" className="text-[10px]">Variações</Badge>
                      ) : (
                        <Badge variant={out ? "destructive" : p.stock <= p.minStock ? "secondary" : "outline"} className="text-[10px]">
                          {p.stock} un
                        </Badge>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cart panel */}
      <div className="w-full lg:w-[420px] flex flex-col bg-card border-t lg:border-t-0">
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="font-semibold flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" /> Carrinho
          </h2>
          {cart.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setCart([])} data-testid="button-clear-cart">
              Limpar
            </Button>
          )}
        </div>

        {/* Customer selector */}
        <div className="p-4 border-b space-y-2">
          <Label className="text-xs uppercase text-muted-foreground tracking-wide">Cliente</Label>
          <div className="flex gap-2">
            <Popover open={customerOpen} onOpenChange={setCustomerOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="flex-1 justify-start gap-2 h-11" data-testid="button-customer-select">
                  <User className="w-4 h-4" />
                  {selectedCustomer ? selectedCustomer.name : "Cliente avulso"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="p-0 w-[300px]" align="start">
                <div className="p-2 border-b">
                  <Input
                    autoFocus
                    placeholder="Buscar cliente..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    className="h-9"
                  />
                </div>
                <div className="max-h-64 overflow-y-auto">
                  <button
                    onClick={() => {
                      setCustomerId(undefined);
                      setCustomerOpen(false);
                    }}
                    className="w-full text-left p-3 hover:bg-accent border-b text-sm"
                  >
                    Cliente avulso
                  </button>
                  {customers?.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        setCustomerId(c.id);
                        setCustomerOpen(false);
                      }}
                      className="w-full text-left p-3 hover:bg-accent border-b last:border-b-0"
                      data-testid={`button-customer-${c.id}`}
                    >
                      <div className="font-medium text-sm">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{c.phone}</div>
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
            <Dialog open={newCustomerOpen} onOpenChange={setNewCustomerOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="h-11 w-11" data-testid="button-new-customer">
                  <Plus className="w-4 h-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Novo cliente rápido</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label>Nome</Label>
                    <Input value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} placeholder="Maria João" />
                  </div>
                  <div className="space-y-1">
                    <Label>Telefone</Label>
                    <Input value={newCustomerPhone} onChange={(e) => setNewCustomerPhone(e.target.value)} placeholder="+258 84 123 4567" />
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="ghost">Cancelar</Button>
                  </DialogClose>
                  <Button onClick={handleCreateCustomer} disabled={createCustomer.isPending}>
                    Criar
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Cart lines */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {cart.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <ShoppingCart className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Toque num produto para adicionar.</p>
            </div>
          ) : (
            cart.map((l) => (
              <div key={l.key} className="flex items-start gap-2 p-2 rounded-lg border" data-testid={`cart-line-${l.key}`}>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm leading-tight">{l.productName}</div>
                  {l.variationName && (
                    <div className="text-xs text-muted-foreground">{l.variationName}</div>
                  )}
                  <div className="text-xs text-muted-foreground mt-1">{formatMt(l.unitPrice)} cada</div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => changeQty(l.key, -1)} data-testid={`button-decrease-${l.key}`}>
                    <Minus className="w-3 h-3" />
                  </Button>
                  <span className="w-7 text-center font-semibold text-sm">{l.quantity}</span>
                  <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => changeQty(l.key, 1)} data-testid={`button-increase-${l.key}`}>
                    <Plus className="w-3 h-3" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeLine(l.key)} data-testid={`button-remove-${l.key}`}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Payment + total */}
        <div className="border-t p-4 space-y-3 bg-card">
          <div>
            <Label className="text-xs uppercase text-muted-foreground tracking-wide mb-2 block">Pagamento</Label>
            <RadioGroup
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v as any)}
              className="grid grid-cols-3 gap-2"
            >
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.value;
                return (
                  <Label
                    key={opt.value}
                    className={`flex flex-col items-center gap-1 p-2 rounded-md border cursor-pointer transition-colors ${active ? "border-primary bg-primary/5 text-primary" : "hover:bg-accent"}`}
                    data-testid={`payment-${opt.value}`}
                  >
                    <RadioGroupItem value={opt.value} className="sr-only" />
                    <Icon className="w-4 h-4" />
                    <span className="text-[11px] font-medium">{opt.label}</span>
                  </Label>
                );
              })}
            </RadioGroup>
          </div>

          <div className="flex items-center justify-between text-lg">
            <span className="font-medium">Total</span>
            <span className="font-bold text-primary text-2xl" data-testid="text-total">{formatMt(total)}</span>
          </div>

          <Button
            className="w-full h-14 text-base font-semibold"
            onClick={handleFinalize}
            disabled={createSale.isPending || cart.length === 0}
            data-testid="button-finalize"
          >
            <Check className="w-5 h-5 mr-2" />
            {createSale.isPending ? "A registar..." : "Finalizar Venda"}
          </Button>
        </div>
      </div>

      {/* Variation picker */}
      <Dialog open={!!variationProduct} onOpenChange={(o) => !o && setVariationProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{variationProduct?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {variationProduct?.variations?.map((v) => (
              <button
                key={v.id}
                onClick={() => addVariation(variationProduct, v)}
                disabled={v.stock <= 0}
                className="w-full flex items-center justify-between p-3 border rounded-lg hover:border-primary hover:bg-primary/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                data-testid={`variation-${v.id}`}
              >
                <div className="text-left">
                  <div className="font-medium">{v.name}</div>
                  <div className="text-xs text-muted-foreground">{v.stock} un disponíveis</div>
                </div>
                <div className="font-bold text-primary">{formatMt(v.salePrice)}</div>
              </button>
            ))}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost"><X className="w-4 h-4 mr-1" /> Cancelar</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
