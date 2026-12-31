# توثيق نظام **PANTI WISMA ATARAXIS**
**(نظام إدارة سجلات المرضى ومراكز التأهيل — نسخة PHP + MySQL)**

> **ملاحظة:** يعكس هذا التوثيق الحالة الفعلية للمشروع وقاعدة البيانات الحية `atraxix_rehab` بتاريخ **29 ديسمبر 2026**، اعتمادًا على فحص ملفات الكود والبيانات الحالية داخل مساحة العمل.

---

## 1. الفكرة العامة والهوية

**PANTI WISMA ATARAXIS** (مُشار إليه في اسم المجلد وقاعدة البيانات بالاسم التقني السابق `atraxix-devingine-mysql` / `atraxix_rehab`) هو **تطبيق ويب داخلي (لوحة تحكم إدارية وسريرية)** مخصّص لمراكز التأهيل النفسي وعلاج الإدمان والرعاية اللاحقة.

يجمع النظام بين بساطة واجهة **تطبيق صفحة واحدة (SPA-style)** مبنية بـ `Vanilla JavaScript` و`Bootstrap 5`، وقوة تخزين مركزي موثوق باستخدام **PHP 8 + PDO + MySQL/MariaDB** مع تخزين المرفقات والصور مباشرةً داخل قاعدة البيانات على شكل أجزاء ثنائية (`MEDIUMBLOB` chunks)، بالإضافة إلى وضع احتياطي للعمل دون اتصال (`localStorage`).

### أبرز الركائز التصميمية
- **تطبيق خفيف وسريع بدون أُطر عمل معقّدة أو خطوة Build:** يعمل مباشرةً على XAMPP أو Laragon أو خادم PHP المدمج.
- **ثنائية التوافق اللغوي في البيانات:** واجهة المستخدم باللغة الإنجليزية (`dir="ltr"`)، بينما يدعم الإدخال، البحث الذكي (مع تطبيع الحروف العربية وإزالة التشكيل)، وتسمية المستندات (`dir="auto"`)، وتصدير CSV بترميز UTF-8 مع BOM اللغةَ العربية والإنجليزية معًا.
- **مرونة عالية في الحقول السريرية:** لا يقيّد المركز بحقول ثابتة، بل يتيح للمدير إضافة وتعديل وحذف حقول نموذج المريض ديناميكيًا مع تخزينها في `custom_fields` و`patients.custom_data`.
- **فصل واضح للصلاحيات (RBAC):** حساب مدير بصلاحيات كاملة وحساب طبيب/أخصائي بصلاحيات تشغيلية تحمي السجلات الحساسة من الحذف أو تغيير الهيكل.
- **تخزين ذاتي متكامل للملفات:** تُخزَّن صور المرضى والمستندات الخاصة داخل MySQL بدلًا من مجلدات ملفات مكشوفة، مما يسهّل النسخ الاحتياطي ويمنع الوصول المباشر للملفات عبر روابط ثابتة.

---

## 2. المشاكل التي يحلها النظام

| المشكلة في المراكز التقليدية | الحل الذي يقدّمه النظام |
| :--- | :--- |
| **تشتّت ملفات المرضى الورقية أو جداول Excel** | قاعدة بيانات مركزية (`patients`) برقم ملف فريد (`#SK-XXXXX`) تجمع البيانات الأساسية، الطوارئ، التقييم الأولي، التاريخ العلاجي، والمرفقات في نافذة واحدة. |
| **صعوبة العثور السريع على مريض أو موعد أو مستند** | بحث عالمي فوري من الشريط العلوي يبحث في المرضى (حتى داخل أسماء المرفقات والحقول المخصصة)، والمواعيد، والخطط العلاجية، والحقول — مع **تطبيع النص العربي** (`أ/إ/آ→ا`، `ى→ي`، `ة→ه`، إزالة التشكيل) وتجاهل الفواصل/الشرطات (مثل مطابقة `SK19855` مع `#SK-19855`). |
| **ضياع المستندات الطبية أو تسربها عبر مجلدات عامة** | رفع صور ومستندات حتى `8 MB` وتقطيعها وحفظها في جدول `patient_file_chunks` داخل MySQL، ولا تُعرَض أو تُنزَّل إلا بعد التحقق من جلسة المستخدم عبر `api.php?action=get_file` مع ترويسة `X-Content-Type-Options: nosniff`. |
| **رفع ملفات بأسماء غير واضحة (مثل `scan_001.pdf`)** | حقل تسمية مباشر قبل الرفع لكل صورة أو مستند، مع إمكانية إعادة التسمية لاحقًا واستبدال صورة المريض القديمة ذريًا داخل Transaction واحدة، وتوثيق كل تغيير في سجل التعديلات. |
| **غياب المساءلة وتتبع التغييرات** | سجل تدقيق تلقائي (`audit_logs`) يوثّق إنشاء الملف، تعديله، رفع/تسمية/حذف/استبدال الملفات، حجز/إكمال المواعيد، وتحديث أو حذف الخطط العلاجية مع اسم المستخدم والوقت. |
| **مخاطر الحذف الخطأ أو العبث بالإعدادات** | نظام صلاحيات على مستوى الخادم والواجهة (`requireAdminApi` + `canDo`) يقصر حذف المرضى/المواعيد/الخطط/الملفات، وتعديل الحقول، وتصدير CSV على حساب **Admin / Clinic Director** فقط. |
| **صعوبة متابعة التقدم العلاجي والالتزام** | قسم مخصّص للخطط العلاجية يحسب تلقائيًا حالة كل خطة (`Active` / `Needs Review` / `Completed`) ونسبة الالتزام الإجمالية مع تحديث سريع بضغطة `+10%`. |
| **تفاوت احتياجات النماذج بين مركز وآخر** | مدير حقول ديناميكي يضيف حقول (`text`, `number`, `date`, `tel`, `email`, `textarea`, `select`) داخل 4 أقسام دون الحاجة لتعديل الكود أو هيكل قاعدة البيانات. |
| **بطء إعداد التقارير الإدارية** | مؤشرات أداء حيّة (KPIs) ورسوم بيانية تفاعلية قابلة للسحب، وتقارير جاهزة للحالات النشطة ومعدلات التعافي حسب البرنامج، وتصدير CSV فوري بترميز يدعم العربية في Excel. |
| **الحاجة لرابط تجريبي سريع خارج الشبكة المحلية** | سكربتات تشغيل فورية (`start-online.bat` و`start-preview-online.bat`) تشغّل MySQL وخادم PHP ونفق `cloudflared` مؤقتًا لعرض النظام عن بُعد. |

---

## 3. بيانات الموقع ومعلوماته الأساسية

### 3.1 بطاقة التعريف والروابط
| البند | القيمة |
| :--- | :--- |
| **الاسم المعروض في النظام** | `PANTI WISMA ATARAXIS` |
| **الاسم التقني للمجلد / قاعدة البيانات** | `atraxix-devingine-mysql` / `atraxix_rehab` |
| **المستودع (Git Origin)** | `https://github.com/abdallaalhadi110-cmyk/wisms_atraxis_rs.git` |
| **آخر Commit مسجّل** | `4ae56bc` (`Merge branch 'main' of https://github.com/abdallaalhadi110-cmyk/wisms_atraxis_rs`) |
| **الرابط المحلي (الرئيسي)** | `http://127.0.0.1:8085/` (يوجّه غير المسجّلين إلى `login.php`) |
| **صفحة التثبيت التلقائي** | `http://127.0.0.1:8085/install.php` |
| **صفحة معاينة الخطوط** | `http://127.0.0.1:8085/preview_typography.php` (أو منفذ `8086` عبر `preview_router.php`) |
| **صفحة معاينة السمات (ثابتة)** | `http://127.0.0.1:8085/dashboard-theme-preview.html` |
| **العرض التقديمي (ثابت)** | `http://127.0.0.1:8085/presentation.html` (~1.4 MB) |
| **رابط الدعم (Help في الشريط الجانبي)** | `https://wa.me/249909302576` |
| **الشعار المعتمد** | [images/clinic-logo.png](images/clinic-logo.png) |

### 3.2 إعدادات الاتصال بقاعدة البيانات ومتغيرات البيئة
معرّفة في [config/db.php](config/db.php):

| متغير البيئة (اختياري) | القيمة الافتراضية | الوصف |
| :--- | :--- | :--- |
| `ATRAXIX_DB_HOST` | `127.0.0.1` | عنوان خادم MySQL / MariaDB |
| `ATRAXIX_DB_PORT` | `3306` | منفذ قاعدة البيانات |
| `ATRAXIX_DB_NAME` | `atraxix_rehab` | اسم قاعدة البيانات |
| `ATRAXIX_DB_USER` | `root` | اسم مستخدم قاعدة البيانات |
| `ATRAXIX_DB_PASS` | *(فارغ)* | كلمة مرور قاعدة البيانات |

- **الترميز:** `utf8mb4` / `utf8mb4_unicode_ci`
- **بيئة التشغيل المحلية الحالية:** Windows + PHP `8.3.36` (XAMPP) + MariaDB `10.11.16` (متوافق مع MySQL 5.7+/8.0+ وMariaDB 10.3+).

### 3.3 الحسابات والصلاحيات (RBAC)
تُنشَأ الحسابات تلقائيًا بتجزئة `bcrypt` (`password_hash(..., PASSWORD_DEFAULT)`) عند أول زيارة لـ `install.php` أو `login.php` عبر دالة `ensureDefaultAdmin()`.

| الاسم المعروض | اسم الدخول (`email` في DB) | الدور (`role`) | الصلاحيات الفعلية |
| :--- | :--- | :--- | :--- |
| `Admin` | `admin` | `Admin` *(يُقبل أيضًا `Clinic Director`)* | **كاملة:** عرض، إضافة، تعديل، رفع/تسمية الملفات، **حذف** المرضى/المواعيد/الخطط/الملفات، **إدارة الحقول**، **تصدير CSV**. |
| `Dr. Andi` | `dr.andi` | `Doctor` | **تشغيلية:** عرض، إضافة وتعديل المرضى والمواعيد والخطط، إكمال المواعيد، تحديث التقدم، رفع/استبدال/إعادة تسمية الملفات، عرض التقارير. *(محظور عن الحذف، وإدارة الحقول، وتصدير CSV).* |

> **تنبيه أمني:** كلمات المرور التجريبية مُدرَجة حاليًا بشكل مرئي داخل [login.php](login.php) (مع أزرار تعبئة تلقائية `Fill`)، و[install.php](install.php)، و[config/db.php](config/db.php)، و[start-online.bat](start-online.bat). **لا تنشر النظام للعموم قبل تغييرها وإزالة بطاقة Demo Accounts.**

### 3.4 لقطة إحصائية من قاعدة البيانات الحية (2026-12-29)
| الجدول | عدد السجلات | ملاحظات سريعة |
| :--- | :---: | :--- |
| `users` | `2` | `admin` (`Admin`) و`dr.andi` (`Doctor`) |
| `patients` | `13` | تواريخ التسجيل بين `2026-11-18` و`2026-12-26` |
| `appointments` | `19` | `18` Confirmed، `1` Pending Confirmation (تواريخ `2026-12-10` إلى `2026-12-31`) |
| `treatment_plans` | `9` | `3` لكل برنامج؛ متوسط التقدم: Mental Health `78.3%`، Aftercare `58.3%`، Addiction Treatment `45.0%` |
| `audit_logs` | `49` | سجل التعديلات والعمليات |
| `custom_fields` | `14` | الحقول الافتراضية الأربعة عشر عبر 4 أقسام |
| `flow_history` | `12` | نقاط تاريخ تدفق المرضى للرسم البياني |
| `patient_files` | `8` | `5` صور (`15,319` بايت) + `3` مستندات (`1,970` بايت) |
| `patient_file_chunks` | `8` | جزء واحد لكل ملف حالي (حجم كل ملف < 512 KB) |

**توزيع المرضى الحالي حسب البرنامج والحالة والمخاطر:**
- **Addiction Treatment (4):** `2` Active، `1` Completed، `1` Needs Follow-up
- **Mental Health (6):** `3` Active، `1` Completed، `1` Needs Follow-up، `1` Stable
- **Aftercare (3):** `1` Active، `1` Completed، `1` Stable
- **مستويات الخطورة:** `2` High، `6` Medium، `5` Low

---

## 4. الهيكلة التقنية (Architecture & Codebase Structure)

### 4.1 المعمارية العامة وتدفق البيانات

```mermaid
flowchart LR
  subgraph Client["المتصفح (Frontend)"]
    UI["Views & Bootstrap 5 UI"]
    JS["Vanilla JS Modules (state / api / ui / patients / schedule / reports / fields / charts)"]
    LS["localStorage (Fallback & Sparkline/Theme Prefs)"]
    Chart["Chart.js 4.4.3"]
  end

  subgraph Server["خادم PHP 8 (Backend)"]
    Auth["login.php / logout.php / config/auth.php"]
    Page["index.php & includes/*"]
    API["api.php (JSON + CSV + File Stream)"]
    DBCfg["config/db.php (PDO Singleton)"]
  end

  subgraph Storage["قاعدة البيانات"]
    MySQL[("MySQL / MariaDB: atraxix_rehab (9 tables)")]
  end

  Tunnel["cloudflared Tunnel (اختياري عبر .bat)"]

  Tunnel --> Page
  UI --> JS
  JS --> Chart
  JS -. "وضع Offline الاحتياطي" .-> LS
  JS -- "Fetch + X-CSRF-Token + Session Cookie" --> API
  Page --> Auth
  Page --> DBCfg
  API --> Auth
  API --> DBCfg
  DBCfg --> MySQL
```

### 4.2 التقنيات والمكتبات المستخدمة
- **الواجهة الخلفية:** PHP `8.x` (`strict_types=1`)، `PDO` (`EMULATE_PREPARES = false`)، `finfo` لفحص نوع MIME الحقيقي، جلسات PHP (`HttpOnly`, `SameSite=Lax`).
- **قاعدة البيانات:** MySQL / MariaDB بمحرك `InnoDB` لدعم المفاتيح الأجنبية والحذف المتتالي (`ON DELETE CASCADE`) والمعاملات (`Transactions`).
- **الواجهة الأمامية:** HTML5، CSS3 مخصص ([css/style.css](css/style.css) — 1391 سطرًا بسمة Matte 3D ودعم Light/Dark Mode)، `Vanilla JavaScript` معيارية بدون Bundler.
- **مكتبات CDN:**
  - `Bootstrap 5.3.3` + `Bootstrap Icons 1.11.3`
  - `Chart.js 4.4.3`
  - Google Fonts: `Inter` (وخطوط `DM Sans`، `Newsreader`، `Source Serif 4` في صفحة معاينة الخطوط فقط).

### 4.3 خريطة الملفات والمجلدات

```text
atraxix-devingine-mysql/
├── index.php                    # نقطة الدخول المحمية؛ تركّب الهيكل والصفحات الـ 6
├── login.php                    # صفحة تسجيل الدخول (اسم مستخدم أو اسم كامل + CSRF + bcrypt)
├── logout.php                   # إنهاء الجلسة ومسح الكوكي وإعادة التوجيه للدخول
├── install.php                  # مثبّت تلقائي ينفّذ database.sql ويؤمّن الحسابات الافتراضية
├── api.php                      # واجهة البرمجة الخلفية الكاملة (14 عملية + حماية CSRF وRBAC)
├── database.sql                 # مخطط قاعدة البيانات (9 جداول + 14 حقلًا افتراضيًا)
├── config/
│   ├── db.php                   # إعدادات PDO وإنشاء الحسابات الافتراضية ensureDefaultAdmin()
│   └── auth.php                 # إدارة الجلسات، CSRF، ودوال الصلاحيات (RBAC)
├── includes/
│   ├── head.php                 # الوسوم، Meta CSRF، تحميل الخطوط/CDN، وحقن صلاحيات المستخدم في window
│   ├── sidebar.php              # القائمة الجانبية القابلة للطي والمنزلقة على الجوال + رابط الدعم + تسجيل الخروج
│   ├── topbar.php               # الشريط العلوي العائم: بحث عالمي، حالة DB، الوضع الداكن، الإعدادات، +New Patient
│   ├── modal.php                # نافذة Bootstrap Modal قابلة لإعادة الاستخدام + عنصر Toast
│   ├── footer.php               # تحميل Bootstrap JS وجميع ملفات js/* مع أرقام إصدار لمنع الكاش (?v=...)
│   └── views/
│       ├── dashboard.php        # لوحة المعلومات: 4 بطاقات KPI + رسم التدفق + الفريق + إجراءات سريعة + توزيع البرامج + مواعيد اليوم
│       ├── patients.php         # قائمة المرضى النظيفة + بحث + فلتر البرنامج + فلاتر سريعة قابلة للطي
│       ├── appointments.php     # جدول المواعيد اليومي مع أزرار التنقل بين الأيام
│       ├── treatment.php        # الخطط العلاجية + 4 مؤشرات عليا
│       ├── reports.php          # ملخص الشهر + التقارير الجاهزة + تصدير CSV (للمدير)
│       └── settings.php         # مدير الحقول الديناميكي (للمدير فقط)
├── js/
│   ├── state.js                 # الحالة العامة، الأقسام والحقول الافتراضية، دوال التطبيع العربي، الهروب XSS، الصلاحيات canDo()
│   ├── api.js                   # طبقة الاتصال بـ api.php (Ping/Load/CRUD/Upload/Rename/Delete) + وضع offline
│   ├── ui.js                    # التنقل، الوضع الليلي، Modal، بناء النماذج الديناميكية، وواجهة المرفقات والتسمية قبل الرفع
│   ├── patients.js              # عرض الجداول، البحث العالمي، نافذة تفاصيل المريض ذات الـ 3 تبويبات، الإضافة/التعديل/الحذف/التخريج، إدارة المرفقات
│   ├── schedule.js              # CRUD المواعيد وإكمالها + CRUD الخطط العلاجية وتعديل التقدم +10%
│   ├── reports.js               # نوافذ تقارير الحالات النشطة والتعافي وتصدير CSV (من MySQL أو محليًا)
│   ├── fields.js                # إضافة وتعديل وحذف وإعادة ضبط حقول المرضى الديناميكية
│   ├── charts.js                # حساب KPIs، رسم التدفق (1D/1W/1M/1Y)، والرسوم المصغرة التفاعلية القابلة للسحب (sparkLeaderPlugin)
│   └── main.js                  # تهيئة التطبيق، ربط الأحداث، التجاوب، والاتصال الأولي بـ MySQL
├── css/
│   └── style.css                # نظام التصميم الكامل (متغيرات الألوان Light/Dark، القائمة، الشريط، الجداول، التبويبات، المرفقات، التجاوب)
├── images/
│   └── clinic-logo.png          # شعار المركز الرسمي (PNG ~101 KB)
├── preview_typography.php       # صفحة معاينة خطوط محمية بتسجيل الدخول + شريط تبديل عائم
├── preview_router.php           # موجّه PHP لتشغيل معاينة الخطوط على المنفذ 8086
├── dashboard-theme-preview.html # نموذج HTML مستقل لمعاينة 4 باليتات ألوان
├── presentation.html            # عرض تقديمي HTML تفاعلي للموقع
├── start-online.bat             # تشغيل MySQL + PHP (8085) + نفق cloudflared للموقع الرئيسي
├── start-preview-online.bat     # تشغيل MySQL + PHP (8086) + نفق cloudflared لمعاينة الخطوط
├── README.md                    # ملف وصف مختصر للمستودع
└── DOCUMENTATION.md             # نسخة من هذا التوثيق داخل مجلد المشروع
```

### 4.4 آليات الأمان المعتمدة
1. **المصادقة والجلسات:** كل الصفحات (`index.php`, `preview_typography.php`) محمية بـ `requirePageAuth()` وكل نقاط `api.php` (عدا `ping`) محمية بـ `requireApiAuth()`. كوكيز الجلسة مضبوطة بـ `httponly=true` و`samesite=Lax` مع `session_regenerate_id(true)` عند تسجيل الدخول.
2. **حماية CSRF:** رمز `random_bytes(32)` في `$_SESSION['csrf_token']` يُرسل كحقل مخفي في نموذج الدخول، وترويسة `X-CSRF-Token` في جميع طلبات `POST`، ويُفحص باستخدام `hash_equals()`.
3. **حماية من SQL Injection:** جميع الاستعلامات ذات المدخلات تستخدم `PDO` Prepared Statements مع تعطيل المحاكاة (`ATTR_EMULATE_PREPARES => false`).
4. **حماية من XSS:** دالة `escapeHtml()` في JavaScript و`htmlspecialchars(..., ENT_QUOTES, 'UTF-8')` في PHP لجميع القيم المعروضة.
5. **أمان رفع وعرض الملفات:**
   - فحص نوع MIME الحقيقي عبر `finfo_file()` وليس امتداد الملف فقط (مع معالجة خاصة لملفات `.docx`/`.xlsx` التي تظهر كـ `application/zip`).
   - تحديد الحجم الأقصى بـ `8 MB`.
   - تنظيف أسماء الملفات عبر `$sanitizeAttachmentName()` لمنع محارف التحكم ومحاولة عبور المسارات (`/` و`\`).
   - إرسال ترويسة `X-Content-Type-Options: nosniff` و`Cache-Control: private, max-age=3600` و`Content-Disposition` (مع فرض `attachment` لأنواع الملفات غير الآمنة للعرض المباشر داخل المتصفح).
6. **تطبيق الصلاحيات على الخادم:** يُتحقق من `requireAdminApi()` في الخادم قبل تنفيذ `delete_patient` و`delete_appointment` و`delete_treatment` و`save_fields` و`delete_file` و`export_csv` (حتى لا يمكن تجاوزها بإخفاء الأزرار فقط).

---

## 5. قاعدة البيانات ونموذج البيانات (MySQL Schema)

### 5.1 مخطط العلاقات (ER Diagram)

```mermaid
erDiagram
  users {
    int id PK
    varchar full_name
    varchar role
    varchar email UK
    varchar password_hash
    timestamp created_at
  }

  patients {
    varchar id PK
    varchar name
    varchar initials
    varchar phone
    varchar program
    varchar risk
    varchar status
    varchar last_visit
    varchar email
    varchar emergency
    varchar address
    text visit_reason
    varchar diagnosis
    varchar next_appointment
    varchar substance_used
    varchar current_medications
    text notes
    longtext custom_data
    timestamp created_at
    timestamp updated_at
  }

  appointments {
    varchar id PK
    varchar patient_id FK
    varchar patient_name
    varchar type
    date appt_date
    varchar appt_time
    varchar provider
    varchar status
    text notes
    timestamp created_at
  }

  treatment_plans {
    varchar id PK
    varchar patient_id FK
    varchar patient_name
    varchar program
    varchar start_date
    varchar review_date
    text goals
    text interventions
    tinyint progress
    timestamp created_at
  }

  patient_files {
    int id PK
    varchar patient_id FK
    varchar file_category
    varchar file_name
    varchar mime_type
    int file_size
    varchar uploaded_by
    timestamp created_at
  }

  patient_file_chunks {
    int id PK
    int file_id FK
    int chunk_index
    mediumblob chunk_data
  }

  audit_logs {
    int id PK
    varchar patient_id
    varchar action_name
    varchar detail
    varchar performed_by
    varchar created_at_label
    timestamp created_at
  }

  custom_fields {
    varchar field_key PK
    varchar label
    varchar field_type
    varchar section_id
    varchar placeholder
    text options_json
    tinyint is_required
    tinyint full_width
    int sort_order
  }

  flow_history {
    int id PK
    int patient_count
    timestamp recorded_at
  }

  patients ||--o{ appointments : "has (CASCADE)"
  patients ||--o{ treatment_plans : "has (CASCADE)"
  patients ||--o{ patient_files : "has (CASCADE)"
  patient_files ||--o{ patient_file_chunks : "split into 512KB chunks (CASCADE)"
```

### 5.2 تخزين الحقول الديناميكية (`custom_fields` + `patients.custom_data`)
- **الحقول القياسية (17 عمودًا مفهرسًا):** تُحفظ مباشرة في أعمدة جدول `patients` (`id`, `name`, `initials`, `phone`, `program`, `risk`, `status`, `last_visit`, `email`, `emergency`, `address`, `visit_reason`, `diagnosis`, `next_appointment`, `substance_used`, `current_medications`, `notes`).
- **أي حقل جديد يضيفه المدير** (مثل `dateOfBirth` أو `National ID`): يُحفظ تعريفه في `custom_fields`، وتُحفظ قيمته تلقائيًا بصيغة JSON داخل العمود `patients.custom_data` ثم تُدمج داخل كائن المريض في `rowToPatient()`.

### 5.3 آلية تخزين المرفقات داخل MySQL (Chunking)
- تُحفظ البيانات الوصفية للملف في `patient_files` (`file_category`: `photo` أو `document`).
- يُقطّع محتوى الملف الثنائي إلى شرائح بحجم **`512 KB` (`524,288` بايت)** تُحفظ في `patient_file_chunks` بترتيب `chunk_index` لتجنب حدود `max_allowed_packet` في MySQL.
- الحد الأقصى للملف الواحد: **`8 MB`**.
- **الأنواع المقبولة:**
  - **الصور (`photo`):** `JPG`, `PNG`, `WEBP`, `GIF`.
  - **المستندات (`document`):** `PDF`, `JPG`, `PNG`, `WEBP`, `GIF`, `TXT`, `CSV`, `DOC`, `DOCX`, `XLS`, `XLSX`.
- **العرض المباشر (`inline`):** الصور و`PDF` و`TXT` تُفتح مباشرةً في تبويب جديد؛ باقي الملفات تُنزَّل مباشرةً (`attachment`). عند وجود اسم بدون امتداد، يضيف الخادم الامتداد المناسب تلقائيًا عند التنزيل استنادًا إلى نوع MIME.

---

## 6. مرجع واجهة البرمجة الخلفية (`api.php`)

جميع الطلبات تُوجَّه عبر `api.php?action=<ACTION>`:

| العملية (`action`) | الطريقة | المصادقة | CSRF | صلاحية Admin | الوصف |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `ping` | `GET` | اختياري | — | لا | فحص الاتصال بـ MySQL وإعادة حالة الجلسة والصلاحيات `permissions`. |
| `load` | `GET` | مطلوبة | — | لا | جلب الحالة الكاملة: المرضى، المواعيد، الخطط، آخر 300 سجل تدقيق، الحقول، آخر 30 نقطة تدفق، ومرفقات المرضى (بيانات وصفية فقط). |
| `save_patient` | `POST` | مطلوبة | ✓ | لا | إضافة أو تحديث سجل مريض (`ON DUPLICATE KEY UPDATE`) مع توليد `#SK-XXXXX` والحروف الأولى وحفظ `custom_data`. |
| `delete_patient` | `POST` | مطلوبة | ✓ | **نعم** | حذف سجل المريض (ويحذف مواعيده وخططه ومرفقاته تلقائيًا بـ `CASCADE`). |
| `save_appointment` | `POST` | مطلوبة | ✓ | لا | إضافة أو تحديث موعد. |
| `delete_appointment` | `POST` | مطلوبة | ✓ | **نعم** | حذف موعد. |
| `save_treatment` | `POST` | مطلوبة | ✓ | لا | إضافة أو تحديث خطة علاجية (يُحصر التقدم بين `0` و`100`). |
| `delete_treatment` | `POST` | مطلوبة | ✓ | **نعم** | حذف خطة علاجية. |
| `save_audit` | `POST` | مطلوبة | ✓ | لا | تسجيل حدث جديد في `audit_logs`. |
| `save_fields` | `POST` | مطلوبة | ✓ | **نعم** | استبدال تعريف الحقول في `custom_fields` داخل Transaction. |
| `upload_file` | `POST` (Multipart) | مطلوبة | ✓ | لا | رفع صورة أو مستند مع دعم `fileName` مخصص و`replaceExistingPhoto=1` لاستبدال صورة المريض ذريًا. |
| `get_file` | `GET` | مطلوبة | — | لا | بث محتوى الملف من `patient_file_chunks` (مع `?download=1` لفرض التنزيل). |
| `rename_file` | `POST` | مطلوبة | ✓ | لا | تعديل اسم الملف/المستند في `patient_files`. |
| `delete_file` | `POST` | مطلوبة | ✓ | **نعم** | حذف ملف ومقاطعه من قاعدة البيانات. |
| `record_flow` | `POST` | مطلوبة | ✓ | لا | تسجيل نقطة جديدة لعدد المرضى في `flow_history`. |
| `export_csv` | `GET` | مطلوبة | — | **نعم** | تصدير جميع سجلات المرضى وحقولهم الديناميكية إلى `panti-wisma-ataraxis-patient-records.csv` بترميز UTF-8 مع BOM. |

### تسلسل رفع وتسمية مستند داخل النظام

```mermaid
sequenceDiagram
  actor U as المستخدم (Admin / Doctor)
  participant UI as الواجهة (ui.js / patients.js)
  participant API as api.php
  participant DB as MySQL (atraxix_rehab)

  U->>UI: يضغط Upload Photo أو Add Documents ويختار ملفًا/ملفات
  UI-->>U: يعرض حقل تسمية مباشر (dv-upload-draft) مملوءًا بالاسم الأصلي
  U->>UI: يعدّل الاسم (عربي/إنجليزي) ويضغط Upload أو Enter
  UI->>API: POST ?action=upload_file (FormData + fileName + X-CSRF-Token)
  API->>API: يتحقق من الجلسة وCSRF وMIME والحجم (<= 8MB)
  API->>DB: Transaction: INSERT patient_files + شرائح 512KB في patient_file_chunks
  opt استبدال صورة موجودة
    API->>DB: DELETE الصورة القديمة من patient_files
  end
  DB-->>API: Commit
  API-->>UI: JSON { ok: true, file, replacedPhotoIds }
  UI->>API: POST ?action=save_audit (تسجيل العملية)
  UI-->>U: تحديث المعاينة والعدادات وسجل التعديلات فورًا
```

---

## 7. دليل الاستخدام

### 7.1 التثبيت والتشغيل لأول مرة
1. **تشغيل المتطلبات:** تأكد من تثبيت XAMPP (أو Laragon) مع PHP 8 وMySQL/MariaDB.
2. **ضبط الاتصال (عند الحاجة):** عدّل [config/db.php](config/db.php) أو اضبط متغيرات البيئة `ATRAXIX_DB_*`.
3. **تشغيل الخادم:**
   - **محليًا عبر PowerShell / XAMPP:** شغّل `mysqld.exe` ثم خادم PHP:
     ```powershell
     & "C:\xampp\php\php.exe" -S 127.0.0.1:8085 -t "."
     ```
   - **أونلاين عبر نفق Cloudflare مؤقت:** شغّل [start-online.bat](start-online.bat) (يتطلب `cloudflared.exe` في `%LOCALAPPDATA%\cloudflared\`) وسيطبع لك رابط `https://*.trycloudflare.com`.
4. **تهيئة قاعدة البيانات:** افتح `http://127.0.0.1:8085/install.php` لإنشاء قاعدة `atraxix_rehab` والجداول التسعة والحقول الأربعة عشر والحسابين الافتراضيين.
5. **تسجيل الدخول:** افتح `http://127.0.0.1:8085/` وسجّل الدخول بحساب `admin` أو `dr.andi` (كلمات المرور التجريبية موضّحة في صفحة الدخول [login.php](login.php)).
6. **مؤشر الاتصال في الشريط العلوي:** النقطة الخضراء تعني **`Online: MySQL DB`**؛ النقطة الكهرمانية تعني وضع **`Offline: localStorage`**.

### 7.2 استخدام الأقسام الرئيسية

#### أ) لوحة المعلومات (`Dashboard`)
- **4 بطاقات KPI متدرجة مع رسوم Sparkline تفاعلية:**
  - `Total Patients` (إجمالي المرضى) + المسجلين هذا الشهر.
  - `Today's Sessions` (جلسات اليوم).
  - `Active Cases` (`Active` + `Needs Follow-up`).
  - `Recovery Rate` (`(Completed + Stable) / Total`).
  - *تلميح:* يمكنك **التمرير أو السحب** على الرسم المصغّر داخل كل بطاقة لتثبيت نقطة ومشاهدة قيمتها، ثم **النقر المزدوج** للعودة لآخر نقطة.
- **مؤشر تدفق المرضى (`Patient Flow Index`):** التبديل بين `Daily` (`1D`)، `Weekly` (`1W`)، `Monthly` (`1M`)، `Yearly` (`1Y`).
- **الإجراءات السريعة:** إضافة مريض، حجز موعد، إنشاء خطة علاجية، وتصدير CSV (للمدير فقط).
- **أزرار أعلى الصفحة:** `+ Admission (+1)` لإضافة مريض جديد، و`- Discharge (-1)` لفتح نافذة تخريج مريض مع خيارين: **Mark Completed** (يحفظ السجل ويحدّث نسبة التعافي) أو **Delete Record** (حذف نهائي للمدير فقط).

#### ب) سجلات المرضى (`Patient Records`) والمرفقات
- **عرض القائمة:** يعرض جدولًا مبسّطًا وواضحًا (`Patient`, `Status`, `Action`) مع بحث شامل وفلتر نوع البرنامج وزر `Filters` لإظهار شرائح التصفية السريعة.
- **إضافة مريض جديد (`+ New Patient`):**
  - الأقسام: `Basic Information`، ثم أقسام قابلة للطي (`Contact & Emergency Information`، `Initial Evaluation`، `Addiction History & Medications`).
  - يمكنك إرفاق صورة ومستندات قبل الحفظ — تظهر في قائمة انتظار وتُرفع تلقائيًا إلى MySQL عند الضغط على **Save Patient Data**.
- **نافذة تفاصيل المريض (`View` أو النقر على الصف):** تحتوي 3 تبويبات:
  1. **Details:** جميع الحقول (القياسية والمخصصة) + أزرار `Edit` و`Delete` (للمدير).
  2. **Files:** إدارة صورة المريض والمستندات الخاصة:
     - عند الضغط على **Upload Photo / Change Photo** (أو النقر مباشرة على صورة المريض) أو **Add Documents**، يظهر مربع **تسمية مباشر** قبل الرفع يدعم العربية والإنجليزية (`Enter` للتأكيد والرفع، `Escape` للإلغاء).
     - عند تغيير صورة المريض، تُستبدل الصورة القديمة ذريًا داخل قاعدة البيانات.
     - لكل ملف محفوظ: النقر على الاسم أو زر **Rename** لإعادة التسمية، **View** للفتح، أيقونة التنزيل، و**Delete** (للمدير فقط).
  3. **Edit Log:** سجل التدقيق الكامل الخاص بهذا المريض.

#### ج) المواعيد (`Appointments`)
- عرض مواعيد اليوم المحدد مع أزرار `Previous Day` / `Today` / `Next Day`.
- عند البحث من الشريط العلوي، يعرض نتائج **عبر جميع التواريخ** مع شريط يوضّح عدد النتائج وزر مسح البحث.
- لكل موعد: زر علامة صح ✓ لتحويل الحالة مباشرة إلى `Completed` وتسجيل ذلك في سجل التدقيق، وزر حذف `x` (للمدير فقط).

#### د) الخطط العلاجية (`Treatment Plans`)
- 4 مؤشرات علوية تُحسب لحظيًا: `Active Plans`، `Needs Review`، `Completed This Month`، و`Average Compliance`.
- زر `+10%` لرفع نسبة الالتزام سريعًا، وزر `Edit` لفتح شريط تمرير (`0–100%`) وتعديل الأهداف والتدخلات وتاريخ المراجعة، وزر `Delete` (للمدير فقط).
- تتبدل حالة الخطة تلقائيًا إلى `Completed` عند `100%`، أو `Needs Review` إذا حلّ أو تجاوز تاريخ المراجعة.

#### هـ) التقارير (`Reports`)
- ملخص الشهر الحالي: `Completed Visits` و`New Patients`.
- نافذتا تقارير تفصيلية:
  - **Active Cases Report:** تفصيل الحالات النشطة والمحتاجة متابعة وعالية الخطورة.
  - **Recovery Rates Report:** نسبة التعافي الإجمالية والتفصيل لكل برنامج + تقدم الخطة العلاجية لكل مريض.
- تصدير CSV (للمدير فقط): تصدير الكل من MySQL عبر الخادم، أو تصدير تقرير الحالات النشطة / التعافي مباشرةً من المتصفح.

#### و) الإعدادات ومدير الحقول (`Settings & Fields` — للمدير فقط)
- إضافة حقل جديد وتحديد نوعه (`text`, `number`, `date`, `tel`, `email`, `textarea`, `select`) والقسم ونص التلميح أو الخيارات المفصولة بفاصلة.
- تعديل مسمى أي حقل، أو نقله لقسم آخر، أو تعديل خياراته.
- حذف الحقول الاختيارية (الحقول المطلوبة مثل `name` محمية من الحذف)، أو زر `Reset Default Fields` لإعادة الـ 14 حقلًا الافتراضية.

#### ز) البحث العالمي، الوضع الداكن، والتجاوب
- **الشريط العلوي العائم:** يضم بحثًا منسدلًا مصنّفًا (`Patients`, `Appointments`, `Treatment Plans`, `Form Fields` للمدير) يدعم الفتح بالضغط على `Enter` والإغلاق بـ `Escape`.
- **تبديل المظهر:** زر القمر/الشمس يحفظ التفضيل في `localStorage` (`atraxix_theme`) ويعيد رسم المخططات بألوان مناسبة.
- **الجوال والأجهزة اللوحية:** قائمة جانبية منزلقة مع خلفية معتمة ومنع تمرير الخلفية، وزر بحث منفصل للشاشات الصغيرة.

---

## 8. ملاحظات تقنية وأمنية وتحسينات مقترحة

> **مهم:** النقاط التالية رُصدت مباشرةً أثناء فحص الكود الحالي وهي مهمّة قبل الانتقال من بيئة العرض/التطوير إلى الإنتاج الفعلي.

1. **تشديد الأمان قبل النشر العام (Production):**
   - تغيير كلمات مرور `admin` و`dr.andi` وإزالة بطاقة بيانات الدخول وأزرار `Fill` من [login.php](login.php) وإزالة عرضها في [install.php](install.php) و[start-online.bat](start-online.bat).
   - تفعيل `secure => true` لكوكيز الجلسة عند العمل خلف `HTTPS`، وتعطيل `ensureDefaultAdmin()` من إعادة إنشاء `dr.andi` تلقائيًا في كل زيارة.
   - حذف أو حماية [install.php](install.php) بعد التثبيت الأول.
   - عدم إرجاع رسالة استثناء قاعدة البيانات الخام (`$e->getMessage()`) للمستخدم في [api.php](api.php#L782-L784)؛ يُفضَّل تسجيلها في سجل الخادم وعرض رسالة عامة.
   - ضبط `upload_max_filesize` و`post_max_size` في `php.ini` ليكونا `>= 10M` ليتوافقا مع حد التطبيق (`8 MB`).
2. **تناقضات نصّية بسيطة في الملفات القديمة:**
   - [install.php](install.php#L43) يطبع `"all 7 tables created or verified"` بينما يحتوي `database.sql` فعليًا على **9 جداول**.
   - [start-preview-online.bat](start-preview-online.bat#L42) ما يزال يطبع بيانات الدخول القديمة (`dr.layan@atraxix.local`) بدل `admin` / `dr.andi`.
   - [includes/views/dashboard.php](includes/views/dashboard.php#L84-L111) يعرض بطاقة `Clinical Team` ثابتة تضم 3 أسماء (`Admin`, `Dr. Andi`, `Ms. Noura Salem`) بينما جدول `users` الحي يضم حسابين فقط.
   - [js/state.js](js/state.js#L6) يحتوي ثابتًا قديمًا غير مستخدم (`DB_API = 'http://localhost:4173'`).
3. **فرص تطوير مستقبلية مقترحة:**
   - إضافة شاشة لإدارة المستخدمين (إضافة أطباء، تغيير كلمة المرور، تعطيل حساب) وتحديد صلاحيات دقيقة لكل مستخدم.
   - إضافة النسخ الاحتياطي التلقائي المجدول لقاعدة `atraxix_rehab` (بما فيها `patient_file_chunks`).
   - دعم ترقيم الصفحات (`Pagination`) في `api.php?action=load` عند نمو أعداد المرضى وسجل التدقيق (حاليًا يجلب آخر `300` سجل تدقيق فقط).
   - استبدال `confirm()` الأصلي للمتصفح بنوافذ تأكيد Bootstrap متسقة بصريًا، وإضافة توثيق ثنائي اللغة داخل [README.md](README.md).
