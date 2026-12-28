import { route } from "@/lib/api";
import { listAssignments } from "@/lib/jury-list";

export const GET = route({ permission: "evaluation.submit" }, async ({ user }) => ({
  items: await listAssignments(user.id),
}));
