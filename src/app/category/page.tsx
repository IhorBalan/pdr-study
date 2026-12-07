import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/categories";
import { Loading, Page } from "@/components/ui";
import { safeNext } from "@/lib/next-path";
import { setCategory } from "../actions";

export default function CategoryPage({ searchParams }: PageProps<"/category">) {
  return (
    <Page title="Категорія посвідчення" back="/settings" nav="profile">
      <p className="mb-4 text-sm text-slate-600">
        Розділи 1–39 спільні для всіх категорій. До них додаються 4 розділи для обраної категорії.
      </p>
      <Suspense fallback={<Loading />}>
        <CategoryList searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function CategoryList({ searchParams }: { searchParams: PageProps<"/category">["searchParams"] }) {
  const user = await requireUser();
  const { next } = await searchParams;
  return (
    <form action={setCategory} className="flex flex-col gap-2">
      <input type="hidden" name="next" value={safeNext(next)} />
      {CATEGORIES.map((c) => (
        <button
          key={c.id}
          name="category"
          value={c.id}
          className={`rounded-2xl border-2 px-4 py-3 text-left ${
            c.id === user.category ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white"
          }`}
        >
          <span className="block text-lg font-bold">{c.label}</span>
          <span className="text-sm text-slate-600">
            {c.description} · розділи {c.sections[0]}–{c.sections[c.sections.length - 1]}
          </span>
        </button>
      ))}
    </form>
  );
}
