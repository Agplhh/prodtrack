import { PrismaClient } from '@prisma/client';

// Simpan satu instance PrismaClient di globalThis agar tidak membuat
// koneksi baru setiap kali file di-reload saat development.
const globalForPrisma = globalThis;

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
