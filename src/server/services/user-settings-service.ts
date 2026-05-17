import type { UserSettingsView } from "@/features/settings/types";
import { userSettingsRepository } from "@/server/services/user-settings-repository";

export class UserSettingsService {
  async getCheckItemLimit(userId: string): Promise<number | undefined> {
    const settings = await userSettingsRepository.findByUserId(userId);
    const limit = settings?.checkItemLimit;

    if (limit == null) {
      return undefined;
    }

    return limit;
  }

  async getSettings(userId: string): Promise<UserSettingsView> {
    const settings = await userSettingsRepository.findByUserId(userId);

    return {
      checkItemLimit: settings?.checkItemLimit ?? null,
    };
  }

  async updateCheckItemLimit(
    userId: string,
    checkItemLimit: number | null,
  ): Promise<UserSettingsView> {
    const updated = await userSettingsRepository.upsertCheckItemLimit(
      userId,
      checkItemLimit,
    );

    return {
      checkItemLimit: updated.checkItemLimit,
    };
  }
}

export const userSettingsService = new UserSettingsService();
