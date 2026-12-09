import "server-only";
import { revalidatePath } from "next/cache";

/** Pages that show cross-account work; revalidated after any write. */
export function revalidateWorkspace(partnerId?: string | null): void {
  for (const path of [
    "/",
    "/partners",
    "/tasks",
    "/renewals",
    "/alerts",
    "/team",
    "/data",
    "/templates",
  ]) {
    revalidatePath(path);
  }
  if (partnerId) revalidatePath(`/partners/${partnerId}`, "layout");
}
