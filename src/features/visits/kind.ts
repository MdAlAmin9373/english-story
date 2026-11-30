import type { Role, VisitorKind } from "@prisma/client";

// Maps a session role (null for guests) to the bucket the admin counter shows.
// Pure (type-only import), so it can be unit tested.
export function visitorKind(role: Role | null): VisitorKind {
  if (role === "ADMIN") return "ADMIN";
  if (role === "USER") return "USER";
  return "GUEST";
}
