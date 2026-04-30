import { Link, useLocation } from "wouter";
import { 
  Home, 
  ShoppingCart, 
  Package, 
  Users, 
  BarChart3, 
  BellRing,
  Menu,
  Store
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface LayoutProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Início", icon: Home },
  { href: "/vendas/nova", label: "Nova Venda", icon: ShoppingCart, highlight: true },
  { href: "/vendas", label: "Vendas", icon: Store },
  { href: "/produtos", label: "Produtos", icon: Package },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/alertas", label: "Alertas", icon: BellRing },
];

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  return (
    <div className="flex h-[100dvh] w-full bg-background overflow-hidden flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-card h-full">
        <div className="p-6 border-b flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-primary-foreground shadow-sm">
            <Store className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-foreground">Gestão de Loja</h1>
        </div>
        
        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            
            if (item.highlight) {
              return (
                <Link key={item.href} href={item.href} className="block mb-6">
                  <Button 
                    size="lg" 
                    className="w-full justify-start gap-3 h-14 text-base font-medium shadow-md bg-primary hover:bg-primary/90 text-primary-foreground"
                  >
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </Button>
                </Link>
              );
            }

            return (
              <Link key={item.href} href={item.href} className="block">
                <Button 
                  variant={isActive ? "secondary" : "ghost"} 
                  className={`w-full justify-start gap-3 h-12 text-base ${isActive ? "font-semibold bg-secondary text-secondary-foreground" : "font-medium text-muted-foreground hover:text-foreground"}`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? "text-primary" : ""}`} />
                  {item.label}
                </Button>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between p-4 border-b bg-card z-10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground">
              <Store className="w-5 h-5" />
            </div>
            <h1 className="text-lg font-bold text-foreground">Gestão de Loja</h1>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto pb-[80px] md:pb-0 scroll-smooth">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[72px] bg-card border-t flex items-center justify-around px-2 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.05)] z-50">
        {NAV_ITEMS.filter(i => i.href === "/" || i.href === "/vendas/nova" || i.href === "/produtos" || i.href === "/alertas" || i.href === "/vendas").map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          
          if (item.highlight) {
            return (
              <Link key={item.href} href={item.href} className="relative -top-6 flex flex-col items-center justify-center w-16 h-16 rounded-full bg-primary text-primary-foreground shadow-lg border-4 border-background hover:scale-105 active:scale-95 transition-transform">
                <Icon className="w-7 h-7" />
              </Link>
            );
          }

          return (
            <Link key={item.href} href={item.href} className={`flex flex-col items-center justify-center w-16 h-full gap-1 transition-colors ${isActive ? "text-primary" : "text-muted-foreground"}`}>
              <Icon className={`w-6 h-6 ${isActive ? "fill-primary/20" : ""}`} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
