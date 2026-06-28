import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function makeAdmin(email: string) {
  try {
    const user = await prisma.user.update({
      where: { email },
      data: { role: 'ADMIN' },
    });
    console.log(`Usuário ${email} agora é ADMIN.`);
  } catch (error) {
    console.error(`Erro ao promover usuário: ${error}`);
  } finally {
    await prisma.$disconnect();
  }
}

const email = process.argv[2];
if (!email) {
  console.log('Uso: npx tsx scripts/make-admin.ts email@exemplo.com');
} else {
  makeAdmin(email);
}
