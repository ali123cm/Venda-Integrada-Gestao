import { Router, type IRouter } from "express";
import { sql, eq, gte } from "drizzle-orm";
import {
  db,
  productsTable,
  salesTable,
  saleItemsTable,
} from "@workspace/db";
import { toNumber } from "../lib/serializers";
import { daysAgo } from "./reports";

const router: IRouter = Router();

router.get("/alerts/low-stock", async (_req, res): Promise<void> => {
  const products = await db
    .select()
    .from(productsTable)
    .where(
      sql`${productsTable.stock} <= ${productsTable.minStock} AND ${productsTable.hasVariations} = false`,
    )
    .orderBy(productsTable.stock);

  res.json(
    products.map((p) => ({
      productId: p.id,
      productName: p.name,
      category: p.category,
      stock: p.stock,
      minStock: p.minStock,
    })),
  );
});

router.get("/alerts/restock-suggestions", async (_req, res): Promise<void> => {
  const since = daysAgo(30);

  // Per-product avg daily sales over last 30 days
  const rows = await db
    .select({
      productId: saleItemsTable.productId,
      totalSold: sql<number>`SUM(${saleItemsTable.quantity})::int`,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, eq(salesTable.id, saleItemsTable.saleId))
    .where(gte(salesTable.createdAt, since))
    .groupBy(saleItemsTable.productId);

  const allProducts = await db.select().from(productsTable);
  const salesMap = new Map(rows.map((r) => [r.productId, r.totalSold]));

  const suggestions = allProducts
    .filter((p) => !p.hasVariations)
    .map((p) => {
      const totalSold = salesMap.get(p.id) ?? 0;
      const avgDailySales = totalSold / 30;
      const daysOfStockLeft =
        avgDailySales > 0 ? p.stock / avgDailySales : Infinity;
      // Suggest restock for 30 days of demand if running low
      const suggestedQuantity = Math.max(
        0,
        Math.ceil(avgDailySales * 30) - p.stock,
      );
      return {
        productId: p.id,
        productName: p.name,
        currentStock: p.stock,
        suggestedQuantity,
        avgDailySales: Number(avgDailySales.toFixed(2)),
        daysOfStockLeft:
          daysOfStockLeft === Infinity ? 9999 : Number(daysOfStockLeft.toFixed(1)),
      };
    })
    .filter(
      (s) =>
        s.avgDailySales > 0 &&
        (s.daysOfStockLeft <= 7 || s.suggestedQuantity > 0),
    )
    .sort((a, b) => a.daysOfStockLeft - b.daysOfStockLeft);

  res.json(suggestions);
});

export default router;
