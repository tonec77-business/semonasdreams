import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const testHash = await bcrypt.hash('johndoe123', 10);
  await prisma.user.upsert({
    where: { email: 'john@doe.com' },
    update: {},
    create: { email: 'john@doe.com', name: 'John Doe', password: testHash, role: 'admin' },
  });

  const adminHash = await bcrypt.hash('Admin@2024!', 10);
  await prisma.user.upsert({
    where: { email: 'atone1977@yahoo.com' },
    update: {},
    create: { email: 'atone1977@yahoo.com', name: 'Admin', password: adminHash, role: 'admin' },
  });

  const authorHash = await bcrypt.hash('Author@2024!', 10);
  await prisma.user.upsert({
    where: { email: 'author@semonasdreams.com' },
    update: { role: 'author' },
    create: { email: 'author@semonasdreams.com', name: 'Semona Author', password: authorHash, role: 'author' },
  });

  const familyHash = await bcrypt.hash('Family@2024!', 10);
  await prisma.user.upsert({
    where: { email: 'lovebnjoy805@gmail.com' },
    update: { isVIP: true, vipType: 'forever', vipReason: 'Family - lifetime free access', vipGrantedBy: 'admin' },
    create: { email: 'lovebnjoy805@gmail.com', name: 'Semona Family', password: familyHash, role: 'USER', isVIP: true, vipType: 'forever', vipReason: 'Family - lifetime free access', vipGrantedBy: 'admin' },
  });

  console.log('Seeded users successfully');
}

main().catch(console.error).finally(() => prisma.$disconnect());
