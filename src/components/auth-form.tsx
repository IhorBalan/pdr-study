"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import { btnPrimary } from "./ui";

export function AuthForm({
  action,
  submit,
  alt,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submit: string;
  alt: { text: string; href: string; link: string };
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const input =
    "h-14 w-full rounded-2xl border border-slate-300 bg-white px-4 text-lg outline-none focus:border-blue-600";
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-slate-700">Електронна пошта</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state?.email}
          className={input}
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-slate-700">Пароль</span>
        <input
          name="password"
          type="password"
          autoComplete={submit === "Увійти" ? "current-password" : "new-password"}
          required
          minLength={submit === "Увійти" ? undefined : 8}
          className={input}
        />
      </label>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className={`${btnPrimary} mt-2`} disabled={pending}>
        {pending ? "Зачекайте…" : submit}
      </button>
      <p className="text-center text-sm text-slate-600">
        {alt.text}{" "}
        <Link href={alt.href} className="font-semibold text-blue-700">
          {alt.link}
        </Link>
      </p>
    </form>
  );
}
