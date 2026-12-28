import { route } from "@/lib/api";

export const GET = route({}, async ({ user }) => ({
  id: user.id,
  fullName: user.fullName,
  roles: user.roles,
  permissions: [...user.permissions],
}));
