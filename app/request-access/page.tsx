"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { T } from "@/components/ui/motion";
import { AuthField, AuthHeading, AuthLayout, FormError, IllustratedModal, PillButton, SmallPrimary, useDesktopFocus } from "@/components/auth/auth-ui";

/** Figma 4571:30785 — Request Access, then Request Sent (4480:25344). */
export default function RequestAccessPage() {
  const router = useRouter();
  const { dispatch } = useStore();
  const focusRef = useDesktopFocus();
  const [f, setF] = useState({ name: "", id: "", email: "", office: "DOST Central Office" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => { setF({ ...f, [k]: e.target.value }); setError(null); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !f.email.trim()) { setError("Your name and work email are required."); return; }
    if (!/@example\.com$/i.test(f.email.trim())) { setError("Use your @example.com work email."); return; }
    if (f.id && !/^DOST-\d{4}-\d{4}$/i.test(f.id.trim())) { setError("Employee ID follows DOST-YYYY-NNNN."); return; }
    setLoading(true);
    setTimeout(() => {
      dispatch({ type: "requestAccess", name: f.name.trim(), email: f.email.trim(), office: f.office.trim() || "DOST Central Office", employeeId: f.id.trim().toUpperCase() || "pending" });
      setLoading(false); setSent(true);
    }, 650);
  };

  return (
    <AuthLayout>
      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={T.page} className="w-full max-w-[420px]" noValidate>
        <AuthHeading title="Request access">Your office administrator will activate your account.</AuthHeading>
        <div className="mt-7 space-y-4">
          <AuthField label="Full name" value={f.name} onChange={set("name")} placeholder="Juan Dela Cruz" ref={focusRef} />
          <AuthField label="Employee ID" value={f.id} onChange={set("id")} placeholder="DOST-YYYY-NNNN" />
          <AuthField label="Work email" type="email" value={f.email} onChange={set("email")} placeholder="firstname.lastname@example.com" />
          <AuthField label="Office" value={f.office} onChange={set("office")} placeholder="DOST Central Office" />
        </div>
        <FormError msg={error} />
        <PillButton type="submit" loading={loading} className="mt-6">Send request</PillButton>
        <p className="text-center text-[14px] text-ink-2 mt-6">Already have an account? <Link href="/login" className="font-semibold text-brand-700 hover:underline underline-offset-2 rounded focus-ring">Log in</Link></p>
      </motion.form>

      <IllustratedModal open={sent} onClose={() => router.push("/login")} label="Request sent" image="/img/illustrations/sent.jpg"
        title="Request sent" body="We’ll email you once your account is active">
        <SmallPrimary onClick={() => router.push("/login")}>Back to log in</SmallPrimary>
      </IllustratedModal>
    </AuthLayout>
  );
}
