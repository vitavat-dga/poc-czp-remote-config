# CZP Remote Config

เว็บสำหรับดูตัวอย่างหน้าจอจากค่า Feature Flags ของ CZP และค้นหาค่าตามชื่อ Key

## 1. ภาษา เฟรมเวิร์ก และรูปแบบการออกแบบ (Design Patterns)

ดู [โครงสร้างโฟลเดอร์ หน้าที่ของแต่ละไฟล์ และแผนภาพการเรียก API](project_structure.md)

| เทคโนโลยี | ใช้ทำอะไร |
| --- | --- |
| JavaScript, JSX และ CSS | เขียนตรรกะของแอป โครงสร้างหน้าจอ และรูปแบบการแสดงผล |
| React 19 | ไลบรารีสำหรับสร้าง UI จาก Component เช่น `Preview`, `Results` และ `Lookup` |
| Zustand 5 | จัดการข้อมูลและสถานะที่หลาย Component ใช้ร่วมกัน |
| Node.js และ npm | รัน JavaScript ฝั่งเซิร์ฟเวอร์ ติดตั้งแพ็กเกจ และเรียกคำสั่งของโปรเจกต์ |
| Vite 8 | เปิดเซิร์ฟเวอร์สำหรับพัฒนาและสร้างไฟล์เว็บสำหรับนำไปใช้งาน |

โปรเจกต์แบ่งหน้าที่เป็นชั้น (Layered Architecture) โดยคำขอข้อมูลเดินทางจากหน้าจอไปยัง CZP ดังนี้

```text
Browser: UI → Controller → Repository → API Client
                                            ↓ HTTP
Node.js:                               Server Proxy → CZP API
```

| ส่วนของโปรเจกต์ | หน้าที่ |
| --- | --- |
| `src\ui\homePage.jsx` | จัดการโครงหน้าจอหลัก แสดงเมนูด้านข้าง และเลือกหน้าตาม URL เช่น `#demo` |
| `src\ui\pages` | แยกแต่ละหน้าเป็นไฟล์ `*Page.jsx` เช่น `remoteConfigDemoPage.jsx` เมื่อเพิ่มหน้าให้ import ใน `homePage.jsx` แล้วเพิ่มรายการใน `pages` โดยใช้ `id` ที่ไม่ซ้ำกัน |
| `src\controller` | ใช้ Zustand Store ควบคุมการโหลด ค้นหา และจัดการข้อผิดพลาด |
| `src\repository` | ใช้ Repository Pattern แยกการตรวจโครงสร้างและอ่าน `result.flags[key].value` ออกจาก UI |
| `src\api` | ตั้งชื่อไฟล์ตามฟีเจอร์แล้วลงท้ายด้วย `Api.js` เช่น `featureFlagsApi.js` ใช้ `fetch` เรียกเซิร์ฟเวอร์ของโปรเจกต์ ตรวจ HTTP Status และอ่าน JSON |
| `server\featureFlagsHandler.js` | ใช้ Proxy Pattern ส่งคำขอไปยัง CZP และแนบ API Key ฝั่งเซิร์ฟเวอร์โดยไม่ส่ง Key ให้ Browser |

## 2. ติดตั้งครั้งแรกบน Windows

### ติดตั้ง Node.js และ npm

ไม่ต้องติดตั้ง JavaScript แยกต่างหาก เบราว์เซอร์รัน JavaScript ของหน้าเว็บได้อยู่แล้ว ส่วนเครื่องมือพัฒนาและ Server Proxy ใช้ Node.js

1. ดาวน์โหลด **Node.js รุ่น LTS เวอร์ชัน 22.12 ขึ้นไป** จาก [nodejs.org](https://nodejs.org/en/download) เลือก Windows Installer (`.msi`)
2. เปิดไฟล์ติดตั้ง ใช้ค่าเริ่มต้นเพื่อให้ติดตั้ง npm และเพิ่ม Node.js ลงใน `PATH`
3. เปิด PowerShell หน้าต่างใหม่ แล้วตรวจสอบว่าทั้งสองคำสั่งแสดงเลขเวอร์ชัน

```powershell
node --version
npm --version
```

### ติดตั้งแพ็กเกจและตั้งค่า CZP

เปิด Terminal ในโฟลเดอร์โปรเจกต์ที่มี `package.json` แล้วรันคำสั่งต่อไปนี้เพื่อติดตั้งแพ็กเกจตาม `package-lock.json` และสร้างไฟล์ตั้งค่าหากยังไม่มี

```powershell
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

เปิด `.env.local` กรอก `CZP_X_OPEN_USER_ID` และ `MAJOR_V1_X_API_KEY` ที่ได้รับสำหรับใช้งาน CZP แล้วตรวจสอบค่าอื่นตามตาราง

| ตัวแปร | การใช้งาน |
| --- | --- |
| `CZP_BASE_URL`, `CZP_FEATURE_FLAGS_PATH` | เซิร์ฟเวอร์นำสองค่านี้มาต่อกันเป็น URL ของ CZP API |
| `CZP_X_CLIENT_PLATFORM`, `CZP_X_OPEN_USER_ID`, `MAJOR_V1_X_API_KEY` | เซิร์ฟเวอร์ส่งค่าเหล่านี้ใน HTTP Headers ไปยัง CZP |
| `VITE_FEATURE_FLAGS_PATH` | Path สาธารณะที่หน้าเว็บเรียกผ่าน Vite ค่าเริ่มต้นคือ `/api/feature-flags` |

**อย่าใส่ `VITE_` นำหน้าตัวแปรฝั่งเซิร์ฟเวอร์** เพราะค่าที่ขึ้นต้นด้วย `VITE_` อาจถูกส่งไปยังเบราว์เซอร์ อย่าแชร์หรือ commit ไฟล์ `.env.local`

## 3. วิธีรันโปรเจกต์

หลังติดตั้งครั้งแรกหรือเมื่อเปิดเครื่องใหม่ ให้เปิด Terminal ในโฟลเดอร์ที่มี `package.json` แล้วรันคำสั่งเดียว

```powershell
npm run dev
```

เปิด [http://127.0.0.1:5174/](http://127.0.0.1:5174/) ในเบราว์เซอร์ โดยเปิด Terminal ค้างไว้
Vite เปิดทั้งหน้าเว็บและ Server Proxy ให้พร้อมกัน ไม่ต้องรัน Backend แยกหรือติดตั้งแพ็กเกจใหม่ทุกครั้ง

กด `Ctrl+C` ใน Terminal เพื่อหยุดเซิร์ฟเวอร์ หากแก้ `.env.local` ให้หยุดแล้วรัน `npm run dev` ใหม่

### ทดสอบและดูผลหลัง Build

| คำสั่ง | หน้าที่ |
| --- | --- |
| `npm test` | รันชุดทดสอบ |
| `npm run build` | สร้างไฟล์เว็บใน `dist` |
| `npm run preview` | เปิดดูผลหลัง Build ที่ URL ที่แสดงใน Terminal |

หากเปลี่ยน `VITE_FEATURE_FLAGS_PATH` ให้ Build ใหม่ก่อนรัน Preview

### การ Deploy บน Vercel

Deploy จาก root ของโปรเจกต์ ไม่ใช่เฉพาะ `dist` เพื่อให้ Vercel สร้าง Function จาก
`api/feature-flags.js` สำหรับ `GET /api/feature-flags` โดยใช้ `server/featureFlagsHandler.js`
ร่วมกับ Vite dev และ preview

ใน Settings → Environment Variables ตั้ง `VITE_FEATURE_FLAGS_PATH=/api/feature-flags`
และกำหนด `CZP_BASE_URL`, `CZP_FEATURE_FLAGS_PATH`, `CZP_X_CLIENT_PLATFORM`,
`CZP_X_OPEN_USER_ID`, `MAJOR_V1_X_API_KEY` สำหรับ environment ที่จะใช้งาน แล้ว Deploy ใหม่
อย่าเติม `VITE_` ให้ API Key เพราะจะเปิดเผยค่าใน Browser
หากข้อมูลไม่ใช่ข้อมูลสาธารณะ ให้จำกัดสิทธิ์เข้าถึง Deployment ก่อนเปิดใช้งาน

### การอ่านค่า Feature Flags

อ่านค่า Feature Flags จากหน่วยความจำด้วย `useFeatureFlags.getState().read('menu_enabled')`
โดยไม่เรียก API ซ้ำ การโหลดสำเร็จแทนที่ response ทั้งชุด รวมถึงลบ key ที่หายไป
หน้าตัวอย่างโหลดครั้งแรกและเมื่อกด “โหลดค่าใหม่” เท่านั้น ไม่มีการซิงก์ข้ามอุปกรณ์
ปุ่ม “อ่านค่า” เรียก API ใหม่ทุกครั้ง แสดงเฉพาะ key ที่ขอโดยไม่เปลี่ยนหน้าตัวอย่าง
แต่ละส่วนเก็บค่าล่าสุดที่อ่านสำเร็จแยกตาม key ในหน่วยความจำ หากโหลดล้มเหลว
จะแสดงค่าเดิมพร้อมข้อผิดพลาด เช่น `โหลดข้อมูลไม่สำเร็จ (HTTP 502)` และกดปุ่มเดิมเพื่อลองใหม่ได้
หากโหลดสำเร็จแต่ไม่พบ key จะล้างค่าเดิมและระบุชื่อที่ไม่พบ การรีเฟรชหน้าเริ่มโหลดใหม่
