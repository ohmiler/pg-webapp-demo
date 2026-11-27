"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";

export type FormState = { error?: string; email?: string; name?: string } | undefined;

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!name || !email) return { error: "กรอกชื่อและอีเมลให้ครบ", email, name };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "รูปแบบอีเมลไม่ถูกต้อง", email, name };
  if (password.length < 8) return { error: "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร", email, name };

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return { error: "อีเมลนี้สมัครไปแล้ว", email, name };

  const user = await prisma.user.create({
    data: { name, email, passwordHash: await hashPassword(password) },
  });

  await createSession(user.id);
  redirect("/");
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = await prisma.user.findUnique({ where: { email } });
  // ใช้ข้อความเดียวกัน ไม่บอกว่าอีเมลหรือรหัสผิด กันคนเดาว่าอีเมลไหนมีในระบบ
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง", email };
  }

  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
