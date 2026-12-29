"use client";

import { AnimatePresence, motion } from "motion/react";
import { forwardRef, useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { CUSTODIAN_ID, ME_ID } from "@/lib/seed";
import { overview, warrantyActive } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { Modal } from "@/components/ui/overlay";
import { T } from "@/components/ui/motion";

function Logo() {
  return (
    <p className="flex items-center gap-2.5 text-[18px] tracking-[-0.01em]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/logomark.png" alt="" width={26} height={26} />
      <span>DOST Ari<span className="text-brand-500">Arian</span></span>
    </p>
  );
}

const FIGURE = "/img/illustrations/welcome.webp";

/** The layout behind Sign in and Request access: the form on the left, the picture panel on the right. */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-white p-4 sm:p-5 grid grid-rows-[auto_auto_1fr] lg:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] gap-x-5">
      <div className="lg:p-3"><Logo /></div>
      <BrandPanel />
      <div className="min-w-0 grid place-items-center py-5 sm:py-8 lg:py-4">{children}</div>
    </main>
  );
}

export function AuthHeading({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="text-center">
      <h1 className="text-[34px] sm:text-[40px] font-bold tracking-[-0.025em] leading-[1.15]">{title}</h1>
      <p className="text-[16px] leading-[1.5] text-ink-2 mt-2">{children}</p>
    </div>
  );
}

// The entrance plays once per visit, so moving between the two pages feels like one screen.
let entered = false;

/** Something that settles in, then drifts. Both stop when reduced motion is on. */
function Floating({ children, className, delay }: { children: React.ReactNode; className: string; delay: number }) {
  return (
    <motion.div className={cn("absolute", className)} initial={entered ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...T.slow, delay }}>
      <motion.div animate={{ y: [0, -7, 0] }} transition={{ duration: 6, ease: "easeInOut", repeat: Infinity, delay: delay * 4 }}>{children}</motion.div>
    </motion.div>
  );
}

function BrandPanel() {
  const { state } = useStore();
  useEffect(() => { entered = true; }, []);
  const total = state.assets.length;
  const covered = state.assets.filter(warrantyActive).length;
  const pct = total ? covered / total : 0;
  const { needsTriage } = overview(state);

  return (
    <aside className="auth-panel relative flex flex-col mt-3 h-[292px] sm:mt-4 sm:h-[540px] rounded-[24px] overflow-hidden lg:mt-0 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-5 lg:h-[calc(100dvh-40px)] lg:min-h-[600px] lg:rounded-[28px]">
      <div className="relative flex-1 min-h-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={FIGURE} alt="" className="absolute inset-x-0 top-[22%] sm:top-[13%] bottom-0 lg:top-0 m-auto h-[72%] sm:h-[76%] w-[82%] lg:h-[82%] object-contain select-none" draggable={false} />
        {/* Decorative previews of what is inside; the figures come from the demo records. */}
        <div aria-hidden>
          <Floating className="left-[4%] bottom-[3%] lg:left-[6%] lg:bottom-[5%]" delay={0.15}>
            <div className="flex items-center gap-3 lg:gap-4 rounded-[16px] lg:rounded-[18px] border-[1.5px] border-ink bg-white pl-3 pr-2 py-1.5 sm:pl-3.5 sm:pr-3 sm:py-2.5 lg:pl-4 lg:pr-3.5 lg:py-3">
              <div>
                <p className="text-[14px] sm:text-[15px] font-semibold leading-tight">Under warranty</p>
                <p className="text-[12px] sm:text-[13px] text-ink-2 mt-0.5 tnum">{covered} of {total} assets</p>
              </div>
              <div className="relative size-[44px] lg:size-[52px]">
                <svg viewBox="0 0 52 52" className="size-full -rotate-90" fill="none" strokeWidth={7}>
                  <circle cx="26" cy="26" r="21" className="stroke-ink" />
                  <circle cx="26" cy="26" r="21" className="stroke-brand-500" pathLength={1} strokeDasharray={`${pct} 1`} />
                </svg>
                <span className="absolute inset-0 grid place-items-center text-[11px] font-semibold tnum">{Math.round(pct * 100)}%</span>
              </div>
            </div>
          </Floating>
          <Floating className="right-[4%] top-[6%] lg:right-[6%] lg:top-[9%]" delay={0.25}>
            <div className="rounded-[16px] lg:rounded-[18px] border-[1.5px] border-ink bg-white px-3 py-1.5 sm:px-3.5 sm:py-2.5 lg:px-4 lg:py-3">
              <p className="text-[12px] sm:text-[13px] text-ink-2">Needs triage</p>
              <p className="text-[14px] sm:text-[15px] font-semibold leading-tight mt-0.5 tnum">{needsTriage} open issues</p>
            </div>
          </Floating>
          <Floating className="left-[6%] top-[7%] lg:left-[9%] lg:top-[12%]" delay={0.35}><Portrait src="/img/illustrations/portrait-2.webp" /></Floating>
          <Floating className="right-[5%] bottom-[4%] lg:right-[6%] lg:bottom-[2%]" delay={0.45}><Portrait src="/img/illustrations/portrait-1.webp" /></Floating>
        </div>
      </div>
      <div className="px-5 pb-4 pt-1 sm:pb-6 sm:pt-2 lg:px-8 lg:pb-9 text-center">
        <p className="text-[22px] sm:text-[26px] xl:text-[30px] font-bold tracking-[-0.02em] leading-tight">Managing assets wisely</p>
        <p className="hidden sm:block text-[16px] leading-[1.5] mt-1 sm:mt-1.5 max-w-[440px] mx-auto text-balance">Track, assign and maintain every asset your department owns.</p>
      </div>
    </aside>
  );
}

function Portrait({ src, small }: { src: string; small?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className={cn("rounded-full object-cover", small ? "size-9" : "size-10 sm:size-12 lg:size-[60px] border-[1.5px] border-ink")} draggable={false} />
  );
}

/** One-click sign-in for people looking around the prototype. */
export function DemoAccounts({ onPick, busy }: { onPick: (employeeId: string) => void; busy: string | null }) {
  const { state } = useStore();
  const accounts = [{ id: ME_ID, role: "Admin" }, { id: CUSTODIAN_ID, role: "Custodian" }]
    .flatMap((a) => { const e = state.employees.find((x) => x.id === a.id); return e ? [{ ...a, name: e.name, avatar: e.avatar }] : []; });
  if (!accounts.length) return null;
  return (
    <div>
      <p className="flex items-center gap-4 text-[14px] text-ink-2 before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or explore the demo as</p>
      <div className="grid sm:grid-cols-2 gap-3 mt-4">
        {accounts.map((a) => (
          <button key={a.id} type="button" onClick={() => onPick(a.id)} disabled={!!busy}
            className="flex items-center gap-3 h-14 pl-2.5 pr-4 rounded-full border border-outline bg-white text-left cursor-pointer transition-[background-color,border-color,scale] duration-[120ms] hover:bg-tint hover:border-ink-3 active:scale-[0.98] disabled:cursor-default disabled:active:scale-100 focus-ring">
            {a.avatar && <Portrait src={a.avatar} small />}
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold leading-tight">{a.role}</span>
              <span className="block text-[13px] text-ink-2 leading-tight truncate mt-0.5">{a.name}</span>
            </span>
            {busy === a.id && <span className="size-4 rounded-full border-2 border-brand-700 border-r-transparent animate-spin" />}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Puts the cursor in the first empty field on computers. On phones that would open the keyboard and scroll past the picture. */
export function useDesktopFocus() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (window.matchMedia?.("(min-width: 1024px)").matches) ref.current?.focus(); }, []);
  return ref;
}

export const AuthField = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: boolean; password?: boolean }>(
  function AuthField({ label, error, password, className, type, ...rest }, ref) {
    const id = useId();
    const [show, setShow] = useState(false);
    return (
      <label htmlFor={id} className="block">
        <span className="block text-[14px] font-semibold mb-1.5">{label}</span>
        <span className={cn("flex items-center h-12 rounded-full border bg-white pl-5 pr-3 transition-[border-color,box-shadow] duration-[120ms]",
          "focus-within:border-brand-500 focus-within:shadow-[0_0_0_3px_var(--color-brand-100)]", error ? "border-bad-text" : "border-ink-3")}>
          <input ref={ref} id={id} type={password ? (show ? "text" : "password") : type} {...rest}
            className={cn("flex-1 min-w-0 bg-transparent outline-none text-[16px] text-ink placeholder:text-ink-2", className)} />
          {password && (
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}
              className="grid place-items-center size-8 rounded-full text-ink hover:bg-tint cursor-pointer">
              {show ? <Eye size={20} strokeWidth={1.75} /> : <EyeOff size={20} strokeWidth={1.75} />}
            </button>
          )}
        </span>
      </label>
    );
  },
);

export function PillButton({ children, loading, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button {...rest} disabled={rest.disabled || loading}
      className={cn("relative w-full h-12 rounded-full bg-brand-action text-white text-[16px] font-semibold cursor-pointer transition-colors duration-[120ms] hover:bg-brand-action-hover active:bg-brand-800 disabled:opacity-70 focus-ring", className)}>
      <span className={cn(loading && "opacity-0")}>{children}</span>
      {loading && <span className="absolute inset-0 grid place-items-center"><span className="size-5 rounded-full border-2 border-white border-r-transparent animate-spin" /></span>}
    </button>
  );
}

export function FormError({ msg }: { msg: string | null }) {
  return (
    <AnimatePresence initial={false}>
      {msg && (
        <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={T.state} className="overflow-hidden">
          <span className="block rounded-lg bg-bad-soft/50 text-bad-text text-[14px] px-4 py-2.5 mt-4">{msg}</span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/**
 * The illustrated 800px modal family — Forgot Password (2187:14768), Reset Link Sent (4014:12234),
 * Request Sent (4480:25344), Delete Asset (4229:14732), Asset Successfully Deleted (4229:14733).
 */
export function IllustratedModal({ open, onClose, image, title, body, children, label, imageHeight = 360 }: {
  open: boolean; onClose: () => void; image: string; title: string; body: React.ReactNode; children: React.ReactNode; label: string; imageHeight?: number;
}) {
  return (
    <Modal open={open} onClose={onClose} label={label} className="w-[800px] max-w-[calc(100vw-48px)] overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" className="block w-full object-cover" style={{ height: `min(${imageHeight}px, 45vw)` }} draggable={false} />
      <div className="px-6 pt-7 pb-8 sm:px-[60px] sm:pt-10 sm:pb-12 text-center">
        <h2 className="text-[28px] sm:text-[40px] font-bold tracking-[-0.02em] leading-tight">{title}</h2>
        <p className="text-[16px] sm:text-[20px] text-ink-2 mt-2">{body}</p>
        <div className="mt-7">{children}</div>
      </div>
    </Modal>
  );
}

export function SmallPrimary({ children, loading, arrow, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; arrow?: boolean }) {
  return (
    <button {...rest} disabled={rest.disabled || loading}
      className={cn("relative inline-flex items-center justify-center gap-2 h-11 px-4 rounded-[6px] bg-brand-action text-white text-[16px] font-semibold cursor-pointer hover:bg-brand-action-hover transition-colors duration-[120ms] disabled:opacity-70 focus-ring", className)}>
      <span className={cn("inline-flex items-center gap-2", loading && "opacity-0")}>{children}{arrow && <ArrowRight size={18} />}</span>
      {loading && <span className="absolute inset-0 grid place-items-center"><span className="size-4 rounded-full border-2 border-white border-r-transparent animate-spin" /></span>}
    </button>
  );
}
