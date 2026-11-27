"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function addPost(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  await prisma.post.create({ data: { title, userId: user.id } });
  revalidatePath("/");
}

export async function deletePost(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const id = Number(formData.get("id"));
  // ลบได้เฉพาะโพสต์ของตัวเอง
  await prisma.post.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/");
}
