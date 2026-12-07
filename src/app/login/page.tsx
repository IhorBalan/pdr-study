import { AuthForm } from "@/components/auth-form";
import { Page } from "@/components/ui";
import { login } from "../actions";

export default function LoginPage() {
  return (
    <Page title="Вхід" back="/">
      <AuthForm action={login} submit="Увійти" alt={{ text: "Немає акаунта?", href: "/register", link: "Зареєструватися" }} />
    </Page>
  );
}
