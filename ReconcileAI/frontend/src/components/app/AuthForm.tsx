"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, saveSessionToken } from "@/lib/api";
import { Logo } from "@/components/Logo";
import { Button, Field, inputCls } from "@/components/ui";

const MIN_PASSWORD = 10; // mirrors security/auth.py

export function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const signingUp = mode === "signup";
  const router = useRouter();
  const qc = useQueryClient();
  const session = useQuery({ queryKey: ["session"], queryFn: api.session });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [mismatch, setMismatch] = useState(false);

  const submit = useMutation({
    mutationFn: (c: { email: string; password: string }) =>
      (signingUp ? api.signUp : api.signIn)(c.email, c.password),
    onSuccess: ({ token }) => {
      saveSessionToken(token);
      qc.clear();
      router.push("/app/review");
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const differs = signingUp && password !== confirm;
    setMismatch(differs);
    if (!differs) submit.mutate({ email, password });
  };

  const demo = session.data?.demo;
  const closed = signingUp && session.data?.signup_enabled === false;
  const error = mismatch ? "The two passwords do not match."
    : ((submit.error ?? session.error) as Error | null)?.message;
  const busy = submit.isPending;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-12">
      <Logo href="/" />
      <div className="card w-full max-w-[400px] p-7">
        <h1 className="text-[1.5rem]">{signingUp ? "Create your account" : "Sign in"}</h1>
        {closed ? (
          <p className="mt-3 text-[14px] text-fg-2">Sign-up is switched off. Ask an administrator for an account.</p>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <Field label="Email">
              {/* Sign-in also accepts the plain usernames made by scripts/create_user.py. */}
              <input className={inputCls} type={signingUp ? "email" : "text"} required value={email}
                autoComplete="username" onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
            </Field>
            <Field label="Password" hint={signingUp ? `At least ${MIN_PASSWORD} characters.` : undefined}>
              <input className={inputCls} type="password" required value={password} maxLength={128}
                minLength={signingUp ? MIN_PASSWORD : undefined}
                autoComplete={signingUp ? "new-password" : "current-password"}
                onChange={(e) => setPassword(e.target.value)} />
            </Field>
            {signingUp && (
              <Field label="Confirm password">
                <input className={inputCls} type="password" required value={confirm} maxLength={128}
                  autoComplete="new-password" onChange={(e) => setConfirm(e.target.value)} />
              </Field>
            )}
            {error && <p role="alert" className="text-[13.5px] text-brick">{error}</p>}
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy} disabled={busy}>
              {signingUp ? "Create account" : "Sign in"}
            </Button>
          </form>
        )}
        <p className="mt-5 text-[14px] text-fg-3">
          {signingUp ? "Already have an account? " : "No account yet? "}
          <Link href={signingUp ? "/signin" : "/signup"} className="font-semibold text-ice underline">
            {signingUp ? "Sign in" : "Sign up"}
          </Link>
        </p>
      </div>

      {demo && !signingUp && (
        <section className="card w-full max-w-[400px] p-6" aria-label="Demo account">
          <h2 className="text-[1.05rem]">Demo account</h2>
          <p className="mt-1 text-[13px] text-fg-3">Synthetic data only. No real client records.</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
            <dt className="text-fg-3">Email</dt><dd className="break-all font-mono text-fg-2">{demo.username}</dd>
            <dt className="text-fg-3">Password</dt><dd className="break-all font-mono text-fg-2">{demo.password}</dd>
          </dl>
          <Button className="mt-4 w-full" disabled={busy}
            onClick={() => { setMismatch(false); submit.mutate({ email: demo.username, password: demo.password }); }}>
            Sign in with the demo account
          </Button>
        </section>
      )}
    </main>
  );
}
