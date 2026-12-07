"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { createSession, destroySession, getUser, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { isCategoryId } from "@/lib/categories";
import { safeNext } from "@/lib/next-path";
import { createExam, createPractice, finishAttempt, saveAnswer, setSaved, type AnswerResult } from "@/lib/quiz";

export type FormState = { error?: string; email?: string } | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!EMAIL_RE.test(email)) return { error: "Введіть коректну електронну пошту.", email };
  if (password.length < 8) return { error: "Пароль має містити щонайменше 8 символів.", email };

  const db = getDb();
  const [existing] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email));
  if (existing) return { error: "Користувач з такою поштою вже існує. Спробуйте увійти.", email };

  const [user] = await db
    .insert(schema.users)
    .values({ email, passwordHash: await hashPassword(password) })
    .onConflictDoNothing()
    .returning({ id: schema.users.id });
  if (!user) return { error: "Користувач з такою поштою вже існує. Спробуйте увійти.", email };
  await createSession(user.id);
  redirect("/");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const [user] = await getDb().select().from(schema.users).where(eq(schema.users.email, email));
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Неправильна пошта або пароль.", email };
  }
  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

export type PasswordState = { error?: string; ok?: boolean } | undefined;

export async function changePassword(_: PasswordState, form: FormData): Promise<PasswordState> {
  const user = await requireUser();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < 8) return { error: "Новий пароль має містити щонайменше 8 символів." };
  const db = getDb();
  const [row] = await db.select({ hash: schema.users.passwordHash }).from(schema.users).where(eq(schema.users.id, user.id));
  if (!row || !(await verifyPassword(current, row.hash))) return { error: "Поточний пароль неправильний." };
  await db.update(schema.users).set({ passwordHash: await hashPassword(next) }).where(eq(schema.users.id, user.id));
  return { ok: true };
}

export async function setCategory(form: FormData) {
  const user = await requireUser();
  const category = form.get("category");
  if (isCategoryId(category)) {
    await getDb().update(schema.users).set({ category }).where(eq(schema.users.id, user.id));
  }
  redirect(safeNext(form.get("next")));
}

export async function startExam() {
  const user = await requireUser();
  const category = isCategoryId(user.category) ? user.category : "B";
  const id = await createExam(user.id, category);
  redirect(`/test/${id}`);
}

export async function startPractice(form: FormData) {
  const user = await requireUser();
  const category = isCategoryId(user.category) ? user.category : "B";
  const kind = form.get("kind");
  const source =
    kind === "section"
      ? { kind: "section" as const, code: String(form.get("code") ?? "") }
      : kind === "mistakes"
        ? { kind: "mistakes" as const }
        : kind === "new"
          ? { kind: "new" as const }
          : kind === "saved"
            ? { kind: "saved" as const }
            : { kind: "random" as const };
  const id = await createPractice(user.id, category, source);
  if (!id) redirect(`/practice?empty=${source.kind}`);
  redirect(`/test/${id}`);
}

export async function answerQuestion(attemptId: number, questionId: number, option: number): Promise<AnswerResult> {
  const user = await getUser();
  if (!user) return { ok: false, reason: "invalid" };
  return saveAnswer(user.id, attemptId, questionId, option);
}

export async function finishTest(attemptId: number) {
  const user = await requireUser();
  await finishAttempt(user.id, attemptId);
  redirect(`/results/${attemptId}`);
}

export async function toggleSaved(questionId: number, saved: boolean) {
  const user = await getUser();
  if (!user || !Number.isInteger(questionId)) return;
  await setSaved(user.id, questionId, saved);
}
