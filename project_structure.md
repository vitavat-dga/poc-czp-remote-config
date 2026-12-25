# โครงสร้างโปรเจกต์ CZP Remote Config

เว็บนี้ใช้ React แสดงหน้าตัวอย่างตามค่า Feature Flags และให้ผู้ใช้ค้นหาค่าตามชื่อ key ได้ เบราว์เซอร์เรียกเซิร์ฟเวอร์ของโปรเจกต์ ส่วนเซิร์ฟเวอร์เป็นผู้แนบ Headers และ API Key แล้วส่งคำขอไปยัง CZP

## โฟลเดอร์และไฟล์หลัก

```text
.
├── api/
│   └── feature-flags.js             จุดรับคำขอฝั่งเซิร์ฟเวอร์ ใช้ค่าจาก process.env
├── server/
│   └── featureFlagsHandler.js       ส่งคำขอไปยัง CZP และจัดการข้อผิดพลาด
├── src/
│   ├── api/
│   │   └── featureFlagsApi.js       เรียก API จากเบราว์เซอร์ ตรวจ HTTP Status และอ่าน JSON
│   ├── controller/
│   │   └── featureFlagsController.js  จัดการข้อมูลและสถานะการโหลดด้วย Zustand
│   ├── repository/
│   │   └── featureFlagsRepository.js  ตรวจโครงสร้างข้อมูลและอ่านค่าตาม key
│   ├── ui/
│   │   ├── homePage.jsx            แสดงเมนูและเลือกหน้าตาม URL เช่น #demo
│   │   └── pages/
│   │       └── remoteConfigDemoPage.jsx  แสดงหน้าตัวอย่าง ตารางผลลัพธ์ และช่องค้นหา
│   ├── main.jsx                    เริ่ม React และแสดง HomePage
│   └── styles.css                  กำหนดรูปแบบหน้าจอ
├── test/
│   └── featureFlags.test.js        ทดสอบการโหลด การค้นหา และการส่งคำขอไปยัง CZP
├── index.html                      หน้า HTML ที่โหลด src/main.jsx
├── package.json                    รายการแพ็กเกจและคำสั่ง npm
├── package-lock.json               ระบุเวอร์ชันแพ็กเกจที่ใช้ติดตั้ง
├── vite.config.js                  ตั้งค่า Vite และเชื่อม Server Proxy ในโหมด dev กับ preview
├── .gitignore                      ระบุไฟล์ที่ Git ไม่ต้องติดตาม
├── README.md                       วิธีติดตั้ง ตั้งค่า และรันโปรเจกต์
└── project_structure.md            เอกสารโครงสร้างโปรเจกต์
```

ไฟล์ `.env.local` เก็บค่าตั้งค่าเฉพาะเครื่องและไม่ควร commit ส่วน `node_modules/` เกิดจากการติดตั้งแพ็กเกจ และ `dist/` เกิดจากการรัน `npm run build` จึงไม่ต้องแก้โค้ดในสองโฟลเดอร์นี้

## เส้นทางคำขอเมื่อเปิดหน้าสาธิต

```mermaid
flowchart LR
    subgraph Browser["เบราว์เซอร์"]
        UI["RemoteConfigDemoPage"] --> Store["Zustand: reload()"]
        Store --> Repo["loadSnapshot()"]
        Repo --> Client["fetchFeatureFlags()"]
    end
    Client -->|HTTP GET| Proxy["Server Proxy"]
    Proxy -->|GET พร้อม Headers และ API Key| CZP["CZP API"]
```

**`src/api/` กับ `api/` ทำงานคนละฝั่ง** โดย `src/api/` ส่งคำขอจากเบราว์เซอร์ไปยัง `VITE_FEATURE_FLAGS_PATH` เช่น `/api/feature-flags` ส่วน `api/feature-flags.js` เป็นจุดรับคำขอสำหรับระบบที่รันไฟล์นี้เป็นฟังก์ชันฝั่งเซิร์ฟเวอร์ (เช่น Vercel Serverless Function ซึ่งจะยึด path ตามชื่อไฟล์เป็น `/api/feature-flags`) เมื่อรัน `npm run dev` หรือ `npm run preview` ตัว Vite จะเรียกใช้ `server/featureFlagsHandler.js` โดยตรงผ่าน middleware

เมื่อได้คำตอบกลับมา Repository จะตรวจข้อมูลและอ่าน `result.flags[key].value` จากนั้น Store จะอัปเดตสถานะให้ React แสดงผล วิธีอ่านข้อมูลมีผลต่อหน้าตัวอย่างต่างกันดังนี้

| การใช้งาน | ฟังก์ชันใน Store | เรียก API ใหม่ | ผลต่อหน้าตัวอย่าง |
| --- | --- | --- | --- |
| เปิดหน้าสาธิตหรือกด **โหลดค่าใหม่** | `reload()` | ใช่ | แทนที่ข้อมูลทั้งชุดเมื่อโหลดสำเร็จ |
| กรอกชื่อ key แล้วกด **อ่านค่า** | `lookup(key)` | ใช่ | แสดงผลแยกในช่องค้นหา ไม่เปลี่ยนหน้าตัวอย่าง |
| อ่านค่าจากโค้ดในหน่วยความจำ | `read(key, type?)` | ไม่ | อ่านจากข้อมูลที่ `reload()` โหลดสำเร็จครั้งล่าสุด (ไม่บังคับระบุ `type`) |

## เมื่อต้องเพิ่มฟีเจอร์

- **เพิ่มหน้าใหม่:** สร้างไฟล์ `*Page.jsx` ใน `src/ui/pages/` แล้วนำเข้าและเพิ่มรายการใน `pages` ที่ `src/ui/homePage.jsx` โดยระบุ `id` (ไม่ซ้ำกับหน้าอื่น), `label`, `icon` และ `component`
- **เพิ่ม Flag บนหน้าตัวอย่าง:** ระบุชื่อและชนิดข้อมูลใน `previewTypes` ที่ `src/controller/featureFlagsController.js` (ตารางผลการโหลดค่าจะแสดงให้อัตโนมัติ) แล้วเพิ่มการแสดงผลในส่วนหน้าตัวอย่างที่ `remoteConfigDemoPage.jsx` หากแค่ต้องการค้นหาตามชื่อ key ไม่ต้องแก้ `previewTypes`
- **ทดสอบการอ่านค่า:** เพิ่มกรณีใน `test/featureFlags.test.js` แล้วรัน `npm test` โดยแยกกรณีค่าถูกต้อง เช่น `false` ออกจากกรณีไม่พบ key และชนิดข้อมูลไม่ตรง
