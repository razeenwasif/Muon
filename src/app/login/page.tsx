import type { Metadata } from "next";
import { LoginView } from "@/app/_views/login-view";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return <LoginView />;
}
