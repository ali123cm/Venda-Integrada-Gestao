import type {
  Product,
  ProductVariation,
  Customer,
  Sale,
  SaleItem,
} from "@workspace/db";

export type ProductRow = Product;
export type VariationRow = ProductVariation;
export type CustomerRow = Customer;
export type SaleRow = Sale;
export type SaleItemRow = SaleItem;

export function toNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return typeof value === "number" ? value : parseFloat(value);
}

export function serializeVariation(v: VariationRow) {
  return {
    id: v.id,
    productId: v.productId,
    name: v.name,
    sku: v.sku,
    costPrice: toNumber(v.costPrice),
    salePrice: toNumber(v.salePrice),
    stock: v.stock,
  };
}

export function serializeProduct(
  p: ProductRow,
  variations: VariationRow[] = [],
) {
  const totalStock = p.hasVariations
    ? variations.reduce((acc, v) => acc + v.stock, 0)
    : p.stock;
  return {
    id: p.id,
    name: p.name,
    sku: p.sku,
    category: p.category,
    costPrice: toNumber(p.costPrice),
    salePrice: toNumber(p.salePrice),
    stock: p.stock,
    minStock: p.minStock,
    hasVariations: p.hasVariations,
    totalStock,
    imageUrl: p.imageUrl ?? null,
    createdAt: p.createdAt.toISOString(),
    variations: variations.map(serializeVariation),
  };
}

export function serializeCustomer(
  c: CustomerRow,
  stats?: {
    totalSpent: number;
    totalPurchases: number;
    lastPurchaseAt: Date | null;
  },
) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    notes: c.notes ?? null,
    totalSpent: stats?.totalSpent ?? 0,
    totalPurchases: stats?.totalPurchases ?? 0,
    lastPurchaseAt: stats?.lastPurchaseAt
      ? (stats.lastPurchaseAt instanceof Date
          ? stats.lastPurchaseAt.toISOString()
          : new Date(stats.lastPurchaseAt as unknown as string).toISOString())
      : null,
    createdAt: c.createdAt.toISOString(),
  };
}

export function serializeSale(
  s: SaleRow,
  meta: {
    customerName: string | null;
    itemCount: number;
  },
) {
  return {
    id: s.id,
    customerId: s.customerId ?? null,
    customerName: meta.customerName,
    total: toNumber(s.total),
    discount: toNumber(s.discount),
    paymentMethod: s.paymentMethod,
    itemCount: meta.itemCount,
    createdAt: s.createdAt.toISOString(),
  };
}

export function serializeSaleItem(item: SaleItemRow) {
  return {
    id: item.id,
    productId: item.productId,
    variationId: item.variationId ?? null,
    productName: item.productName,
    variationName: item.variationName ?? null,
    quantity: item.quantity,
    unitPrice: toNumber(item.unitPrice),
    subtotal: toNumber(item.subtotal),
  };
}
