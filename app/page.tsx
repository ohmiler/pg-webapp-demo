import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { addPost, deletePost } from "./actions";
import { logout } from "./auth-actions";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const posts = await prisma.post.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main>
      <header className="top">
        <div>
          <h1>🐘 Postgres บน VPS</h1>
          <p className="sub">สวัสดี {user.name} ({user.email})</p>
        </div>
        <form action={logout}>
          <button type="submit" className="ghost">ออกจากระบบ</button>
        </form>
      </header>

      <form action={addPost} className="add">
        <input name="title" placeholder="พิมพ์อะไรสักอย่าง..." required autoComplete="off" />
        <button type="submit">เพิ่ม</button>
      </form>

      {posts.length === 0 ? (
        <p className="empty">ยังไม่มีข้อมูล ลองเพิ่มดูสิ</p>
      ) : (
        <ul>
          {posts.map((p) => (
            <li key={p.id}>
              <span>
                <b>#{p.id}</b> {p.title}
                <small>{p.createdAt.toLocaleString("th-TH")}</small>
              </span>
              <form action={deletePost}>
                <input type="hidden" name="id" value={p.id} />
                <button type="submit" className="del" aria-label="ลบ">✕</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
