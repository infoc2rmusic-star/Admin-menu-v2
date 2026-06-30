import { redirect } from "next/navigation";
import { getAccessContext, getLandingPath } from "@/lib/access";

export default async function Home() {
  const access = await getAccessContext();
  redirect(access ? getLandingPath(access.profile.role) : "/login");
}
