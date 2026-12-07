"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/actions";
import { btnSecondary, input } from "./ui";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form action={action} key={state?.ok ? "done" : "form"} className="flex flex-col gap-3">
      <input name="current" type="password" autoComplete="current-password" required placeholder="Поточний пароль" className={input} />
      <input name="next" type="password" autoComplete="new-password" required minLength={8} placeholder="Новий пароль" className={input} />
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="text-sm text-green-700">Пароль змінено.</p>}
      <button className={btnSecondary} disabled={pending}>
        {pending ? "Зачекайте…" : "Змінити пароль"}
      </button>
    </form>
  );
}
