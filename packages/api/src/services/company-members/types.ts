import type {
  CompanyMemberRole,
  CompanyMemberWithUser,
  CompanyMembership,
} from "@tech-companies-portugal/db/queries";

export type { CompanyMemberRole, CompanyMemberWithUser, CompanyMembership };

export type CompanyMembersRepository = {
  /** Null when the user is not a member. */
  getRole: (
    companyId: string,
    userId: string,
  ) => Promise<CompanyMemberRole | null>;
  hasOwner: (companyId: string) => Promise<boolean>;
  /**
   * Adds the user as the owner, or promotes them from editor. `conflict` when
   * someone else already owns the company (the database allows one owner).
   */
  setOwner: (member: {
    companyId: string;
    userId: string;
  }) => Promise<"set" | "conflict">;
  /** Owner first. */
  list: (companyId: string) => Promise<CompanyMemberWithUser[]>;
  listMembershipsForUser: (userId: string) => Promise<CompanyMembership[]>;
  /** False when there was no such member. */
  remove: (companyId: string, userId: string) => Promise<boolean>;
  removeAll: (companyId: string) => Promise<void>;
  /** False when `fromUserId` is not the owner or `toUserId` not an editor. */
  transferOwnership: (input: {
    companyId: string;
    fromUserId: string;
    toUserId: string;
  }) => Promise<boolean>;
};
