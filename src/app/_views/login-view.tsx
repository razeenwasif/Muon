"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MuonMark } from "@/app/_components/icons";
import { buttonClass } from "@/app/_components/ui";
import { useAuth } from "@/app/_hooks/use-auth";

export function LoginView() {
  const router = useRouter();
  const auth = useAuth();

  return (
    <div className="app-drag flex h-dvh items-center justify-center bg-canvas p-4 text-ink">
      <div className="flex w-full max-w-[340px] flex-col items-center">
        <MuonMark size={52} tile />
        <h1 className="mb-1.5 mt-6 text-xl font-semibold tracking-[-0.015em]">Sign in to Muon</h1>
        <p className="mb-7 text-sm text-faint">Your workspace lives on this machine.</p>

        <form
          className="flex w-full flex-col gap-2.5"
          onSubmit={async (event) => {
            event.preventDefault();
            const user = await auth.login();
            if (user) router.push("/");
          }}
        >
          <label htmlFor="email" className="text-xs font-medium text-muted">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            value={auth.loginDraft.email}
            onChange={(event) => auth.setLoginDraft({ ...auth.loginDraft, email: event.target.value })}
            className="h-10 rounded-lg border border-line-strong bg-raised px-3 text-sm text-ink focus:border-accent focus:shadow-[0_0_0_3px_rgba(94,106,210,0.25)] focus:outline-none"
          />
          <label htmlFor="password" className="mt-1 text-xs font-medium text-muted">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={auth.loginDraft.password}
            onChange={(event) => auth.setLoginDraft({ ...auth.loginDraft, password: event.target.value })}
            className="h-10 rounded-lg border border-line-strong bg-raised px-3 text-sm text-ink focus:border-accent focus:shadow-[0_0_0_3px_rgba(94,106,210,0.25)] focus:outline-none"
          />
          {auth.loginError && <p className="text-xs text-danger-ink">{auth.loginError}</p>}
          <button type="submit" disabled={auth.authSubmitting} className={`${buttonClass("accent", "md")} mt-2.5 h-10 text-sm`}>
            {auth.authSubmitting ? "Signing in…" : "Continue"}
          </button>
        </form>

        <p className="mt-7 text-center text-xs leading-relaxed text-faint">
          Demo accounts: alice, bob or charlie @muon.local
          <br />
          <Link href="/" className="text-muted hover:text-ink">Browse without signing in</Link>
        </p>
      </div>
    </div>
  );
}
