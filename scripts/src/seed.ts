import {
  db,
  productsTable,
  productVariationsTable,
  customersTable,
  salesTable,
  saleItemsTable,
} from "@workspace/db";

async function clear() {
  await db.delete(saleItemsTable);
  await db.delete(salesTable);
  await db.delete(productVariationsTable);
  await db.delete(productsTable);
  await db.delete(customersTable);
}

async function seed() {
  await clear();

  // Products (typical Mozambican corner shop)
  const products = [
    {
      name: "Arroz Branco 1kg",
      sku: "ARR-001",
      category: "Mercearia",
      costPrice: "85.00",
      salePrice: "120.00",
      stock: 48,
      minStock: 10,
      hasVariations: false,
    },
    {
      name: "Açúcar 1kg",
      sku: "ACU-001",
      category: "Mercearia",
      costPrice: "60.00",
      salePrice: "90.00",
      stock: 32,
      minStock: 8,
      hasVariations: false,
    },
    {
      name: "Óleo Alimentar 1L",
      sku: "OLE-001",
      category: "Mercearia",
      costPrice: "180.00",
      salePrice: "240.00",
      stock: 5,
      minStock: 6,
      hasVariations: false,
    },
    {
      name: "Farinha de Milho 1kg",
      sku: "FAR-001",
      category: "Mercearia",
      costPrice: "55.00",
      salePrice: "80.00",
      stock: 25,
      minStock: 10,
      hasVariations: false,
    },
    {
      name: "Sabão Azul",
      sku: "SAB-001",
      category: "Higiene",
      costPrice: "35.00",
      salePrice: "55.00",
      stock: 18,
      minStock: 5,
      hasVariations: false,
    },
    {
      name: "Pasta de Dentes",
      sku: "PAS-001",
      category: "Higiene",
      costPrice: "95.00",
      salePrice: "150.00",
      stock: 14,
      minStock: 4,
      hasVariations: false,
    },
    {
      name: "Pão",
      sku: "PAO-001",
      category: "Padaria",
      costPrice: "5.00",
      salePrice: "10.00",
      stock: 80,
      minStock: 30,
      hasVariations: false,
    },
    {
      name: "Café Solúvel 100g",
      sku: "CAF-001",
      category: "Mercearia",
      costPrice: "210.00",
      salePrice: "300.00",
      stock: 9,
      minStock: 5,
      hasVariations: false,
    },
    {
      name: "Leite em Pó 400g",
      sku: "LEI-001",
      category: "Mercearia",
      costPrice: "260.00",
      salePrice: "350.00",
      stock: 11,
      minStock: 4,
      hasVariations: false,
    },
    {
      name: "Vela",
      sku: "VEL-001",
      category: "Outros",
      costPrice: "8.00",
      salePrice: "15.00",
      stock: 60,
      minStock: 20,
      hasVariations: false,
    },
    {
      name: "Detergente Roupa 500g",
      sku: "DET-001",
      category: "Higiene",
      costPrice: "120.00",
      salePrice: "180.00",
      stock: 22,
      minStock: 6,
      hasVariations: false,
    },
    {
      name: "Massa Esparguete 500g",
      sku: "MAS-001",
      category: "Mercearia",
      costPrice: "65.00",
      salePrice: "95.00",
      stock: 38,
      minStock: 10,
      hasVariations: false,
    },
    {
      name: "Sal 1kg",
      sku: "SAL-001",
      category: "Mercearia",
      costPrice: "20.00",
      salePrice: "35.00",
      stock: 40,
      minStock: 8,
      hasVariations: false,
    },
    {
      name: "Cerveja Lata 330ml",
      sku: "CER-001",
      category: "Bebidas",
      costPrice: "55.00",
      salePrice: "85.00",
      stock: 96,
      minStock: 24,
      hasVariations: false,
    },
    {
      name: "Água Mineral 500ml",
      sku: "AGU-001",
      category: "Bebidas",
      costPrice: "15.00",
      salePrice: "30.00",
      stock: 4,
      minStock: 12,
      hasVariations: false,
    },
  ];

  const insertedProducts = await db
    .insert(productsTable)
    .values(products)
    .returning();

  // Coca-Cola product with variations (350ml, 500ml, 1L, 2L)
  const [cocaProduct] = await db
    .insert(productsTable)
    .values({
      name: "Coca-Cola",
      sku: "COCA-PARENT",
      category: "Bebidas",
      costPrice: "0",
      salePrice: "0",
      stock: 0,
      minStock: 0,
      hasVariations: true,
    })
    .returning();

  await db.insert(productVariationsTable).values([
    {
      productId: cocaProduct.id,
      name: "350ml",
      sku: "COCA-350",
      costPrice: "30.00",
      salePrice: "50.00",
      stock: 48,
    },
    {
      productId: cocaProduct.id,
      name: "500ml",
      sku: "COCA-500",
      costPrice: "40.00",
      salePrice: "65.00",
      stock: 36,
    },
    {
      productId: cocaProduct.id,
      name: "1L",
      sku: "COCA-1L",
      costPrice: "60.00",
      salePrice: "95.00",
      stock: 24,
    },
    {
      productId: cocaProduct.id,
      name: "2L",
      sku: "COCA-2L",
      costPrice: "100.00",
      salePrice: "150.00",
      stock: 18,
    },
  ]);

  // Customers
  const customers = await db
    .insert(customersTable)
    .values([
      {
        name: "Maria João",
        phone: "+258 84 123 4567",
        notes: "Compra todos os sábados",
      },
      {
        name: "Carlos Macamo",
        phone: "+258 82 555 1212",
        notes: "Cliente regular - pão diário",
      },
      {
        name: "Esperança Sitoe",
        phone: "+258 86 777 8899",
        notes: "Promoções via WhatsApp",
      },
      {
        name: "João Mucavel",
        phone: "+258 84 234 5678",
      },
      {
        name: "Lúcia Mondlane",
        phone: "+258 82 999 0011",
        notes: "Restaurante - compras grandes",
      },
      {
        name: "Pedro Nhaca",
        phone: "+258 87 444 3322",
      },
    ])
    .returning();

  // Build a lookup
  const bySku = new Map(insertedProducts.map((p) => [p.sku, p]));

  // Generate sales over the past 14 days for richer reports
  const paymentMethods = ["mpesa", "cash", "emola", "cash", "mpesa", "mkesh", "card"];
  const recipes: { sku: string; qty: number }[][] = [
    [
      { sku: "PAO-001", qty: 6 },
      { sku: "ACU-001", qty: 1 },
    ],
    [
      { sku: "ARR-001", qty: 2 },
      { sku: "OLE-001", qty: 1 },
      { sku: "SAL-001", qty: 1 },
    ],
    [
      { sku: "CER-001", qty: 4 },
    ],
    [
      { sku: "PAO-001", qty: 3 },
      { sku: "LEI-001", qty: 1 },
    ],
    [
      { sku: "SAB-001", qty: 2 },
      { sku: "DET-001", qty: 1 },
    ],
    [
      { sku: "MAS-001", qty: 2 },
      { sku: "OLE-001", qty: 1 },
    ],
    [
      { sku: "CAF-001", qty: 1 },
      { sku: "ACU-001", qty: 1 },
    ],
    [
      { sku: "VEL-001", qty: 5 },
    ],
    [
      { sku: "FAR-001", qty: 2 },
      { sku: "SAL-001", qty: 1 },
      { sku: "OLE-001", qty: 1 },
    ],
    [
      { sku: "PAO-001", qty: 8 },
    ],
  ];

  const now = Date.now();
  for (let i = 0; i < 60; i++) {
    const recipe = recipes[i % recipes.length];
    const customer = i % 3 === 0 ? customers[i % customers.length] : null;
    const payment = paymentMethods[i % paymentMethods.length];
    const dayOffset = i % 14; // distribute over last 14 days
    const hour = 8 + (i % 10);
    const createdAt = new Date(now - dayOffset * 24 * 60 * 60 * 1000);
    createdAt.setHours(hour, (i * 7) % 60, 0, 0);

    let total = 0;
    const items = recipe
      .map((it) => {
        const product = bySku.get(it.sku);
        if (!product) return null;
        const unitPrice = parseFloat(product.salePrice);
        const unitCost = parseFloat(product.costPrice);
        const subtotal = unitPrice * it.qty;
        total += subtotal;
        return {
          product,
          quantity: it.qty,
          unitPrice,
          unitCost,
          subtotal,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (items.length === 0) continue;

    const [sale] = await db
      .insert(salesTable)
      .values({
        customerId: customer?.id ?? null,
        total: total.toString(),
        discount: "0",
        paymentMethod: payment,
        createdAt,
      })
      .returning();

    await db.insert(saleItemsTable).values(
      items.map((it) => ({
        saleId: sale.id,
        productId: it.product.id,
        variationId: null,
        productName: it.product.name,
        variationName: null,
        quantity: it.quantity,
        unitPrice: it.unitPrice.toString(),
        unitCost: it.unitCost.toString(),
        subtotal: it.subtotal.toString(),
      })),
    );
  }

  // Add a few coca-cola sales (variation sales)
  const [cocaVariations] = await Promise.all([
    db.select().from(productVariationsTable).where((row) => row !== undefined ? undefined : undefined).then((r) => r),
  ]);
  const variations = await db.select().from(productVariationsTable);
  for (let i = 0; i < 12; i++) {
    const v = variations[i % variations.length];
    const dayOffset = i % 7;
    const createdAt = new Date(now - dayOffset * 24 * 60 * 60 * 1000);
    createdAt.setHours(10 + (i % 8), (i * 11) % 60, 0, 0);
    const qty = 1 + (i % 3);
    const unitPrice = parseFloat(v.salePrice);
    const unitCost = parseFloat(v.costPrice);
    const subtotal = unitPrice * qty;
    const customer = i % 4 === 0 ? customers[(i + 1) % customers.length] : null;

    const [sale] = await db
      .insert(salesTable)
      .values({
        customerId: customer?.id ?? null,
        total: subtotal.toString(),
        discount: "0",
        paymentMethod: paymentMethods[i % paymentMethods.length],
        createdAt,
      })
      .returning();

    await db.insert(saleItemsTable).values({
      saleId: sale.id,
      productId: cocaProduct.id,
      variationId: v.id,
      productName: cocaProduct.name,
      variationName: v.name,
      quantity: qty,
      unitPrice: unitPrice.toString(),
      unitCost: unitCost.toString(),
      subtotal: subtotal.toString(),
    });
  }

  console.log("Seed completo.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
