import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-fbdd3e63/health", (c) => {
  return c.json({ status: "ok" });
});

// Schema setup endpoint
app.post("/make-server-fbdd3e63/setup-schema", async (c) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    const sql = `
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
      CREATE TABLE IF NOT EXISTS public.salon_settings (id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), salon_name_ar TEXT NOT NULL DEFAULT 'صالون التجميل', salon_name_en TEXT NOT NULL DEFAULT 'Beauty Salon', cr_number TEXT NOT NULL DEFAULT '', tax_status TEXT NOT NULL DEFAULT 'under_development', phone TEXT NOT NULL DEFAULT '', city_ar TEXT NOT NULL DEFAULT 'الرياض', city_en TEXT NOT NULL DEFAULT 'Riyadh', created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL);
      CREATE TABLE IF NOT EXISTS public.services (id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name_ar TEXT NOT NULL, name_en TEXT NOT NULL, category_ar TEXT NOT NULL, category_en TEXT NOT NULL, duration INTEGER NOT NULL DEFAULT 30, price NUMERIC(10,2) NOT NULL DEFAULT 0, active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL);
      CREATE TABLE IF NOT EXISTS public.staff (id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name_ar TEXT NOT NULL, name_en TEXT NOT NULL, role_ar TEXT NOT NULL, role_en TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', commission INTEGER NOT NULL DEFAULT 20, active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL);
      CREATE TABLE IF NOT EXISTS public.customers (id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT DEFAULT '', gender TEXT NOT NULL DEFAULT 'female', city_ar TEXT NOT NULL DEFAULT 'الرياض', loyalty_points INTEGER NOT NULL DEFAULT 0, notes TEXT DEFAULT '', created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL);
      CREATE TABLE IF NOT EXISTS public.automations (id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), title_ar TEXT NOT NULL, title_en TEXT NOT NULL, trigger_type TEXT NOT NULL, channel TEXT NOT NULL DEFAULT 'whatsapp', active BOOLEAN DEFAULT true, sent_count INTEGER DEFAULT 0, created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL);
      CREATE TABLE IF NOT EXISTS public.invoices (id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), invoice_number TEXT NOT NULL UNIQUE, customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL, customer_name TEXT DEFAULT 'عميل عابر', subtotal NUMERIC(10,2) NOT NULL DEFAULT 0, vat NUMERIC(10,2) NOT NULL DEFAULT 0, total NUMERIC(10,2) NOT NULL DEFAULT 0, payment_method TEXT NOT NULL DEFAULT 'card', status TEXT NOT NULL DEFAULT 'paid', tax_status TEXT NOT NULL DEFAULT 'under_development', zatca_status TEXT NOT NULL DEFAULT 'under_development', created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL);
      CREATE TABLE IF NOT EXISTS public.inventory (id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name_ar TEXT NOT NULL, name_en TEXT NOT NULL, category_ar TEXT NOT NULL DEFAULT 'عام', category_en TEXT NOT NULL DEFAULT 'General', unit_ar TEXT NOT NULL DEFAULT 'قطعة', unit_en TEXT NOT NULL DEFAULT 'Unit', quantity NUMERIC(10,2) NOT NULL DEFAULT 0, min_quantity NUMERIC(10,2) NOT NULL DEFAULT 5, cost_price NUMERIC(10,2) DEFAULT 0, sell_price NUMERIC(10,2) DEFAULT 0, active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ DEFAULT timezone('utc', now()) NOT NULL);
      ALTER TABLE public.salon_settings ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.automations ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='salon_settings' AND policyname='salonix_all') THEN CREATE POLICY salonix_all ON public.salon_settings FOR ALL USING (true) WITH CHECK (true); END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='services' AND policyname='salonix_all') THEN CREATE POLICY salonix_all ON public.services FOR ALL USING (true) WITH CHECK (true); END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='staff' AND policyname='salonix_all') THEN CREATE POLICY salonix_all ON public.staff FOR ALL USING (true) WITH CHECK (true); END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='customers' AND policyname='salonix_all') THEN CREATE POLICY salonix_all ON public.customers FOR ALL USING (true) WITH CHECK (true); END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='automations' AND policyname='salonix_all') THEN CREATE POLICY salonix_all ON public.automations FOR ALL USING (true) WITH CHECK (true); END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='invoices' AND policyname='salonix_all') THEN CREATE POLICY salonix_all ON public.invoices FOR ALL USING (true) WITH CHECK (true); END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='inventory' AND policyname='salonix_all') THEN CREATE POLICY salonix_all ON public.inventory FOR ALL USING (true) WITH CHECK (true); END IF;
      END $$;
    `
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${serviceKey}`, 'apikey': serviceKey },
      body: JSON.stringify({ sql }),
    })
    if (!res.ok) {
      const err = await res.text()
      return c.json({ ok: false, error: err }, 500)
    }
    return c.json({ ok: true })
  } catch (e: any) {
    return c.json({ ok: false, error: e.message }, 500)
  }
});

Deno.serve(app.fetch);