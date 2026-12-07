import Link from "next/link";
import { Suspense } from "react";
import { getUser } from "@/lib/auth";
import { EXAM_MAX_MISTAKES, EXAM_MINUTES, EXAM_QUESTIONS, getCategory } from "@/lib/categories";
import { Loading, Page, btnPrimary, btnSecondary } from "@/components/ui";
import { startExam, startPractice } from "./actions";

export default function Home() {
  return (
    <Suspense fallback={<Loading />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const user = await getUser();
  if (!user) return <Landing />;
  const category = getCategory(user.category);

  return (
    <Page nav="home">
      <header className="mb-6">
        <p className="text-sm font-medium uppercase tracking-wide text-blue-700">ПДР України</p>
        <h1 className="mt-1 text-2xl font-bold">Готуємося до іспиту</h1>
      </header>

      <Link href="/category?next=/" className="mb-6 flex items-center justify-between rounded-2xl bg-blue-50 px-4 py-3">
        <span>
          <span className="block text-xs text-slate-500">Категорія</span>
          <span className="text-lg font-bold">{category.label}</span>
          <span className="ml-2 text-sm text-slate-600">{category.description}</span>
        </span>
        <span className="text-sm font-semibold text-blue-700">Змінити</span>
      </Link>

      <div className="flex flex-col gap-3">
        <form action={startPractice}>
          <input type="hidden" name="kind" value="random" />
          <button className={btnPrimary}>20 випадкових питань</button>
        </form>
        <Link href="/practice" className={btnSecondary}>
          Тренування за розділами
        </Link>
        <form action={startExam}>
          <button className={btnSecondary}>Іспит як у сервісному центрі</button>
        </form>
        <p className="px-1 text-sm text-slate-500">
          Іспит: {EXAM_QUESTIONS} питань, {EXAM_MINUTES} хвилин, можна помилитися не більше {EXAM_MAX_MISTAKES} разів.
        </p>
      </div>
    </Page>
  );
}

function Landing() {
  return (
    <Page>
      <header className="mb-10 mt-4">
        <p className="text-sm font-medium uppercase tracking-wide text-blue-700">ПДР України</p>
        <h1 className="mt-2 text-3xl font-bold leading-tight">Підготовка до іспиту з правил дорожнього руху</h1>
        <p className="mt-3 text-base text-slate-600">
          Тренуйтеся на офіційних питаннях, складайте пробний іспит і відстежуйте свій прогрес.
        </p>
      </header>
      <div className="mt-auto flex flex-col gap-3">
        <Link href="/register" className={btnPrimary}>
          Зареєструватися
        </Link>
        <Link href="/login" className={btnSecondary}>
          Увійти
        </Link>
      </div>
    </Page>
  );
}
