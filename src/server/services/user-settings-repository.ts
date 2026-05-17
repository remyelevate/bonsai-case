import { prisma } from "@/lib/db/prisma";

export class UserSettingsRepository {
  async findByUserId(userId: string) {
    return prisma.userSettings.findUnique({
      where: { userID: userId },
    });
  }

  async upsertCheckItemLimit(userId: string, checkItemLimit: number | null) {
    return prisma.userSettings.upsert({
      where: { userID: userId },
      create: {
        userID: userId,
        checkItemLimit,
      },
      update: {
        checkItemLimit,
      },
    });
  }
}

export const userSettingsRepository = new UserSettingsRepository();
