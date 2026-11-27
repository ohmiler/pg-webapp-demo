# pg-webapp-demo — ต่อ PostgreSQL บน VPS เข้ากับ Web App

โปรเจกต์ตัวอย่างสำหรับคลิป **"ต่อ PostgreSQL บน VPS เข้ากับ Web App ใน 10 นาที"**

- Next.js 16 (App Router + Server Actions)
- Prisma 7.10.1 + `@prisma/adapter-pg`
- PostgreSQL 17 (Docker บน Hostinger VPS)

ฟีเจอร์:
- สมัครสมาชิก / เข้าสู่ระบบ / ออกจากระบบ (เขียนเอง ไม่ใช้ไลบรารี auth)
- แต่ละคนเพิ่ม / ดู / ลบโพสต์ของตัวเองได้เท่านั้น
- ทุกอย่างอ่านเขียนลง Postgres จริง

---

## ไฟล์ที่ควรโชว์ในคลิป

| ไฟล์ | หน้าที่ |
|---|---|
| `.env` | `DATABASE_URL` ที่ชี้ไป Postgres |
| `prisma/schema.prisma` | ตาราง `User`, `Session`, `Post` |
| `prisma.config.ts` | บอก Prisma ว่าจะอ่าน URL จาก `.env` |
| `lib/prisma.ts` | สร้าง PrismaClient ตัวเดียวใช้ทั้งแอป |
| `lib/auth.ts` | hash รหัสผ่าน + สร้าง/อ่าน/ลบ session cookie |
| `app/auth-actions.ts` | Server Actions: register / login / logout |
| `app/components/AuthForm.tsx` | ฟอร์มที่ใช้ร่วมกันทั้งหน้า login และ register |
| `app/login/page.tsx`, `app/register/page.tsx` | หน้า login / register |
| `app/actions.ts` | Server Actions: เพิ่ม / ลบโพสต์ (เช็กว่าล็อกอินก่อน) |
| `app/page.tsx` | หน้าหลัก ถ้ายังไม่ล็อกอินจะเด้งไป `/login` |

## ระบบ login ทำงานยังไง (เอาไปอธิบายในคลิป)

1. **Register** → รหัสผ่านถูก hash ด้วย `scrypt` + salt ก่อนบันทึก (`User.passwordHash`) ใน DB จะไม่มีรหัสผ่านจริงเลย
2. **Login** → hash รหัสที่กรอกแล้วเทียบกับใน DB ถ้าถูก สร้าง token สุ่ม 32 byte
   - token ตัวจริงเก็บใน cookie แบบ `httpOnly` (JavaScript ในหน้าเว็บอ่านไม่ได้)
   - ใน DB ตาราง `Session` เก็บแค่ **sha256 ของ token** ถ้า DB หลุดก็เอาไปล็อกอินแทนไม่ได้
3. **ทุก request** → อ่าน cookie → hash → หาใน `Session` → ได้ user (หมดอายุใน 7 วัน)
4. **Logout** → ลบแถวใน `Session` + ลบ cookie

ลองเปิด DBeaver ดูตาราง `User` กับ `Session` ในคลิป จะเห็นว่าไม่มีรหัสผ่านหรือ token จริงอยู่เลย

---

## ขั้นตอนตามคลิป

### 1) ปิดพอร์ต Postgres ไม่ให้คนนอกเข้า (บน VPS)

hPanel → VPS → Docker Manager → `postgresql-6vpf` → แก้ compose ตรง `ports`:

```yaml
ports:
  - "127.0.0.1:5432:5432"
```

แล้ว Deploy ใหม่ (ข้อมูลใน volume ไม่หาย)

> ก่อนแก้ พอร์ตเป็น `"5432"` เฉยๆ → Docker สุ่มพอร์ต (เช่น 32768) และเปิดที่ `0.0.0.0` ใครก็ต่อได้ และ `ufw` กันไม่อยู่เพราะ Docker เขียน iptables เอง

### 2) เปิด SSH tunnel จากเครื่องเรา

```powershell
ssh -L 5433:127.0.0.1:5432 root@<IP_VPS>
```

เปิดหน้าต่างนี้ค้างไว้ตลอดตอนพัฒนา (ทดสอบได้ด้วย DBeaver → `localhost:5433`)

### 3) ตั้งค่า `.env`

```powershell
copy .env.example .env
```

แก้ค่าใน `.env` ด้วย `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` จาก hPanel → Docker Manager → Environment

```
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5433/DBNAME"
```

> ถ้ารหัสผ่านมีอักขระพิเศษ (`@ : / # ?`) ต้อง URL-encode ก่อน

### 4) ติดตั้งและสร้างตาราง

```powershell
npm install
```

```powershell
npm run db:migrate -- --name init
```

คำสั่งนี้สร้างไฟล์ใน `prisma/migrations/` สร้างตาราง `User`, `Session`, `Post` บน VPS แล้ว generate Prisma Client ให้ต่อ (ผ่าน script `postdb:migrate`)

> Prisma 7 ไม่ generate client ให้อัตโนมัติหลัง migrate แล้ว ถ้ารัน `npx prisma migrate dev` ตรงๆ ต้องตามด้วย `npx prisma generate` เอง

> npm 11 อาจขึ้นเตือน `allow-scripts` ของ prisma — ไม่เป็นไร โปรเจกต์นี้ทำงานได้ หรือรัน `npm approve-scripts prisma @prisma/engines` เพื่อปิดคำเตือน

### 5) รันแอป

```powershell
npm run dev
```

เปิด http://localhost:3000 → เด้งไปหน้า login → สมัครสมาชิก → เพิ่มข้อมูล → สลับไป DBeaver หรือ `npm run db:studio` ดูว่าข้อมูลเข้า DB บน VPS จริง

---

## ปัญหาที่เจอบ่อย (เอาไปพูดในคลิปได้)

| อาการ | สาเหตุ / วิธีแก้ |
|---|---|
| `Can't reach database server at localhost:5433` | ยังไม่ได้เปิด SSH tunnel หรือหน้าต่าง tunnel ถูกปิด |
| `password authentication failed` | user/password ใน `.env` ไม่ตรงกับ Environment ใน hPanel |
| `Cannot find module '@/app/generated/prisma/client'` | ยังไม่ได้ generate → `npx prisma generate` |
| แก้ `schema.prisma` แล้วไม่เปลี่ยน | ต้องรัน `npm run db:migrate` ใหม่ทุกครั้ง |
| `Property 'user' does not exist on type 'PrismaClient'` | migrate แล้วแต่ยังไม่ generate → `npx prisma generate` |
| ล็อกอินบน production แล้วไม่ติด | cookie ตั้ง `secure` ตอน production ต้องเปิดผ่าน HTTPS เท่านั้น |

## Deploy ขึ้น VPS

เว็บจริง: https://srv1596991.hstgr.cloud

```
git push → GitHub Actions build image → ghcr.io → VPS pull → Traefik (HTTPS) → แอป → Postgres
```

| ไฟล์ | หน้าที่ |
|---|---|
| `Dockerfile` | multi-stage: `migrate` (รัน `prisma migrate deploy`) และ `runner` (แอป Next.js standalone) |
| `.github/workflows/docker.yml` | push ขึ้น `main` แล้ว build + push image `ghcr.io/ohmiler/pg-webapp-demo:latest` และ `:migrate` |
| `docker-compose.yml` | ใช้ใน hPanel Docker Manager: รัน migrate ก่อน แล้วค่อยรันแอป + Traefik labels |

### ขั้นตอน

1. push โค้ดขึ้น GitHub → รอ Actions เขียว (แท็บ Actions ใน repo)
2. hPanel → VPS → Docker Manager → สร้าง project ใหม่ → วาง `docker-compose.yml`
3. ตั้ง Environment ของ project:
   ```
   DATABASE_URL=postgresql://USER:PASSWORD@postgresql:5432/DBNAME
   ```
   host เป็น `postgresql` (ชื่อ service ของ Postgres) ไม่ใช่ IP หรือ localhost เพราะแอปคุยกับ DB ผ่าน Docker network `postgresql-6vpf_default`
4. Deploy → Traefik ขอใบรับรอง Let's Encrypt ให้อัตโนมัติ

### อัปเดตแอปครั้งต่อไป

push ขึ้น `main` → รอ Actions เสร็จ → กด Redeploy ใน Docker Manager (`pull_policy: always` จะดึง image ใหม่ และ migrate ใหม่ให้เอง)

> ถ้าแก้ `schema.prisma` ให้รัน `npm run db:migrate -- --name ชื่อการเปลี่ยนแปลง` ในเครื่องก่อน แล้ว commit โฟลเดอร์ `prisma/migrations` ไปด้วย

### ใช้โดเมนของตัวเอง

ชี้ A record ของโดเมนไปที่ IP ของ VPS แล้วแก้บรรทัดนี้ใน compose:

```yaml
- traefik.http.routers.pgdemo.rule=Host(`app.yourdomain.com`)
```
