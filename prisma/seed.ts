// prisma/seed.ts
import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  const saltRounds = 12;

  // ─── Admin User ───────────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('Admin@123456', saltRounds);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@cafe.com' },
    update: {},
    create: {
      email: 'admin@cafe.com',
      username: 'admin',
      password: adminPassword,
      firstName: 'Cafe',
      lastName: 'Admin',
      role: Role.ADMIN,
      isActive: true,
      isVerified: true,
    },
  });

  console.log(`👤 Admin ensured: ${admin.email}`);

  // ─── Categories ───────────────────────────────────────────────────────────
  const categoriesData = [
    { name: 'Coffee',    image: 'https://cdn.example.com/categories/coffee.png' },
    { name: 'Tea',       image: 'https://cdn.example.com/categories/tea.png' },
    { name: 'Dessert',   image: 'https://cdn.example.com/categories/dessert.png' },
    { name: 'Breakfast', image: 'https://cdn.example.com/categories/breakfast.png' },
  ];

  const categories: Record<string, string> = {};

  for (const cat of categoriesData) {
    const c = await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
    categories[cat.name] = c.id;
  }

  console.log(`📂 Categories ensured: ${categoriesData.map((c) => c.name).join(', ')}`);

  // ─── Products ─────────────────────────────────────────────────────────────
  const productsData: {
    name: string;
    description: string;
    price: Prisma.Decimal;
    image: string;
    isAvailable: boolean;
    categoryName: string;
  }[] = [
    // ── Coffee ──────────────────────────────────────────────────────────────
    {
      name: 'Espresso',
      description:
        'Rich and bold single-shot espresso brewed from premium Arabica beans.',
      price: new Prisma.Decimal('3.50'),
      image: 'https://cdn.example.com/products/espresso.png',
      isAvailable: true,
      categoryName: 'Coffee',
    },
    {
      name: 'Cappuccino',
      description:
        'Classic Italian cappuccino with equal parts espresso, steamed milk, and silky foam.',
      price: new Prisma.Decimal('4.50'),
      image: 'https://cdn.example.com/products/cappuccino.png',
      isAvailable: true,
      categoryName: 'Coffee',
    },
    {
      name: 'Latte',
      description:
        'Smooth espresso with generous steamed milk and a light layer of microfoam.',
      price: new Prisma.Decimal('5.00'),
      image: 'https://cdn.example.com/products/latte.png',
      isAvailable: true,
      categoryName: 'Coffee',
    },
    {
      name: 'Americano',
      description:
        'Espresso shots diluted with hot water for a clean, full-bodied black coffee.',
      price: new Prisma.Decimal('3.80'),
      image: 'https://cdn.example.com/products/americano.png',
      isAvailable: true,
      categoryName: 'Coffee',
    },
  ];

  let createdCount = 0;
  let skippedCount = 0;

  for (const product of productsData) {
    const { categoryName, ...productFields } = product;
    const categoryId = categories[categoryName];

    const existing = await prisma.product.findFirst({
      where: { name: product.name },
      select: { id: true },
    });

    if (!existing) {
      await prisma.product.create({
        data: { ...productFields, categoryId },
      });
      createdCount++;
    } else {
      skippedCount++;
    }
  }

  console.log(`🛍️  Products created: ${createdCount}, skipped (already exists): ${skippedCount}`);
  console.log('');
  console.log('✅ Seed completed successfully!');
  console.log('─────────────────────────────────────────');
  console.log(`👤 Admin email:    ${admin.email}`);
  console.log(`🔑 Admin password: Admin@123456`);
  console.log('─────────────────────────────────────────');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
