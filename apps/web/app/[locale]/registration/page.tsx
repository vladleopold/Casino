import { redirect } from "next/navigation";

export default function PrelaunchRouteGuard() {
  redirect("/registration");
}
