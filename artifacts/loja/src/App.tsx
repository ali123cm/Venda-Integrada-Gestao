import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { queryClient } from "@/lib/queryClient";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";

// Pages
import DashboardPage from "@/pages/dashboard";
import NewSalePage from "@/pages/vendas/nova";
import SalesListPage from "@/pages/vendas/index";
import SaleDetailPage from "@/pages/vendas/[id]";
import ProductsListPage from "@/pages/produtos/index";
import NewProductPage from "@/pages/produtos/novo";
import ProductDetailPage from "@/pages/produtos/[id]";
import CustomersListPage from "@/pages/clientes/index";
import NewCustomerPage from "@/pages/clientes/novo";
import CustomerDetailPage from "@/pages/clientes/[id]";
import ReportsPage from "@/pages/relatorios";
import AlertsPage from "@/pages/alertas";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/vendas/nova" component={NewSalePage} />
        <Route path="/vendas" component={SalesListPage} />
        <Route path="/vendas/:id" component={SaleDetailPage} />
        <Route path="/produtos" component={ProductsListPage} />
        <Route path="/produtos/novo" component={NewProductPage} />
        <Route path="/produtos/:id" component={ProductDetailPage} />
        <Route path="/clientes" component={CustomersListPage} />
        <Route path="/clientes/novo" component={NewCustomerPage} />
        <Route path="/clientes/:id" component={CustomerDetailPage} />
        <Route path="/relatorios" component={ReportsPage} />
        <Route path="/alertas" component={AlertsPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
        <Analytics />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
