# 📐 Salonix — وثيقة الشرح الكامل والمواصفات لإعادة البناء (Figma & Supabase)

> **إعداد:** دليل التوثيق المرجعي الشامل لإعادة تصميم واجهات منصة Salonix على Figma بأسلوب إبداعي فاخر وربطها بقاعدة بيانات Supabase الحقيقية بمتطلبات السوق السعودي وبدون أي بيانات وهمية.

---

## 🌟 1. نظرة عامة ورؤية منصة Salonix

منصة **Salonix (سالتونيكس)** هي منصة سحابية متكاملة (SaaS) لإدارة مراكز التجميل والصالونات النسائية والرجالية والمشاطب في المملكة العربية السعودية ودول الخليج.

### 🎯 المبادئ والاشتراطات الأساسية للنظام:
1. **دعم كامل ثنائي اللغة (Bilingual Support - Arabic RTL & English LTR):**
   - واجهة كاملة باللغة العربية مع اتجاه من اليمين إلى اليسار (RTL).
   - واجهة كاملة باللغة الإنجليزية مع اتجاه من اليسار إلى اليمين (LTR).
   - توفير مفتاح تحويل سريع بين اللغتين (`AR` / `EN`) في أعلى جميع الشاشات.
   - دعم أسماء مدمجة باللغتين لكافة الخدمات، الموظفات، والمنتجات (`name_ar` / `name_en`).
2. **وضع الضريبة وهيئة الزكاة والضريبة والجمارك (Tax & ZATCA Status):**
   - خيار الضريبة (VAT) والربط المباشر مع ZATCA موصوفان بوضوح داخل الواجهات والنظام كـ **"قيد التطوير" (Under Development ⏳)**.
3. **متطلبات السوق السعودي (Saudi Market Compliance):**
   - **السجل التجاري (Commercial Registration CR):** تسجيل ورسم رقم السجل التجاري المكون من 10 أرقام على الفواتير وملف الصالون.
   - **الرقم الضريبي التقديري (VAT ID):** حقل موثق في ملف الصالون مقترن بـ "قيد التطوير ⏳".
   - **تنسيق أرقام الجوال السعودية:** التحقق المباشر وقبول أرقام الجوال بالصيغة السعودية (`+966 5X XXX XXXX` أو `05XXXXXXXX`).
   - **العملة المحلية:** اعتماد الريال السعودي `ر.س` في الواجهة العربية و`SAR` في الواجهة الإنجليزية.
   - **نطاق الخدمات:** الاقتصار التام على الخدمات داخل الصالون فقط (In-Salon Services).
4. **إلغاء خيار "التجربة المجانية" (No Free Trial):**
   - تم إلغاء جميع روابط وميزات التجربة المجانية من الموقع والتطبيقات.
   - الاعتماد على نموذج **"طلب عرض سعر" (Request Demo / Contact Sales)** للتواصل المباشر مع مبيعات المنصة.
5. **نظام الفواتير المالي المتقدم والابتكاري (Advanced Financial Invoicing):**
   - تركيز كامل على الحسابات العامة، التقارير المالية الإجمالية (اليومية والشهرية)، متابعة المبالغ الملغاة/المستردة، وربط طرق الدفع المتنوعة (كاش، شبكة، STC Pay، تاب كارد، تابـي).
6. **بيانات حقيقية ونظيفة (Clean Data Architecture):**
   - عدم استخدام أي بيانات وهمية (No Dummy Data). تم تصميم الجداول والواجهات لتقبل البيانات الحقيقية فقط عند قيام المستخدِم بإدخالها.

---

## 🔐 2. مواصفات صفحة تسجيل الدخول الإبداعية (Split-Screen Login Page Blueprint)

تم تصميم **صفحة تسجيل الدخول (`/auth/sign-in`)** بأسلوب إبداعي مقسّم (Split-Screen Layout) يجمع بين جمالية الهوية البصرية وسهولة الاستخدام:

```
+------------------------------------------+------------------------------------------+
|            الجانب البصري (Brand)            |           نموذج تسجيل الدخول (Form)         |
|                                          |                                          |
|  [صورة خلفية فاخرة لمركز تجميل معتمة]     |   - شعار Salonix والترحيب                 |
|  [بطاقة زجاجية Glassmorphism متحركة]      |   - البريد الإلكتروني / رقم الجوال          |
|  - "إحصائيات الإيرادات الحية +38%"      |   - كلمة المرور (مع زر إظهار/إخفاء)        |
|  - "142 حجز اليوم بنجاح"                 |   - رابط "نسيت كلمة المرور؟"             |
|  - "تذكيرات الواتساب تعمل بنجاح 💬"      |   - زر "تسجيل الدخول" (مع أنيميشن التحميل)  |
|                                          |   - رابط "إنشاء حساب صالون جديد"          |
+------------------------------------------+------------------------------------------+
```

### 🛠️ تفاصيل الهيكلية والربط البرمجي لصفحة الدخول:
* **التكامل مع Supabase Auth:** الربط المباشر مع `supabase.auth.signInWithPassword()`.
* **التحقق من البيانات (Client Validation):** التحقق من صحة صيغة البريد وكلمة المرور عبر Zod & React Hook Form.
* **التحويل بعد الدخول (Protected Routes Redirect):** تحويل مدير الصالون تلقائياً إلى لوحة التحكم (`/app`) بعد نجاح المصادقة.
* **صفحة نسيان كلمة المرور (`/auth/forgot-password`):** نموذج لإرسال رابط إعادة التعيين عبر البريد الإلكتروني.

---

## ⚡ 3. قسم ونظام الأتمتة الذكية (WhatsApp Automation Engine)

يوفر الموقع محرك أتمتة مخصص لصالونات التجميل يركز على تيسير العمليات عبر **الواتساب (WhatsApp Direct Messaging)**:

### 🎯 القواعد الأساسية المعتمدة في الأتمتة:
1. **أتمتة تذكيرات المواعيد (Appointment Reminder Automation):**
   - **المُحفّز (Trigger):** اقتراب موعد الحجز بـ 3 ساعات.
   - **الإجراء (Action):** فتح / إرسال رسالة واتساب تلقائية موجهة للعميل تتضمن: (اسم العميل، اسم الخدمة، الموظفة، الوقت، ورابط موقع الصالون).
2. **أتمتة الفواتير الرقمية (Digital WhatsApp Receipt Sharing):**
   - **المُحفّز (Trigger):** إتمام عملية الدفع في نقطة البيع (POS Checkout).
   - **الإجراء (Action):** توليد رابط فاتورة رقمية وإرسال نص الواتساب الجاهز للعميلة فوراً بنقرة زر واحدة.
3. **لوحة التحكم بالقواعد (Rule Status Toggle):**
   - تفعيل أو إيقاف أي قاعدة أتمتة بزر مفتاحي حقيقي (`Active` / `Paused`) مع إظهار إحصائيات الرسائل المرسلة ونسبة الاستجابة.

---

## 👥 4. آلية ونموذج "إضافة عميل جديد" (Customer Creation Workflow)

يوفر النظام **نموذج إضافة عميل شامل وسريع** متاحاً في موقعين رئيسيين:
1. **داخل شاشة نقطة البيع (POS Quick Add Customer):** لإضافة العميلة فوراً أثناء إنشاء الفاتورة.
2. **داخل صفحة إدارة العملاء (CRM Full Add Customer):** لإضافة وتسجيل ملف العميلة الكامل.

### 📝 حقول بيانات العميل المعتمدة (Customer Fields Schema):
* **الاسم الكامل (Full Name):** حقل إجباري.
* **رقم الجوال السعودي (Phone Number):** حقل إجباري بالصيغة السعودية `+966 5X XXX XXXX`.
* **المدينة (City):** قائمة منسدلة بأهم مدن المملكة (الرياض، جدة، الدمام، الخبر، مكة المكرمة، المدينة المنورة...).
* **البريد الإلكتروني (Email):** حقل اختياري للتواصل وإرسال التقارير.
* **الجنس (Gender):** أنثى (افتراضي) / ذكر.
* **ملاحظات العناية والتفضيلات (Care Notes & Preferences):** ملاحظات نوع الشعر، نوع البشرة، الحساسيات، أو الموظفة المفضلة.
* **محفظة الولاء (Loyalty Points Wallet):** يتم تفعيل حساب نقاط الولاء فوراً مع إنشاء العميل لرصد الزيارات والمشتريات.

---

## 🎨 5. دليل ومواصفات واجهات Figma الإبداعية (UI/UX Blueprint)

### أ. الصفحة التعريفية وتسويق المنصة (Marketing & Landing Page)
* **الهيدر العلوي (Header):**
  * شعار المنصة (Salonix Logo).
  * روابط التنقّل: (المميزات | نظام الفواتير | الأتمتة | الأسئلة الشائعة).
  * محول اللغة ثنائي الاتجاه (`العربية RTL` / `English LTR`).
  * زر إجراء رئيسي (CTA): **"طلب عرض سعر" (Request Demo)**.
  * زر **"تسجيل الدخول" (Sign In)** للانتقال إلى شاشة الدخول.
* **قسم البداية (Hero Section):**
  * عنوان رئيسي جذاب يبرز الإدارة المالية والحجوزات الاحترافية في المملكة العربية السعودية.
  * زر **"طلب عرض سعر"** وزر **"تسجيل الدخول"**.
  * بطاقة توضيحية لنسبة زيادة الإيرادات وعرض سريع لتقرير اليوم بالريال السعودي (ر.س / SAR).
* **قسم الأتمتة والمميزات (Automations & Features Grid):**
  * عرض محرك أتمتة رسائل الواتساب، التقويم الذكي، الفواتير المالية العامة، نموذج إضافة العملاء الشامل.
* **تذييل الصفحة (Footer):**
  * روابط الصفحات، سياسة الخصوصية، معلومات التواصل، وشارة "متوافق مع متطلبات السوق السعودي ورقم السجل التجاري".

---

### ب. لوحة التحكم وإدارة الصالون (App Workspace & Dashboard)

#### 1. الهيدر العلوي والقائمة الجانبية (App Shell & Navigation):
* **الهيدر (App Topbar):**
  * مفتاح اختيار الفرع (Branch Switcher) للتنقل بين الفروع المختلفة.
  * محول اللغة المباشر (`عربي RTL` / `English LTR`).
  * محول المظهر (الوضع الداكن Dark Mode / الوضع الفاتح Light Mode).
  * شارة تفاصيل الصالون: (اسم الصالون | رقم السجل التجاري | `الضريبة و ZATCA: قيد التطوير ⏳`).
* **القائمة الجانبية (Sidebar Navigation):**
  1. 📊 **الرئيسية (Dashboard):** المبيعات الحالية بالريال السعودي، المواعيد، الإيرادات.
  2. 📅 **التقويم (Calendar):** جدول المواعيد التفاعلي للخدمات داخل الصالون.
  3. 🛒 **نقطة البيع (POS):** الكاشير السريع مع زر **"إضافة عميل جديد"**.
  4. 💳 **الفواتير والحسابات (Financial Invoicing):** السجل المالي والتقارير العامة (`الضريبة قيد التطوير ⏳`).
  5. 👥 **إدارة العملاء (CRM & Loyalty):** سجل العميلات وزر إضافة عميل مخصص.
  6. ⚡ **الأتمتة (Automations):** إدارة قواعد تذكيرات الواتساب ورابط الفاتورة الرقمية.
  7. 💇‍♀️ **الموظفون والعمولات (Staff & Commissions):** إدارة الفريق ونسب المبيعات.
  8. 📦 **الخدمات والمخزون (Services & Inventory):** قائمة خدمات الصالون والمنتجات.
  9. ⚙️ **الإعدادات (Settings):** بيانات الصالون، رقم السجل التجاري، شارة الضريبة قيد التطوير.

---

## 🗄️ 6. هيكلية قاعدة بيانات Supabase الحقيقية (Clean Supabase Schema)

كود SQL المتكامل والجاهز للتنفيذ في **Supabase SQL Editor** لمواصفات النوافذ والأتمتة والدخول بدون بيانات وهمية:

```sql
-- ===================================================================
-- Salonix Supabase Database Schema (Clean Setup - Zero Mock Data)
-- Saudi Market Compliant, Bilingual, Automations & Clean Setup
-- ===================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Salon / Organization Settings Table
CREATE TABLE IF NOT EXISTS public.salon_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    salon_name_ar TEXT NOT NULL DEFAULT 'صالون التجميل',
    salon_name_en TEXT NOT NULL DEFAULT 'Beauty Salon',
    cr_number TEXT NOT NULL DEFAULT '', -- رقم السجل التجاري
    tax_status TEXT NOT NULL DEFAULT 'under_development', -- خيار الضريبة: قيد التطوير
    phone TEXT NOT NULL DEFAULT '',
    city_ar TEXT NOT NULL DEFAULT 'الرياض',
    city_en TEXT NOT NULL DEFAULT 'Riyadh',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Services Table
CREATE TABLE IF NOT EXISTS public.services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    category_ar TEXT NOT NULL,
    category_en TEXT NOT NULL,
    duration INTEGER NOT NULL DEFAULT 30,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Staff Table
CREATE TABLE IF NOT EXISTS public.staff (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    role_ar TEXT NOT NULL,
    role_en TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    commission INTEGER NOT NULL DEFAULT 20,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Customers Table
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL, -- رقم الجوال (+966)
    email TEXT DEFAULT '',
    gender TEXT NOT NULL DEFAULT 'female',
    city_ar TEXT NOT NULL DEFAULT 'الرياض',
    loyalty_points INTEGER NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Automations Table (جدول أتمتة رسائل الواتساب)
CREATE TABLE IF NOT EXISTS public.automations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title_ar TEXT NOT NULL,
    title_en TEXT NOT NULL,
    trigger_type TEXT NOT NULL CHECK (trigger_type IN ('appointment_reminder', 'pos_invoice_receipt')),
    channel TEXT NOT NULL DEFAULT 'whatsapp',
    active BOOLEAN DEFAULT true,
    sent_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. Invoices Table
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number TEXT NOT NULL UNIQUE,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    customer_name TEXT DEFAULT 'عميل عابر',
    subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    vat NUMERIC(10, 2) NOT NULL DEFAULT 0.00, -- خيار الضريبة: قيد التطوير
    total NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    payment_method TEXT NOT NULL DEFAULT 'card' CHECK (payment_method IN ('cash', 'card', 'stcpay', 'tabby', 'transfer')),
    status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'cancelled', 'refunded')),
    tax_status TEXT NOT NULL DEFAULT 'under_development',
    zatca_status TEXT NOT NULL DEFAULT 'under_development',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. Enable Row Level Security (RLS) for all tables
ALTER TABLE public.salon_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

-- 9. RLS Policies for Public Access
CREATE POLICY "Allow full access on salon_settings" ON public.salon_settings FOR ALL USING (true);
CREATE POLICY "Allow full access on services" ON public.services FOR ALL USING (true);
CREATE POLICY "Allow full access on staff" ON public.staff FOR ALL USING (true);
CREATE POLICY "Allow full access on customers" ON public.customers FOR ALL USING (true);
CREATE POLICY "Allow full access on automations" ON public.automations FOR ALL USING (true);
CREATE POLICY "Allow full access on invoices" ON public.invoices FOR ALL USING (true);
```

---

## 📑 7. ملخص التوجيهات والتصميم الإبداعي لبناء Figma

1. **التصميم البصري الإبداعي (Creative Glassmorphism Style):**
   - استخدم أسلوب التصميم الفاخر بنظام الألوان (`Deep Rose #E11D6A` + `Dark Slate #0F172A` + `Glass Soft White`).
   - صمم صفحة تسجيل دخول مقسمة (Split-Screen) تحوي بطاقات إحصائيات متحركة.
   - صمم شاشة الأتمتة مع إظهار بطاقات الواتساب وإرسال التذكيرات الفورية.
   - ضع شارة **"الضريبة و ZATCA: قيد التطوير ⏳"** بشكل أنيق في شاشة الفواتير والإعدادات.
2. **التنفيذ في Supabase:**
   - نفذ كود SQL أعلاه مباشرة في Supabase SQL Editor بدون إدخال أي بيانات وهمية.
