import { beforeEach, describe, expect, it, vi } from "vitest";

import { userSettingsRepository } from "@/server/services/user-settings-repository";
import { UserSettingsService } from "@/server/services/user-settings-service";

vi.mock("@/server/services/user-settings-repository", () => ({
  userSettingsRepository: {
    findByUserId: vi.fn(),
    upsertCheckItemLimit: vi.fn(),
  },
}));

describe("UserSettingsService", () => {
  const service = new UserSettingsService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns undefined when no limit is configured", async () => {
    vi.mocked(userSettingsRepository.findByUserId).mockResolvedValue(null);

    await expect(service.getCheckItemLimit("user-1")).resolves.toBeUndefined();
  });

  it("returns the stored limit when configured", async () => {
    vi.mocked(userSettingsRepository.findByUserId).mockResolvedValue({
      id: "settings-1",
      userID: "user-1",
      checkItemLimit: 10,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(service.getCheckItemLimit("user-1")).resolves.toBe(10);
  });

  it("persists a null limit to run the full checklist", async () => {
    vi.mocked(userSettingsRepository.upsertCheckItemLimit).mockResolvedValue({
      id: "settings-1",
      userID: "user-1",
      checkItemLimit: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      service.updateCheckItemLimit("user-1", null),
    ).resolves.toEqual({ checkItemLimit: null });

    expect(userSettingsRepository.upsertCheckItemLimit).toHaveBeenCalledWith(
      "user-1",
      null,
    );
  });
});
