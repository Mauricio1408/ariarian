"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { Checkbox } from "@/components/ui/primitives";
import { T } from "@/components/ui/motion";
import { AuthField, AuthHeading, AuthLayout, DemoAccounts, FormError, IllustratedModal, PillButton, SmallPrimary, useDesktopFocus } from "@/components/auth/auth-ui";

/** Figma 4571:30959 — Login & Signup. The email decides the role: the admin, or a custodian. */
export default function LoginPage() {
  const router = useRouter();
  const { state, dispatch, hydrated } = useStore();
  const focusRef = useDesktopFocus();
  const [email, setEmail] = useState("r.villanueva@example.com");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [field, setField] = useState<"email" | "password" | null>(null);
  const [entering, setEntering] = useState<string | null>(null); // "form", or the demo account being opened
  const [forgot, setForgot] = useState<"form" | "sent" | null>(null);
  const [resetEmail, setResetEmail] = useState("r.villanueva@example.com");
  const [sending, setSending] = useState(false);

  useEffect(() => { if (hydrated && state.session) router.replace("/"); }, [hydrated, state.session, router]);

  const enter = (employeeId: string, from: string) => {
    setError(null); setField(null); setEntering(from);
    setTimeout(() => { dispatch({ type: "login", employeeId, remember }); router.replace("/"); }, 650);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const who = state.employees.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!who) { setError("We couldn't find an account for that email. Request access to get one."); setField("email"); return; }
    if (!password) { setError("Enter your password to continue."); setField("password"); return; }
    enter(who.id, "form");
  };

  return (
    <AuthLayout>
      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={T.page} className="w-full max-w-[420px]" noValidate>
        <AuthHeading title="Welcome back!">Sign in to manage your department&apos;s assets.</AuthHeading>
        <div className="mt-7 space-y-4">
          <AuthField label="Work email" type="email" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} error={field === "email"} placeholder="you@example.com" />
          <AuthField label="Password" password autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} error={field === "password"} placeholder="Any password works in this demo" ref={focusRef} />
        </div>
        <div className="flex items-center mt-4 text-[14px]">
          <label className="flex items-center gap-2.5 text-ink-2 cursor-pointer select-none">
            <Checkbox checked={remember} onChange={setRemember} label="Remember me" /> Remember me
          </label>
          <button type="button" onClick={() => setForgot("form")} className="ml-auto font-medium hover:text-brand-700 hover:underline underline-offset-2 cursor-pointer rounded focus-ring">Forgot password?</button>
        </div>
        <FormError msg={error} />
        <PillButton type="submit" loading={entering === "form"} disabled={!!entering} className="mt-5">Log in</PillButton>
        <div className="mt-6"><DemoAccounts busy={entering} onPick={(id) => enter(id, id)} /></div>
        <p className="text-center text-[14px] text-ink-2 mt-6">Need an account? <Link href="/request-access" className="font-semibold text-brand-700 hover:underline underline-offset-2 rounded focus-ring">Request access</Link></p>
      </motion.form>

      <IllustratedModal open={forgot === "form"} onClose={() => setForgot(null)} label="Forgot password" image="/img/illustrations/forgot.jpg"
        title="Forgot Password?" body="Kindly enter your email and we’ll send you a link to reset it.">
        <form className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5 text-left" onSubmit={(e) => { e.preventDefault(); setSending(true); setTimeout(() => { setSending(false); setForgot("sent"); }, 650); }}>
          <label className="sm:flex-1">
            <span className="block text-[14px] font-semibold mb-1.5">Email</span>
            <input type="email" required value={resetEmail} onChange={(e) => setResetEmail(e.target.value)}
              className="w-full h-11 rounded-[8px] border border-ink-3 px-4 text-[16px] outline-none focus:border-brand-500 focus:shadow-[0_0_0_3px_var(--color-brand-100)] transition-[border-color,box-shadow]" />
          </label>
          <SmallPrimary type="submit" arrow loading={sending}>Send Link</SmallPrimary>
        </form>
      </IllustratedModal>
      <IllustratedModal open={forgot === "sent"} onClose={() => setForgot(null)} label="Reset link sent" image="/img/illustrations/sent.jpg"
        title="Reset Link Sent" body="Please check your email to continue">
        <SmallPrimary onClick={() => setForgot(null)}>Proceed</SmallPrimary>
      </IllustratedModal>
    </AuthLayout>
  );
}
