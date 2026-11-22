import { headers } from "next/headers";
import { auth } from "@/lib/auth";

type Session = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

/** True only for staff accounts. Customers are role CUSTOMER. */
export function isAdminSession(session: Session | null | undefined) {
  return session?.user?.role === "ADMIN";
}

/** Throws unless the caller is a signed-in ADMIN. Use in every admin server action. */
export async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !isAdminSession(session)) throw new Error("Unauthorized");
  return session;
}

/** Throws unless the caller has any valid session (customer or admin). */
export async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Please sign in to continue");
  return session;
}
