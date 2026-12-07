import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getCategory } from "@/lib/categories";
import { Loading, Page, card, sectionHeading } from "@/components/ui";
import { PasswordForm } from "@/components/password-form";
import { AutoNextToggle } from "@/components/auto-next-toggle";
import { logout } from "../actions";

export default function SettingsPage() {
  return (
    <Page title="Профіль" nav="profile">
      <Suspense fallback={<Loading />}>
        <SettingsContent />
      </Suspense>
    </Page>
  );
}

async function SettingsContent() {
  const user = await requireUser();
  const category = getCategory(user.category);
  return (
    <>
      <div className={card}>
        <p className="text-xs text-slate-500">Електронна пошта</p>
        <p className="truncate font-semibold">{user.email}</p>
      </div>

      <h2 className={sectionHeading}>Навчання</h2>
      <Link href="/category" className={`${card} flex items-center justify-between active:bg-slate-50`}>
        <span>
          <span className="block text-xs text-slate-500">Категорія посвідчення</span>
          <span className="font-semibold">{category.label}</span>
          <span className="ml-2 text-sm text-slate-600">{category.description}</span>
        </span>
        <span className="text-slate-400">›</span>
      </Link>

      <div className="mt-3">
        <AutoNextToggle />
      </div>

      <h2 className={sectionHeading}>Пароль</h2>
      <PasswordForm />

      <form action={logout} className="mt-10">
        <button className="h-12 w-full rounded-2xl text-base font-semibold text-red-700 active:bg-red-50">Вийти з акаунта</button>
      </form>
    </>
  );
}
