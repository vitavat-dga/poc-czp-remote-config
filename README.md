# CZP Remote Config

เว็บสำหรับดูตัวอย่างหน้าจอจากค่า Feature Flags ของ CZP และค้นหาค่าตามชื่อ Key

## 1. ติดตั้งเครื่องมือบน Windows

คำสั่งทั้งหมดใช้ **PowerShell** หากต้องการอ่านข้อมูลจริง ให้ขอสิทธิ์เข้าถึง repository และขอ User ID กับ API Key ของ CZP สำหรับสภาพแวดล้อม Dev จากผู้ดูแลทีมผ่านช่องทางที่ปลอดภัย

1. ดาวน์โหลด [Git for Windows](https://git-scm.com/download/win) เปิดตัวติดตั้งและใช้ค่าเริ่มต้น เพื่อให้เรียก `git` จาก PowerShell ได้
2. ดาวน์โหลด [Node.js รุ่น LTS](https://nodejs.org/en/download) เวอร์ชัน 22.12 ขึ้นไป เลือก Windows Installer (`.msi`) ใช้ค่าเริ่มต้นเพื่อติดตั้ง npm และเพิ่ม Node.js ลงใน `PATH`
3. เปิด PowerShell หน้าต่างใหม่ ตรวจสอบว่าทั้งสามคำสั่งแสดงเลขเวอร์ชัน

```powershell
git --version
node --version
npm --version
```

หาก PowerShell บล็อก `npm.ps1` ให้ใช้ `npm.cmd` แทน `npm` ในทุกคำสั่ง เช่น `npm.cmd --version`

## 2. ดาวน์โหลดโค้ดและตั้งค่าครั้งแรก

เปิด PowerShell ในโฟลเดอร์ที่ต้องการเก็บโค้ด ถ้ามีโค้ดอยู่แล้ว ให้เปิดโฟลเดอร์ที่มี `package.json` แล้วเริ่มที่ `npm ci`

```powershell
git clone https://github.com/vitavat-dga/poc-czp-remote-config.git
cd .\poc-czp-remote-config
npm ci
```

`npm ci` ติดตั้งแพ็กเกจตาม `package-lock.json` ไม่ต้องติดตั้ง React, Zustand หรือ Vite แยก ถ้าดึงโค้ดใหม่แล้ว `package-lock.json` เปลี่ยน ให้รันคำสั่งนี้อีกครั้ง

### ตั้งค่า CZP

รันคำสั่งนี้ในโฟลเดอร์ที่มี `package.json` เพื่อคัดลอก [ไฟล์ตัวอย่าง](.env.example) เป็น `.env.local` แล้วเปิดใน Notepad หากมี `.env.local` อยู่แล้ว คำสั่งจะเปิดไฟล์เดิมโดยไม่เขียนทับ

```powershell
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
notepad .env.local
```

ใน `.env.local` ให้กรอก User ID ที่ `CZP_X_OPEN_USER_ID` และ API Key ที่ `MAJOR_V1_X_API_KEY` หลังเครื่องหมาย `=` แล้วบันทึกไฟล์ **อย่ากรอกค่าจริงใน `.env.example`** เพราะเป็นไฟล์ตัวอย่างที่แชร์กับทีม

เซิร์ฟเวอร์นำ `CZP_BASE_URL` กับ `CZP_FEATURE_FLAGS_PATH` มาต่อกันเพื่อเรียก CZP และส่ง Platform, User ID กับ API Key ใน HTTP Headers ส่วน `VITE_FEATURE_FLAGS_PATH` เป็นเส้นทางที่เบราว์เซอร์เรียกผ่านเซิร์ฟเวอร์ของโปรเจกต์ ต้องกำหนดค่านี้ทั้งตอนรันและ Build

**ห้ามแชร์หรือ commit `.env.local`** และห้ามเติม `VITE_` หน้าตัวแปรลับ เพราะ Vite อาจส่งค่าไปยังเบราว์เซอร์

## 3. รันและตรวจสอบหน้าเว็บ

รันคำสั่งนี้จากโฟลเดอร์ที่มี `package.json` ทุกครั้งที่เริ่มพัฒนา

```powershell
npm run dev
```

1. เปิด [หน้าสาธิต](http://127.0.0.1:5174/#demo) โดยเปิด PowerShell ค้างไว้ Vite รันทั้งหน้าเว็บและ Server Proxy ไม่ต้องเปิด Backend แยก
2. กด **โหลดค่าใหม่** แล้วตรวจว่าหน้าตัวอย่างแสดงค่าจาก CZP โดยไม่มีข้อความโหลดล้มเหลว
3. ในช่อง **ลองอ่านค่าด้วยชื่อ key** พิมพ์ `menu_enabled` แล้วกด **อ่านค่า** หากมี key นี้ใน Dev จะเห็น `true` หรือ `false` หากขึ้นว่าไม่พบ key ให้ลองชื่อที่มีอยู่ใน CZP ของสภาพแวดล้อมนั้น

กด `Ctrl+C` เพื่อหยุดเซิร์ฟเวอร์ เมื่อแก้ `.env.local` ให้หยุดแล้วรัน `npm run dev` ใหม่

### แก้ปัญหาเบื้องต้น

| อาการ | วิธีตรวจสอบ |
| --- | --- |
| พอร์ต `5174` ถูกใช้งาน | หยุดเซิร์ฟเวอร์เดิม หรือรัน `npm run dev -- --port 5175` แล้วเปิด URL ที่แสดงใน PowerShell |
| Vite แจ้งให้ตั้งค่า `VITE_FEATURE_FLAGS_PATH` | ตรวจชื่อและตำแหน่งไฟล์ `.env.local` แล้วตั้งค่าเป็น `/api/feature-flags` |
| HTTP 503 | เปิด Developer Tools → Network เลือก `feature-flags` แล้วดู Response ถ้าเป็น `missing_api_key` ให้กรอก `MAJOR_V1_X_API_KEY` ถ้าเป็น `missing_czp_config` ให้ตรวจตัวแปร `CZP_` ทั้งสี่ตัว |
| HTTP 401 หรือ 403 | ตรวจว่า User ID และ API Key มีสิทธิ์สำหรับสภาพแวดล้อมที่ `CZP_BASE_URL` ชี้ไป |
| HTTP 502 หรือ 504 | ตรวจ URL และการเชื่อมต่อกับ CZP แล้วลองใหม่ ตัว Proxy รอคำตอบสูงสุด 15 วินาที |

## 4. โครงสร้างโค้ด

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

### เพิ่ม Feature Flag ในหน้าตัวอย่าง

1. ระบุชื่อและชนิดข้อมูลใน `previewTypes` ที่ `src\controller\featureFlagsController.js` เช่น `menu_enabled` เป็น `boolean`
2. เพิ่มการแสดงผลใน `src\ui\pages\remoteConfigDemoPage.jsx` โดยแยกกรณีค่าเป็น `false` ออกจากกรณีไม่พบ key
3. เพิ่มกรณีทดสอบใน `test\featureFlags.test.js` ให้ครอบคลุมค่าถูกต้อง ชนิดข้อมูลไม่ตรง และไม่พบ key

ถ้าต้องการเพียงค้นหา key ใหม่ผ่านปุ่ม **อ่านค่า** ไม่ต้องเพิ่มใน `previewTypes`

### การอ่านค่า Feature Flags

| วิธีอ่าน | พฤติกรรม |
| --- | --- |
| เปิดหน้าสาธิตหรือกด **โหลดค่าใหม่** | เรียก API และแทนที่ข้อมูลหน้าตัวอย่างทั้งชุดเมื่อสำเร็จ ไม่มีการซิงก์ข้ามอุปกรณ์ |
| `useFeatureFlags.getState().read('menu_enabled')` | อ่านข้อมูลในหน่วยความจำโดยไม่เรียก API ซ้ำ |
| กด **อ่านค่า** | เรียก API ใหม่ทุกครั้ง แสดงเฉพาะ key ที่ขอ ไม่เปลี่ยนหน้าตัวอย่าง |

แต่ละส่วนเก็บค่าล่าสุดที่อ่านสำเร็จแยกตาม key ในหน่วยความจำ หากโหลดล้มเหลว
จะแสดงค่าเดิมพร้อมข้อผิดพลาด เช่น `โหลดข้อมูลไม่สำเร็จ (HTTP 502)` และกดปุ่มเดิมเพื่อลองใหม่ได้
หากโหลดสำเร็จแต่ไม่พบ key จะล้างค่าเดิมและระบุชื่อที่ไม่พบ การรีเฟรชหน้าเริ่มโหลดใหม่

## 5. ทดสอบและดูผลหลัง Build

| คำสั่ง | หน้าที่ |
| --- | --- |
| `npm test` | รันชุดทดสอบ |
| `npm run build` | สร้างไฟล์เว็บใน `dist` |
| `npm run preview` | เปิดดูผลหลัง Build ที่ URL ที่แสดงใน Terminal |

หากเปลี่ยน `VITE_FEATURE_FLAGS_PATH` ให้ Build ใหม่ก่อนรัน Preview