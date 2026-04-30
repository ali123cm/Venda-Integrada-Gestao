import { Router, type IRouter } from "express";
import { sql, desc, gte, eq, isNull, or, lt } from "drizzle-orm";
import {
  db,
  productsTable,
  customersTable,
  salesTable,
  saleItemsTable,
} from "@workspace/db";
import {
  GetTopProductsQueryParams,
  GetProfitReportQueryParams,
  GetIdleProductsQueryParams,
  GetTopCustomersQueryParams,
  GetSalesTrendQueryParams,
} from "@workspace/api-zod";
import { toNumber } from "../lib/serializers";

const router: IRouter = Router();

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function startOfMonth(d: Date): Date {
  const x = new Date(d);
  x.setDate(1);
  x.setHours(0, 0, 0, 0);
  return x;
}

function daysAgo(days: number): Date {
  const x = new Date();
  x.setDate(x.getDate() - days);
  x.setHours(0, 0, 0, 0);
  return x;
}

router.get("/reports/dashboard", async (_req, res): Promise<void> => {
  const todayStart = startOfDay(new Date());
  const monthStart = startOfMonth(new Date());

  const [todayRow] = await db
    .select({
      sales: sql<number>`COUNT(${salesTable.id})::int`,
      revenue: sql<string>`COALESCE(SUM(${salesTable.total}), 0)`,
    })
    .from(salesTable)
    .where(gte(salesTable.createdAt, todayStart));

  const [todayProfitRow] = await db
    .select({
      profit: sql<string>`COALESCE(SUM((${saleItemsTable.unitPrice} - ${saleItemsTable.unitCost}) * ${saleItemsTable.quantity}), 0)`,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(salesTable.id, saleItemsTable.saleId))
    .where(gte(salesTable.createdAt, todayStart));

  const [monthRow] = await db
    .select({
      sales: sql<number>`COUNT(${salesTable.id})::int`,
      revenue: sql<string>`COALESCE(SUM(${salesTable.total}), 0)`,
    })
    .from(salesTable)
    .where(gte(salesTable.createdAt, monthStart));

  const [lowStockRow] = await db
    .select({ c: sql<number>`COUNT(*)::int` })
    .from(productsTable)
    .where(
      sql`${productsTable.stock} <= ${productsTable.minStock} AND ${productsTable.hasVariations} = false`,
    );

  const [productsCountRow] = await db
    .select({ c: sql<number>`COUNT(*)::int` })
    .from(productsTable);

  const [customersCountRow] = await db
    .select({ c: sql<number>`COUNT(*)::int` })
    .from(customersTable);

  res.json({
    salesToday: todayRow?.sales ?? 0,
    revenueToday: toNumber(todayRow?.revenue ?? 0),
    profitToday: toNumber(todayProfitRow?.profit ?? 0),
    salesThisMonth: monthRow?.sales ?? 0,
    revenueThisMonth: toNumber(monthRow?.revenue ?? 0),
    lowStockCount: lowStockRow?.c ?? 0,
    totalProducts: productsCountRow?.c ?? 0,
    totalCustomers: customersCountRow?.c ?? 0,
  });
});

router.get("/reports/top-products", async (req, res): Promise<void> => {
  const params = GetTopProductsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const days = params.data.days ?? 30;
  const limit = params.data.limit ?? 10;
  const since = daysAgo(days);

  const rows = await db
    .select({
      productId: saleItemsTable.productId,
      productName: productsTable.name,
      category: productsTable.category,
      quantitySold: sql<number>`SUM(${saleItemsTable.quantity})::int`,
      revenue: sql<string>`SUM(${saleItemsTable.subtotal})`,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(salesTable.id, saleItemsTable.saleId))
    .innerJoin(productsTable, eq(productsTable.id, saleItemsTable.productId))
    .where(gte(salesTable.createdAt, since))
    .groupBy(
      saleItemsTable.productId,
      productsTable.name,
      productsTable.category,
    )
    .orderBy(desc(sql`SUM(${saleItemsTable.quantity})`))
    .limit(limit);

  res.json(
    rows.map((r) => ({
      productId: r.productId,
      productName: r.productName,
      category: r.category,
      quantitySold: r.quantitySold ?? 0,
      revenue: toNumber(r.revenue ?? 0),
    })),
  );
});

router.get("/reports/profit", async (req, res): Promise<void> => {
  const params = GetProfitReportQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const days = params.data.days ?? 30;
  const since = daysAgo(days);

  const [row] = await db
    .select({
      revenue: sql<string>`COALESCE(SUM(${saleItemsTable.subtotal}), 0)`,
      cost: sql<string>`COALESCE(SUM(${saleItemsTable.unitCost} * ${saleItemsTable.quantity}), 0)`,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(salesTable.id, saleItemsTable.saleId))
    .where(gte(salesTable.createdAt, since));

  const revenue = toNumber(row?.revenue ?? 0);
  const cost = toNumber(row?.cost ?? 0);
  const profit = revenue - cost;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

  res.json({ days, revenue, cost, profit, margin });
});

router.get("/reports/idle-products", async (req, res): Promise<void> => {
  const params = GetIdleProductsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const days = params.data.days ?? 30;
  const since = daysAgo(days);

  // Last sale per product
  const lastSales = await db
    .select({
      productId: saleItemsTable.productId,
      lastSaleAt: sql<Date>`MAX(${salesTable.createdAt})`,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(salesTable.id, saleItemsTable.saleId))
    .groupBy(saleItemsTable.productId);
  const lastSaleMap = new Map(lastSales.map((r) => [r.productId, r.lastSaleAt]));

  // All products that have stock and either no sales or last sale before threshold
  const all = await db.select().from(productsTable);

  const now = Date.now();
  const idle = all
    .map((p) => {
      const raw = lastSaleMap.get(p.id) ?? null;
      const lastSaleAt = raw
        ? raw instanceof Date
          ? raw
          : new Date(raw as unknown as string)
        : null;
      const stock = p.stock;
      const isIdle =
        stock > 0 && (!lastSaleAt || lastSaleAt.getTime() < since.getTime());
      if (!isIdle) return null;
      const daysSince = lastSaleAt
        ? Math.floor((now - lastSaleAt.getTime()) / (1000 * 60 * 60 * 24))
        : null;
      return {
        productId: p.id,
        productName: p.name,
        category: p.category,
        stock,
        daysSinceLastSale: daysSince,
        lastSaleAt: lastSaleAt ? lastSaleAt.toISOString() : null,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => {
      const aDays = a.daysSinceLastSale ?? 9999;
      const bDays = b.daysSinceLastSale ?? 9999;
      return bDays - aDays;
    });

  res.json(idle);
});

router.get("/reports/top-customers", async (req, res): Promise<void> => {
  const params = GetTopCustomersQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const limit = params.data.limit ?? 10;

  const rows = await db
    .select({
      customerId: salesTable.customerId,
      name: customersTable.name,
      phone: customersTable.phone,
      totalSpent: sql<string>`SUM(${salesTable.total})`,
      totalPurchases: sql<number>`COUNT(${salesTable.id})::int`,
    })
    .from(salesTable)
    .innerJoin(customersTable, eq(customersTable.id, salesTable.customerId))
    .groupBy(salesTable.customerId, customersTable.name, customersTable.phone)
    .orderBy(desc(sql`SUM(${salesTable.total})`))
    .limit(limit);

  res.json(
    rows
      .filter((r) => r.customerId !== null)
      .map((r) => ({
        customerId: r.customerId as number,
        name: r.name,
        phone: r.phone,
        totalSpent: toNumber(r.totalSpent ?? 0),
        totalPurchases: r.totalPurchases ?? 0,
      })),
  );
});

router.get("/reports/sales-trend", async (req, res): Promise<void> => {
  const params = GetSalesTrendQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const days = params.data.days ?? 14;
  const since = daysAgo(days - 1);

  const rows = await db
    .select({
      date: sql<string>`TO_CHAR(${salesTable.createdAt}, 'YYYY-MM-DD')`,
      sales: sql<number>`COUNT(${salesTable.id})::int`,
      revenue: sql<string>`SUM(${salesTable.total})`,
    })
    .from(salesTable)
    .where(gte(salesTable.createdAt, since))
    .groupBy(sql`TO_CHAR(${salesTable.createdAt}, 'YYYY-MM-DD')`)
    .orderBy(sql`TO_CHAR(${salesTable.createdAt}, 'YYYY-MM-DD')`);

  // Build full date series
  const map = new Map(rows.map((r) => [r.date, r]));
  const series: { date: string; sales: number; revenue: number }[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const row = map.get(key);
    series.push({
      date: key,
      sales: row?.sales ?? 0,
      revenue: toNumber(row?.revenue ?? 0),
    });
  }

  res.json(series);
});

export default router;
export { daysAgo };
