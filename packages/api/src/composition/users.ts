import { createSupabaseAvatarStorage } from "../services/avatars/supabase-avatar-storage";
import { createUsersUseCases } from "../use-cases/users/users";
import { apiKeysUseCases } from "./api-keys";
import { usersRepository } from "./shared";

const avatarStorage = createSupabaseAvatarStorage();

export const usersUseCases = createUsersUseCases({
  usersRepository,
  avatarStorage,
  // Adapts the api-keys module to the port users owns.
  apiKeysRevoker: {
    revokeAllForUser: apiKeysUseCases.revokeUserApiKeysUseCase,
  },
});
