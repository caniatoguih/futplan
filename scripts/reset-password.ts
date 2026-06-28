import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function resetPassword(email: string, newPassword: string) {
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  try {
    await prisma.user.update({
      where: { email },
      data: { password: hashedPassword },
    });
    console.log(`Senha de ${email} resetada com sucesso para: ${newPassword}`);
  } catch (error) {
    console.error(`Erro ao resetar senha: ${error}`);
  } finally {
    await prisma.$disconnect();
  }
}

const email = process.argv[2];
const pass = process.argv[3];

if (!email || !pass) {
  console.log('Uso: npx tsx scripts/reset-password.ts email senha');
} else {
  resetPassword(email, pass);
}
