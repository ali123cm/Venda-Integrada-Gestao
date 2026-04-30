import { Router, type IRouter } from "express";
import { eq, and, ilike, or, sql } from "drizzle-orm";
import {
  db,
  productsTable,
  productVariationsTable,
} from "@workspace/db";
import {
  CreateProductBody,
  UpdateProductBody,
  GetProductParams,
  UpdateProductParams,
  DeleteProductParams,
  ListProductsQueryParams,
} from "@workspace/api-zod";
import { serializeProduct } from "../lib/serializers";

const router: IRouter = Router();

async function loadProductWithVariations(id: number) {
  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, id));
  if (!product) return null;
  const variations = await db
    .select()
    .from(productVariationsTable)
    .where(eq(productVariationsTable.productId, id));
  return { product, variations };
}

router.get("/products", async (req, res): Promise<void> => {
  const params = ListProductsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const conditions = [];
  if (params.data.search) {
    const term = `%${params.data.search}%`;
    conditions.push(
      or(
        ilike(productsTable.name, term),
        ilike(productsTable.sku, term),
        ilike(productsTable.category, term),
      ),
    );
  }
  if (params.data.category) {
    conditions.push(eq(productsTable.category, params.data.category));
  }

  const products = await db
    .select()
    .from(productsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(productsTable.name);

  const allVariations = await db.select().from(productVariationsTable);
  const variationsByProduct = new Map<number, typeof allVariations>();
  for (const v of allVariations) {
    if (!variationsByProduct.has(v.productId)) {
      variationsByProduct.set(v.productId, []);
    }
    variationsByProduct.get(v.productId)!.push(v);
  }

  res.json(
    products.map((p) =>
      serializeProduct(p, variationsByProduct.get(p.id) ?? []),
    ),
  );
});

router.post("/products", async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  const hasVariations = !!data.variations && data.variations.length > 0;

  const [product] = await db
    .insert(productsTable)
    .values({
      name: data.name,
      sku: data.sku,
      category: data.category,
      costPrice: data.costPrice.toString(),
      salePrice: data.salePrice.toString(),
      stock: data.stock,
      minStock: data.minStock,
      hasVariations,
      imageUrl: data.imageUrl ?? null,
    })
    .returning();

  let variations: (typeof productVariationsTable.$inferSelect)[] = [];
  if (hasVariations && data.variations) {
    variations = await db
      .insert(productVariationsTable)
      .values(
        data.variations.map((v) => ({
          productId: product.id,
          name: v.name,
          sku: v.sku,
          costPrice: v.costPrice.toString(),
          salePrice: v.salePrice.toString(),
          stock: v.stock,
        })),
      )
      .returning();
  }

  res.status(201).json(serializeProduct(product, variations));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const result = await loadProductWithVariations(params.data.id);
  if (!result) {
    res.status(404).json({ error: "Produto não encontrado" });
    return;
  }
  res.json(serializeProduct(result.product, result.variations));
});

router.patch("/products/:id", async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  const updateValues: Record<string, unknown> = {};
  if (data.name !== undefined) updateValues.name = data.name;
  if (data.sku !== undefined) updateValues.sku = data.sku;
  if (data.category !== undefined) updateValues.category = data.category;
  if (data.costPrice !== undefined)
    updateValues.costPrice = data.costPrice.toString();
  if (data.salePrice !== undefined)
    updateValues.salePrice = data.salePrice.toString();
  if (data.stock !== undefined) updateValues.stock = data.stock;
  if (data.minStock !== undefined) updateValues.minStock = data.minStock;
  if (data.imageUrl !== undefined) updateValues.imageUrl = data.imageUrl;

  const [product] = await db
    .update(productsTable)
    .set(updateValues)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Produto não encontrado" });
    return;
  }

  const variations = await db
    .select()
    .from(productVariationsTable)
    .where(eq(productVariationsTable.productId, product.id));

  res.json(serializeProduct(product, variations));
});

router.delete("/products/:id", async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(productsTable)
    .where(eq(productsTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Produto não encontrado" });
    return;
  }
  res.sendStatus(204);
});

// Helper used by sales route to do stock reductions safely
export async function decrementStock(
  productId: number,
  variationId: number | null,
  quantity: number,
) {
  if (variationId) {
    await db
      .update(productVariationsTable)
      .set({
        stock: sql`${productVariationsTable.stock} - ${quantity}`,
      })
      .where(eq(productVariationsTable.id, variationId));
  } else {
    await db
      .update(productsTable)
      .set({
        stock: sql`${productsTable.stock} - ${quantity}`,
      })
      .where(eq(productsTable.id, productId));
  }
}

export default router;
