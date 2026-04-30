import { Router, type IRouter } from "express";
import { eq, ilike, or, desc, sql } from "drizzle-orm";
import {
  db,
  customersTable,
  salesTable,
  saleItemsTable,
} from "@workspace/db";
import {
  CreateCustomerBody,
  UpdateCustomerBody,
  GetCustomerParams,
  UpdateCustomerParams,
  DeleteCustomerParams,
  ListCustomersQueryParams,
} from "@workspace/api-zod";
import { serializeCustomer, serializeSale, toNumber } from "../lib/serializers";

const router: IRouter = Router();

async function loadCustomerStats(customerId: number) {
  const [row] = await db
    .select({
      totalSpent: sql<string>`COALESCE(SUM(${salesTable.total}), 0)`,
      totalPurchases: sql<number>`COUNT(${salesTable.id})::int`,
      lastPurchaseAt: sql<Date | null>`MAX(${salesTable.createdAt})`,
    })
    .from(salesTable)
    .where(eq(salesTable.customerId, customerId));
  return {
    totalSpent: toNumber(row?.totalSpent ?? 0),
    totalPurchases: row?.totalPurchases ?? 0,
    lastPurchaseAt: row?.lastPurchaseAt ?? null,
  };
}

router.get("/customers", async (req, res): Promise<void> => {
  const params = ListCustomersQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const where = params.data.search
    ? or(
        ilike(customersTable.name, `%${params.data.search}%`),
        ilike(customersTable.phone, `%${params.data.search}%`),
      )
    : undefined;

  const customers = await db
    .select()
    .from(customersTable)
    .where(where)
    .orderBy(customersTable.name);

  // Aggregate stats per customer in one query
  const stats = await db
    .select({
      customerId: salesTable.customerId,
      totalSpent: sql<string>`COALESCE(SUM(${salesTable.total}), 0)`,
      totalPurchases: sql<number>`COUNT(${salesTable.id})::int`,
      lastPurchaseAt: sql<Date | null>`MAX(${salesTable.createdAt})`,
    })
    .from(salesTable)
    .groupBy(salesTable.customerId);

  const statsMap = new Map<number, (typeof stats)[number]>();
  for (const s of stats) {
    if (s.customerId !== null) statsMap.set(s.customerId, s);
  }

  res.json(
    customers.map((c) => {
      const s = statsMap.get(c.id);
      return serializeCustomer(c, {
        totalSpent: toNumber(s?.totalSpent ?? 0),
        totalPurchases: s?.totalPurchases ?? 0,
        lastPurchaseAt: s?.lastPurchaseAt ?? null,
      });
    }),
  );
});

router.post("/customers", async (req, res): Promise<void> => {
  const parsed = CreateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [customer] = await db
    .insert(customersTable)
    .values({
      name: parsed.data.name,
      phone: parsed.data.phone,
      notes: parsed.data.notes ?? null,
    })
    .returning();
  res.status(201).json(serializeCustomer(customer));
});

router.get("/customers/:id", async (req, res): Promise<void> => {
  const params = GetCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, params.data.id));
  if (!customer) {
    res.status(404).json({ error: "Cliente não encontrado" });
    return;
  }
  const stats = await loadCustomerStats(customer.id);

  const recentSalesRows = await db
    .select({
      sale: salesTable,
      itemCount: sql<number>`COUNT(${saleItemsTable.id})::int`,
    })
    .from(salesTable)
    .leftJoin(saleItemsTable, eq(saleItemsTable.saleId, salesTable.id))
    .where(eq(salesTable.customerId, customer.id))
    .groupBy(salesTable.id)
    .orderBy(desc(salesTable.createdAt))
    .limit(20);

  const recentSales = recentSalesRows.map((r) =>
    serializeSale(r.sale, {
      customerName: customer.name,
      itemCount: r.itemCount ?? 0,
    }),
  );

  res.json({
    ...serializeCustomer(customer, stats),
    recentSales,
  });
});

router.patch("/customers/:id", async (req, res): Promise<void> => {
  const params = UpdateCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updates: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.phone !== undefined) updates.phone = parsed.data.phone;
  if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes;

  const [customer] = await db
    .update(customersTable)
    .set(updates)
    .where(eq(customersTable.id, params.data.id))
    .returning();
  if (!customer) {
    res.status(404).json({ error: "Cliente não encontrado" });
    return;
  }
  const stats = await loadCustomerStats(customer.id);
  res.json(serializeCustomer(customer, stats));
});

router.delete("/customers/:id", async (req, res): Promise<void> => {
  const params = DeleteCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(customersTable)
    .where(eq(customersTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Cliente não encontrado" });
    return;
  }
  res.sendStatus(204);
});

export default router;
