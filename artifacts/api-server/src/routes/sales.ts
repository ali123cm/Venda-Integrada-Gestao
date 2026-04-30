import { Router, type IRouter } from "express";
import { eq, and, desc, sql } from "drizzle-orm";
import {
  db,
  productsTable,
  productVariationsTable,
  customersTable,
  salesTable,
  saleItemsTable,
} from "@workspace/db";
import {
  CreateSaleBody,
  GetSaleParams,
  ListSalesQueryParams,
} from "@workspace/api-zod";
import {
  serializeSale,
  serializeSaleItem,
  toNumber,
} from "../lib/serializers";

const router: IRouter = Router();

router.get("/sales", async (req, res): Promise<void> => {
  const params = ListSalesQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const limit = params.data.limit ?? 50;
  const conditions = [];
  if (params.data.customerId) {
    conditions.push(eq(salesTable.customerId, params.data.customerId));
  }

  const rows = await db
    .select({
      sale: salesTable,
      customerName: customersTable.name,
      itemCount: sql<number>`COUNT(${saleItemsTable.id})::int`,
    })
    .from(salesTable)
    .leftJoin(customersTable, eq(customersTable.id, salesTable.customerId))
    .leftJoin(saleItemsTable, eq(saleItemsTable.saleId, salesTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .groupBy(salesTable.id, customersTable.name)
    .orderBy(desc(salesTable.createdAt))
    .limit(limit);

  res.json(
    rows.map((r) =>
      serializeSale(r.sale, {
        customerName: r.customerName ?? null,
        itemCount: r.itemCount ?? 0,
      }),
    ),
  );
});

router.post("/sales", async (req, res): Promise<void> => {
  const parsed = CreateSaleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { items, customerId, paymentMethod, discount } = parsed.data;

  if (items.length === 0) {
    res.status(400).json({ error: "A venda precisa de pelo menos um item" });
    return;
  }

  // Load product/variation info needed for pricing & stock check
  const productIds = Array.from(new Set(items.map((i) => i.productId)));
  const variationIds = items
    .map((i) => i.variationId)
    .filter((v): v is number => v != null);

  const products = productIds.length
    ? await db
        .select()
        .from(productsTable)
        .where(
          sql`${productsTable.id} = ANY(${sql.raw(`ARRAY[${productIds.join(",")}]::int[]`)})`,
        )
    : [];
  const variations = variationIds.length
    ? await db
        .select()
        .from(productVariationsTable)
        .where(
          sql`${productVariationsTable.id} = ANY(${sql.raw(`ARRAY[${variationIds.join(",")}]::int[]`)})`,
        )
    : [];

  const productMap = new Map(products.map((p) => [p.id, p]));
  const variationMap = new Map(variations.map((v) => [v.id, v]));

  // Validate stock
  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product) {
      res.status(400).json({ error: `Produto ${item.productId} não existe` });
      return;
    }
    if (item.variationId) {
      const variation = variationMap.get(item.variationId);
      if (!variation || variation.productId !== product.id) {
        res
          .status(400)
          .json({ error: `Variação ${item.variationId} inválida` });
        return;
      }
      if (variation.stock < item.quantity) {
        res
          .status(400)
          .json({ error: `Stock insuficiente para ${product.name} - ${variation.name}` });
        return;
      }
    } else if (product.hasVariations) {
      res
        .status(400)
        .json({ error: `${product.name} requer escolha de variação` });
      return;
    } else if (product.stock < item.quantity) {
      res.status(400).json({ error: `Stock insuficiente para ${product.name}` });
      return;
    }
  }

  // Compute totals
  let total = 0;
  const lineItems = items.map((item) => {
    const product = productMap.get(item.productId)!;
    const variation = item.variationId
      ? variationMap.get(item.variationId)!
      : null;
    const unitPrice = variation
      ? toNumber(variation.salePrice)
      : toNumber(product.salePrice);
    const unitCost = variation
      ? toNumber(variation.costPrice)
      : toNumber(product.costPrice);
    const subtotal = unitPrice * item.quantity;
    total += subtotal;
    return {
      product,
      variation,
      quantity: item.quantity,
      unitPrice,
      unitCost,
      subtotal,
    };
  });

  const discountValue = discount ?? 0;
  const finalTotal = Math.max(0, total - discountValue);

  // Insert sale and items, decrement stock
  const [sale] = await db
    .insert(salesTable)
    .values({
      customerId: customerId ?? null,
      total: finalTotal.toString(),
      discount: discountValue.toString(),
      paymentMethod,
    })
    .returning();

  await db.insert(saleItemsTable).values(
    lineItems.map((li) => ({
      saleId: sale.id,
      productId: li.product.id,
      variationId: li.variation ? li.variation.id : null,
      productName: li.product.name,
      variationName: li.variation ? li.variation.name : null,
      quantity: li.quantity,
      unitPrice: li.unitPrice.toString(),
      unitCost: li.unitCost.toString(),
      subtotal: li.subtotal.toString(),
    })),
  );

  // Decrement stock
  for (const li of lineItems) {
    if (li.variation) {
      await db
        .update(productVariationsTable)
        .set({
          stock: sql`${productVariationsTable.stock} - ${li.quantity}`,
        })
        .where(eq(productVariationsTable.id, li.variation.id));
    } else {
      await db
        .update(productsTable)
        .set({
          stock: sql`${productsTable.stock} - ${li.quantity}`,
        })
        .where(eq(productsTable.id, li.product.id));
    }
  }

  let customerName: string | null = null;
  if (sale.customerId) {
    const [customer] = await db
      .select()
      .from(customersTable)
      .where(eq(customersTable.id, sale.customerId));
    customerName = customer?.name ?? null;
  }

  res.status(201).json(
    serializeSale(sale, {
      customerName,
      itemCount: lineItems.length,
    }),
  );
});

router.get("/sales/:id", async (req, res): Promise<void> => {
  const params = GetSaleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [sale] = await db
    .select()
    .from(salesTable)
    .where(eq(salesTable.id, params.data.id));
  if (!sale) {
    res.status(404).json({ error: "Venda não encontrada" });
    return;
  }
  const items = await db
    .select()
    .from(saleItemsTable)
    .where(eq(saleItemsTable.saleId, sale.id));

  let customerName: string | null = null;
  if (sale.customerId) {
    const [customer] = await db
      .select()
      .from(customersTable)
      .where(eq(customersTable.id, sale.customerId));
    customerName = customer?.name ?? null;
  }

  res.json({
    ...serializeSale(sale, {
      customerName,
      itemCount: items.length,
    }),
    items: items.map(serializeSaleItem),
  });
});

export default router;
