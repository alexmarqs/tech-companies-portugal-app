import { expect, it, vi } from "vitest";
import { getApiKeysUseCases, getUsersUseCases } from "../composition-root";

vi.mock("@tech-companies-portugal/db/server", () => ({}));
vi.mock("@tech-companies-portugal/core/server", () => ({}));

const loaded = vi.hoisted(() => ({ avatar: false, users: false }));
vi.mock("../services/avatars/supabase-avatar-storage", () => {
  loaded.avatar = true;
  return { createSupabaseAvatarStorage: () => ({}) };
});
vi.mock("../services/users/supabase-users-repository", () => {
  loaded.users = true;
  return { createSupabaseUsersRepository: () => ({}) };
});

it("loads user dependencies only when requested and reuses API keys", async () => {
  const keys = await getApiKeysUseCases();
  expect(loaded).toEqual({ avatar: false, users: false });
  await getUsersUseCases();
  expect(loaded).toEqual({ avatar: true, users: true });
  expect(await getApiKeysUseCases()).toBe(keys);
});
