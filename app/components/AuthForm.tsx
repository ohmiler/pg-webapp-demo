"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { FormState } from "@/app/auth-actions";

type Props = {
  mode: "login" | "register";
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
};

export default function AuthForm({ mode, action }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const isRegister = mode === "register";

  return (
    <main className="auth">
      <h1>{isRegister ? "สมัครสมาชิก" : "เข้าสู่ระบบ"}</h1>

      <form action={formAction} className="stack">
        {isRegister && (
          <label>
            ชื่อ
            <input name="name" defaultValue={state?.name} required autoComplete="name" />
          </label>
        )}
        <label>
          อีเมล
          <input name="email" type="email" defaultValue={state?.email} required autoComplete="email" />
        </label>
        <label>
          รหัสผ่าน
          <input
            name="password"
            type="password"
            required
            minLength={isRegister ? 8 : undefined}
            autoComplete={isRegister ? "new-password" : "current-password"}
          />
        </label>

        {state?.error && <p className="error" role="alert">{state.error}</p>}

        <button type="submit" disabled={pending}>
          {pending ? "กำลังส่ง..." : isRegister ? "สมัคร" : "เข้าสู่ระบบ"}
        </button>
      </form>

      <p className="sub center">
        {isRegister ? (
          <>มีบัญชีแล้ว? <Link href="/login">เข้าสู่ระบบ</Link></>
        ) : (
          <>ยังไม่มีบัญชี? <Link href="/register">สมัครสมาชิก</Link></>
        )}
      </p>
    </main>
  );
}
