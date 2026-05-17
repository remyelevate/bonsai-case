"use server";

import { z } from "zod";

import { requireAuth } from "@/features/auth/require-auth";
import type { UserSettingsView } from "@/features/settings/types";
import {
  actionFailure,
  actionSuccess,
  type ActionResult,
} from "@/lib/http/action-result";
import { userSettingsService } from "@/server/services/user-settings-service";

const updateCheckItemLimitSchema = z.object({
  checkItemLimit: z
    .union([
      z.literal(""),
      z.coerce.number().int().positive().max(10_000),
    ])
    .transform((value) => (value === "" ? null : value)),
});

export async function getUserSettingsAction(): Promise<
  ActionResult<UserSettingsView>
> {
  try {
    const session = await requireAuth();
    const settings = await userSettingsService.getSettings(session.user.id);
    return actionSuccess(settings);
  } catch (error) {
    return actionFailure(error);
  }
}

export async function updateCheckItemLimitAction(
  input: z.input<typeof updateCheckItemLimitSchema>,
): Promise<ActionResult<UserSettingsView>> {
  try {
    const session = await requireAuth();
    const parsed = updateCheckItemLimitSchema.parse(input);
    const settings = await userSettingsService.updateCheckItemLimit(
      session.user.id,
      parsed.checkItemLimit,
    );
    return actionSuccess(settings);
  } catch (error) {
    return actionFailure(error);
  }
}
