// prisma/seed.ts
import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seed boshlandi...');

  const saltRounds = 10;

  // ─── Admin ────────────────────────────────────────────────────────────────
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
  console.log(`👤 Admin: ${admin.email}`);

  // ─── Test User ────────────────────────────────────────────────────────────
  const userPassword = await bcrypt.hash('User@123456', saltRounds);
  await prisma.user.upsert({
    where: { email: 'user@cafe.com' },
    update: {},
    create: {
      email: 'user@cafe.com',
      username: 'test_user',
      password: userPassword,
      firstName: 'Test',
      lastName: 'Foydalanuvchi',
      role: Role.USER,
      isActive: true,
      isVerified: true,
    },
  });
  console.log(`👤 Test user: user@cafe.com`);

  // ─── Categories ───────────────────────────────────────────────────────────
  const categoriesData = [
    {
      name: 'Qahva',
      image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80',
    },
    {
      name: 'Choy',
      image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&q=80',
    },
    {
      name: 'Shirinliklar',
      image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80',
    },
    {
      name: 'Non-nonvoylik',
      image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80',
    },
    {
      name: 'Sovuq ichimliklar',
      image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400&q=80',
    },
    {
      name: 'Nonushta',
      image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=400&q=80',
    },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoriesData) {
    const c = await prisma.category.upsert({
      where: { name: cat.name },
      update: { image: cat.image },
      create: cat,
    });
    categories[cat.name] = c.id;
  }
  console.log(`📂 Kategoriyalar: ${Object.keys(categories).join(', ')}`);

  // ─── Products ─────────────────────────────────────────────────────────────
  const productsData: {
    name: string;
    description: string;
    price: Prisma.Decimal;
    image: string;
    isAvailable: boolean;
    categoryName: string;
  }[] = [
    // ── Qahva ──────────────────────────────────────────────────────────────
    {
      name: 'Espresso',
      description:
        'Klassik italyan espressosi. Premium Arabika donalaridan tayyorlangan, to\'q va boy ta\'mli kichik qahva.',
      price: new Prisma.Decimal('18000'),
      image: 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Americano',
      description:
        'Espresso va issiq suv aralashmasi. Qora qahvani yaxshi ko\'ruvchilar uchun mukammal tanlov.',
      price: new Prisma.Decimal('22000'),
      image: 'https://images.unsplash.com/photo-1551030173-122aabc4489c?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Kapuchino',
      description:
        'Espresso, bugʻlatilgan sut va qalin sut ko\'pigi. Italiya qahvasining eng mashhur turi.',
      price: new Prisma.Decimal('28000'),
      image: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Latte',
      description:
        'Espresso va ko\'p miqdordagi bugʻlatilgan sut. Yumshoq va nozik ta\'m ixlosmandlari uchun.',
      price: new Prisma.Decimal('32000'),
      image: 'https://images.unsplash.com/photo-1561047029-3000c68339ca?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Flat White',
      description:
        'Kapuchinoga o\'xshash, ammo ko\'proq espresso va kamroq ko\'pik. Kuchli qahva uchun.',
      price: new Prisma.Decimal('30000'),
      image: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Raf Qahva',
      description:
        'Espresso, qaymoq va vanil shakar aralashmasi. O\'ziga xos kremli ta\'m.',
      price: new Prisma.Decimal('35000'),
      image: 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Mokkachino',
      description:
        'Espresso, shokolad siropi va bugʻlatilgan sut. Qahva va shokoladni sevuvchilar uchun.',
      price: new Prisma.Decimal('33000'),
      image: 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Turk Qahvasi',
      description:
        'An\'anaviy usulda tayyorlangan to\'q va hidi keluvchi qahva. Finjoncha bilan xizmat qilinadi.',
      price: new Prisma.Decimal('20000'),
      image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },

    {
      name: 'Latte Macchiato',
      description:
        'Bugʻlatilgan sut ustiga espresso quyiladi. Uch qavatli chiroyli ko\'rinish — sut, espresso va ko\'pik.',
      price: new Prisma.Decimal('33000'),
      image: 'https://images.unsplash.com/photo-1485808191679-5f86510bd652?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Espresso Macchiato',
      description:
        'Bir oz sut ko\'pigi bilan belgilangan espresso. "Macchiato" italyanca "dog\'langan" degani.',
      price: new Prisma.Decimal('20000'),
      image: 'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Ristretto',
      description:
        'Espressoning kuchli va konsentrlangan versiyasi. Kam suv bilan tayyorlanadi — ta\'m boyroq.',
      price: new Prisma.Decimal('16000'),
      image: 'https://images.unsplash.com/photo-1596952953565-b786e3f5ae72?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Cortado',
      description:
        'Teng miqdorda espresso va issiq sut. Ispan an\'anasida tayyorlangan muvozanatli qahva.',
      price: new Prisma.Decimal('26000'),
      image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Doppio',
      description:
        'Ikki porsiya espresso bir finjonchada. Kuchli qahva ixlosmandlari uchun mo\'ljallangan.',
      price: new Prisma.Decimal('24000'),
      image: 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Con Panna',
      description:
        'Espresso ustiga chiqilgan qaymoq. Vena qahva madaniyatidan ilhomlangan nozik ichimlik.',
      price: new Prisma.Decimal('28000'),
      image: 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Affogato',
      description:
        'Vaniyli muros ustiga issiq espresso quyiladi. Qahva va muzqaymoqning mukammal uyg\'unligi.',
      price: new Prisma.Decimal('38000'),
      image: 'https://images.unsplash.com/photo-1562887889-8b00c5c36c7f?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Dalgona Qahva',
      description:
        'Qoʻlda ko\'pirilgan qahva, qand va suvdan tayyorlangan kremsiz qatlam. Koreya trendidan ilhomlangan.',
      price: new Prisma.Decimal('32000'),
      image: 'https://images.unsplash.com/photo-1590080874088-eec64895b423?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Vanil Latte',
      description:
        'Espresso, bugʻlatilgan sut va tabiiy vanil siropi. Shirin va yumshoq ta\'m.',
      price: new Prisma.Decimal('34000'),
      image: 'https://images.unsplash.com/photo-1561047029-3000c68339ca?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Karamel Latte',
      description:
        'Espresso, sutli ko\'pik va taza karamel siropi. Ustiga karamel drizzle qilinadi.',
      price: new Prisma.Decimal('35000'),
      image: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: "Yong'oqli Latte",
      description:
        "Espresso, bug'latilgan sut va tabiiy yong'oq siropi. O'ziga xos yong'oq aromi bilan.",
      price: new Prisma.Decimal('35000'),
      image: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Kokos Latte',
      description:
        'Espresso va kokos suti aralashmasi. Tropik ta\'m va yumshoq qahva aromi.',
      price: new Prisma.Decimal('36000'),
      image: 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Matcha Latte',
      description:
        'Yapon yashil choy kukunidan tayyorlangan latte. Espressosiz — sog\'lom va havorang.',
      price: new Prisma.Decimal('34000'),
      image: 'https://images.unsplash.com/photo-1515823662972-da6a2e4d3002?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Shokolad Latte',
      description:
        'Espresso, bugʻlatilgan sut va belgilangan shokolad siropi. Mokkachinoning yumshoq varianti.',
      price: new Prisma.Decimal('33000'),
      image: 'https://images.unsplash.com/photo-1534687941688-651ccaafbff8?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Long Black',
      description:
        'Ikki porsiya espresso issiq suv ustiga quyiladi. Americanoga o\'xshash, lekin kuchliroq va ko\'proq krem.',
      price: new Prisma.Decimal('23000'),
      image: 'https://images.unsplash.com/photo-1551030173-122aabc4489c?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },
    {
      name: 'Irlandiya Qahvasi',
      description:
        'Kuchli qora qahva, Irlandiya viski va qand. Ustiga qaymoq qo\'shiladi. Kechki damlanish uchun.',
      price: new Prisma.Decimal('55000'),
      image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400&q=80',
      isAvailable: true,
      categoryName: 'Qahva',
    },

    // ── Choy ───────────────────────────────────────────────────────────────
    {
      name: 'Yashil Choy',
      description:
        'Yaponiyadan keltirilgan yuqori sifatli yashil choy. Antioxidantlarga boy.',
      price: new Prisma.Decimal('15000'),
      image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&q=80',
      isAvailable: true,
      categoryName: 'Choy',
    },
    {
      name: 'Qora Choy',
      description:
        'Assam qora choy. Sut bilan yoki limon bilan xizmat qilinadi.',
      price: new Prisma.Decimal('14000'),
      image: 'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=400&q=80',
      isAvailable: true,
      categoryName: 'Choy',
    },
    {
      name: 'O\'t-giyohlar Choy',
      description:
        'Romashka, zafarom va limon balzami aralashmasi. Tinchlantiruvchi va shifokor.',
      price: new Prisma.Decimal('17000'),
      image: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=400&q=80',
      isAvailable: true,
      categoryName: 'Choy',
    },
    {
      name: 'Masala Choy',
      description:
        'Hindiston ziravorlari bilan tayyorlangan choy — zanjabil, kardamom, doljin.',
      price: new Prisma.Decimal('19000'),
      image: 'https://images.unsplash.com/photo-1606471191009-63994c53433b?w=400&q=80',
      isAvailable: true,
      categoryName: 'Choy',
    },

    // ── Shirinliklar ────────────────────────────────────────────────────────
    {
      name: 'Tiramisu',
      description:
        'Klassik italyan dessert. Mascarpone qaymoq, espresso va kakao bilan.',
      price: new Prisma.Decimal('45000'),
      image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400&q=80',
      isAvailable: true,
      categoryName: 'Shirinliklar',
    },
    {
      name: 'Cheesecake',
      description:
        'Kremli pishloq asosidagi pirog. Yangi mevalar bilan bezatilgan.',
      price: new Prisma.Decimal('42000'),
      image: 'https://images.unsplash.com/photo-1567171466295-4afa63d45416?w=400&q=80',
      isAvailable: true,
      categoryName: 'Shirinliklar',
    },
    {
      name: 'Shokolad Brauni',
      description:
        'Issiq va yopishqoq shokolad pirog. Vanilь muros bilan xizmat qilinadi.',
      price: new Prisma.Decimal('38000'),
      image: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=400&q=80',
      isAvailable: true,
      categoryName: 'Shirinliklar',
    },
    {
      name: 'Macaron',
      description:
        'Frantsuz almand pechenyasi. 6 ta turli xil lazzatdagi macaron to\'plami.',
      price: new Prisma.Decimal('36000'),
      image: 'https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=400&q=80',
      isAvailable: true,
      categoryName: 'Shirinliklar',
    },

    // ── Sovuq ichimliklar ────────────────────────────────────────────────────
    {
      name: 'Muzli Latte',
      description:
        'Sovutilgan espresso sut ustiga quyilgan. Yoz kunlari uchun ideal tanlov.',
      price: new Prisma.Decimal('29000'),
      image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400&q=80',
      isAvailable: true,
      categoryName: 'Sovuq ichimliklar',
    },
    {
      name: 'Cold Brew',
      description:
        '24 soat sovuq suvda damlanadi. Yumshoq, kafeinsiz ta\'m bilan.',
      price: new Prisma.Decimal('32000'),
      image: 'https://images.unsplash.com/photo-1527385352018-3c26dd1a8f0c?w=400&q=80',
      isAvailable: true,
      categoryName: 'Sovuq ichimliklar',
    },
    {
      name: 'Meva Smoothie',
      description:
        'Mango, banan va ananas aralashmasidan tayyorlangan yangi smoothie.',
      price: new Prisma.Decimal('35000'),
      image: 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=400&q=80',
      isAvailable: true,
      categoryName: 'Sovuq ichimliklar',
    },
    {
      name: 'Limonad',
      description:
        'Uy usulida tayyorlangan yangi limon limonadi. Nane bilan bezatilgan.',
      price: new Prisma.Decimal('22000'),
      image: 'https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=400&q=80',
      isAvailable: true,
      categoryName: 'Sovuq ichimliklar',
    },

    // ── Nonushta ────────────────────────────────────────────────────────────
    {
      name: 'Ingliz Nonushtasi',
      description:
        'Tuxum, bekон, toʻmatlar, qoʻziqorin va toʻliq bug\'doy non. To\'liq nonushta.',
      price: new Prisma.Decimal('65000'),
      image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=400&q=80',
      isAvailable: true,
      categoryName: 'Nonushta',
    },
    {
      name: 'Avokado Tost',
      description:
        'Toʻliq don nonida avokado, tuxum posheta va qizil pomidor.',
      price: new Prisma.Decimal('55000'),
      image: 'https://images.unsplash.com/photo-1541519227354-08fa5d50c820?w=400&q=80',
      isAvailable: true,
      categoryName: 'Nonushta',
    },
    {
      name: 'Frantsuz Tost',
      description:
        'Tuxumda ivitilgan non, shakar kukuni va yangi mevalar bilan.',
      price: new Prisma.Decimal('48000'),
      image: 'https://images.unsplash.com/photo-1484723091739-30990f8531a5?w=400&q=80',
      isAvailable: true,
      categoryName: 'Nonushta',
    },

    // ── Non-nonvoylik ───────────────────────────────────────────────────────
    {
      name: 'Kruassan',
      description:
        'Frantsuz sariyog\' kruassani. Kundalik toza pishiriladi.',
      price: new Prisma.Decimal('25000'),
      image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400&q=80',
      isAvailable: true,
      categoryName: 'Non-nonvoylik',
    },
    {
      name: 'Muffin',
      description:
        'Shokolad chipsli yoki yovvoyi mevali muffin. Har kuni yangi pishiriladi.',
      price: new Prisma.Decimal('22000'),
      image: 'https://images.unsplash.com/photo-1607958996333-41aef7caefaa?w=400&q=80',
      isAvailable: true,
      categoryName: 'Non-nonvoylik',
    },
    {
      name: 'Banana Non',
      description:
        'Uy usulida pishirilgan banan non. Qaymoq yog\' bilan xizmat qilinadi.',
      price: new Prisma.Decimal('30000'),
      image: 'https://images.unsplash.com/photo-1481931098730-318b6f776db0?w=400&q=80',
      isAvailable: true,
      categoryName: 'Non-nonvoylik',
    },
  ];

  let created = 0;
  let skipped = 0;
  for (const product of productsData) {
    const { categoryName, ...fields } = product;
    const categoryId = categories[categoryName];
    const existing = await prisma.product.findFirst({
      where: { name: product.name },
      select: { id: true },
    });
    if (!existing) {
      await prisma.product.create({ data: { ...fields, categoryId } });
      created++;
    } else {
      skipped++;
    }
  }
  console.log(`🛍️  Mahsulotlar: ${created} ta yaratildi, ${skipped} ta o'tkazib yuborildi`);

  console.log('');
  console.log('✅ Seed muvaffaqiyatli yakunlandi!');
  console.log('──────────────────────────────────────────');
  console.log(`👤 Admin:       admin@cafe.com  /  Admin@123456`);
  console.log(`👤 Test User:   user@cafe.com   /  User@123456`);
  console.log('──────────────────────────────────────────');
}

main()
  .catch((e) => {
    console.error('❌ Seed xatosi:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
