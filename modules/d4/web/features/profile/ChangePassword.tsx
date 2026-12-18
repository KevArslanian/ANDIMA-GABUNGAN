"use client";

import { isAuthApiError } from "@supabase/supabase-js";
import { Eye, EyeOff } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useGreeting } from "@/lib/greeting";
import { msg } from "../../../shared/text";
import { createD4BrowserClient } from "../../../supabase/client";
import { useD4 } from "../../data/D4DataProvider";
import { useLanguage } from "../../i18n/LanguageProvider";
import { FormMessages } from "../../ui/forms";
import { newPasswordProblem } from "./password";

type Errors = { current?: string; next?: string; confirm?: string; form?: string };

export function ChangePassword() {
  const router = useRouter();
  const greeting = useGreeting();
  const { mode, notify } = useD4();
  const { t } = useLanguage();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const disabled = busy || saved;

  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => router.replace("/profile"), 3000);
    return () => window.clearTimeout(timer);
  }, [saved, router]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (disabled) return;
    const problem = newPasswordProblem(current, next);
    const found: Errors = {
      current: current ? undefined : t("Password saat ini wajib diisi."),
      next: problem && t(problem),
      confirm: !problem && confirm !== next ? t("Konfirmasi password tidak sama.") : undefined,
    };
    setErrors(found);
    if (found.current || found.next || found.confirm) return;
    setBusy(true);
    const result = mode === "live" ? await changeLivePassword(current, next) : {};
    setBusy(false);
    if (result.current || result.next || result.form) {
      setErrors({ current: result.current && t(result.current), next: result.next && t(result.next), form: result.form && t(result.form) });
      return;
    }
    setCurrent(""); setNext(""); setConfirm("");
    setSaved(true);
    notify("success", mode === "live" ? t("Password berhasil diubah.") : t("Pratinjau: password tidak benar-benar diubah."));
  }

  return <div className="relative isolate min-h-dvh overflow-x-clip bg-[#07111F] text-[#0D1B2A]">
    <div aria-hidden="true" className="fixed inset-0 -z-10">
      <Image unoptimized fill src="https://images.unsplash.com/photo-1578575437130-527eed3abbec?q=80&w=1600&auto=format&fit=crop" alt="" className="object-cover object-right opacity-60" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0D1B2A] via-[#0D1B2A]/85 via-40% to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#07111F] via-transparent to-transparent" />
      <div className="absolute -top-20 -left-20 size-96 rounded-full bg-[#18C7C0]/30 blur-3xl" />
      <div className="absolute -bottom-20 left-1/3 size-96 rounded-full bg-[#3B6FF5]/30 blur-3xl" />
    </div>
    <div className="mx-auto flex min-h-dvh flex-col items-center justify-center gap-5 px-5 py-8 sm:gap-7 sm:px-12 lg:flex-row-reverse lg:justify-between lg:px-16 xl:pr-24 xl:pl-20">
      <div className="flex shrink-0 flex-col items-center text-center lg:items-end lg:text-right">
        <Image unoptimized src="/andima-logo.png" alt="" width={480} height={327} className="mb-2 w-24 sm:w-32 lg:mb-4 lg:w-40 xl:w-48" />
        <p className="font-[family-name:var(--font-poppins)] text-lg leading-tight font-bold tracking-wider text-white drop-shadow-md sm:text-2xl lg:text-3xl xl:text-4xl">PT. ANDIMA<br />TRANSPORTINDO</p>
      </div>
      <section data-testid="card-change-password" className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-white/80 bg-gradient-to-b from-white/85 via-white/70 to-white/60 p-5 shadow-[0_20px_50px_rgba(7,17,31,0.5),inset_0_2px_4px_rgba(255,255,255,0.9)] backdrop-blur-2xl sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/2 h-32 w-3/4 -translate-x-1/2 rounded-full bg-gradient-to-b from-white/80 to-transparent blur-md" />
        <h1 className="relative text-xl font-bold tracking-tight sm:text-2xl">
          {greeting && <span aria-hidden="true">{t(greeting)},</span>}
          <span className={greeting ? "sr-only" : ""}>{t("Change Password")}</span>
        </h1>
        <p className="mt-1.5 mb-7 font-[family-name:var(--font-poppins)] text-sm font-medium text-slate-700">{t("Enter your current password, then enter your new password twice.")}</p>
        <form noValidate onSubmit={submit} className="space-y-6">
          <fieldset disabled={disabled} className="min-w-0 space-y-6">
            <PasswordInput id="current-password" label={t("Current password")} value={current} onChange={setCurrent} error={errors.current} />
            <PasswordInput id="new-password" label={t("New password")} value={next} onChange={setNext} error={errors.next}
              helper={t("Minimal 10 karakter, berisi huruf, angka, dan karakter khusus.")} />
            <PasswordInput id="confirm-password" label={t("Confirm new password")} value={confirm} onChange={setConfirm} error={errors.confirm} />
          </fieldset>
          {errors.form && <p data-testid="form-error" role="alert" className="rounded-xl border border-red-700/30 bg-red-50 p-3 text-sm font-semibold text-red-800">{errors.form}</p>}
          <FormMessages position="page" />
          <div className="grid grid-cols-2 gap-3 pt-2 sm:gap-8">
            <button type="button" disabled={disabled} onClick={() => router.replace("/profile")}
              className="cursor-pointer rounded-xl bg-[#31005B] py-4 text-xs font-extrabold tracking-wider text-white uppercase shadow-[0_8px_25px_rgba(49,0,91,0.3)] hover:bg-[#230042] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm">{t("Back")}</button>
            <button type="submit" data-testid="btn-change-password" disabled={disabled}
              className="cursor-pointer rounded-xl bg-[#3467e8] py-4 text-xs font-extrabold tracking-wider text-white uppercase shadow-[0_8px_25px_rgba(59,111,245,0.4)] hover:bg-[#2B5CE5] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm">{busy ? t("Menyimpan…") : t("Confirm")}</button>
          </div>
        </form>
      </section>
    </div>
  </div>;
}

function PasswordInput({ id, label, value, onChange, error, helper }: {
  id: string; label: string; value: string; onChange: (value: string) => void; error?: string; helper?: string;
}) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  return <div>
    <label htmlFor={id} className="mb-2.5 block text-xs font-bold tracking-wider text-slate-900 uppercase">{label}</label>
    <div className="relative">
      <input id={id} data-testid={`input-${id}`} required type={visible ? "text" : "password"} value={value} onChange={event => onChange(event.target.value)}
        autoComplete={id === "current-password" ? "current-password" : "new-password"} placeholder="••••••••••••"
        aria-invalid={Boolean(error)} aria-describedby={error || helper ? `${id}-message` : undefined}
        className="w-full rounded-xl border border-white/90 bg-white/85 py-4 pr-12 pl-4 text-base font-medium shadow-[inset_0_2px_4px_rgba(0,0,0,0.04)] focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/30 focus:outline-none aria-invalid:border-red-700 sm:text-sm" />
      <button type="button" aria-controls={id} aria-label={`${visible ? t("Hide password") : t("Show password")}: ${label}`}
        onPointerDown={() => setVisible(true)} onPointerUp={() => setVisible(false)} onPointerCancel={() => setVisible(false)}
        onPointerLeave={() => setVisible(false)} onBlur={() => setVisible(false)} onClick={event => { if (event.detail === 0) setVisible(!visible); }}
        className="absolute inset-y-0 right-1 grid w-12 cursor-pointer place-items-center rounded-lg text-slate-600 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-700">
        {visible ? <Eye size={20} /> : <EyeOff size={20} />}
      </button>
    </div>
    {error ? <p role="alert" id={`${id}-message`} className="mt-1.5 text-xs font-semibold text-red-900">{error}</p>
      : helper && <p id={`${id}-message`} className="mt-1.5 text-xs text-slate-800">{helper}</p>}
  </div>;
}

async function changeLivePassword(current: string, next: string): Promise<Omit<Errors, "confirm">> {
  try {
    const auth = createD4BrowserClient().auth;
    const email = (await auth.getUser()).data.user?.email;
    if (!email) return { form: msg("Sesi berakhir. Silakan login ulang.") };
    // The HRMS server verifies the old password without starting a second session.
    const { error } = await auth.updateUser({ password: next, current_password: current });
    if (!error) return {};
    if (error.code === "invalid_credentials") return { current: msg("Password saat ini salah.") };
    if (error.code === "same_password") return { next: msg("Password baru harus berbeda dari password saat ini.") };
    if (error.code === "weak_password") return { next: msg("Password ditolak server karena terlalu lemah. Pakai password lain.") };
    return { form: isAuthApiError(error) ? error.message : msg("Tidak dapat menghubungi server login. Coba lagi.") };
  } catch {
    return { form: msg("Tidak dapat menghubungi server login. Coba lagi.") };
  }
}
