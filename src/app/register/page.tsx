import { AuthForm } from "@/components/auth-form";
import { Page } from "@/components/ui";
import { register } from "../actions";

export default function RegisterPage() {
  return (
    <Page title="Реєстрація" back="/">
      <AuthForm
        action={register}
        submit="Зареєструватися"
        alt={{ text: "Вже маєте акаунт?", href: "/login", link: "Увійти" }}
      />
    </Page>
  );
}
