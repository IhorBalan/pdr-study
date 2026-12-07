export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-10">
      <header className="mb-10">
        <p className="text-sm font-medium uppercase tracking-wide text-blue-700">
          ПДР України
        </p>
        <h1 className="mt-2 text-3xl font-bold leading-tight">
          Підготовка до іспиту з правил дорожнього руху
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Тренуйтеся на офіційних питаннях, складайте пробний іспит і
          відстежуйте свій прогрес.
        </p>
      </header>

      <div className="mt-auto flex flex-col gap-3">
        <button
          type="button"
          disabled
          className="h-14 rounded-2xl bg-blue-700 text-lg font-semibold text-white disabled:opacity-60"
        >
          Почати тренування
        </button>
        <button
          type="button"
          disabled
          className="h-14 rounded-2xl border border-slate-300 bg-white text-lg font-semibold text-slate-900 disabled:opacity-60"
        >
          Пробний іспит
        </button>
        <p className="mt-2 text-center text-sm text-slate-500">
          Незабаром буде доступно
        </p>
      </div>
    </main>
  );
}
