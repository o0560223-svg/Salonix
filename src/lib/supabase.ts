import { createClient } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from '../../utils/supabase/info'

export const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey,
)

export type Lang = 'ar' | 'en'

export interface SalonSettings {
  id: string
  salon_name_ar: string
  salon_name_en: string
  cr_number: string
  tax_status: string
  phone: string
  city_ar: string
  city_en: string
  tax_enabled?: boolean
  tax_rate?: number
}

export interface Customer {
  id: string
  name: string
  phone: string
  email: string
  gender: string
  city_ar: string
  loyalty_points: number
  notes: string
  created_at: string
}

export interface Staff {
  id: string
  name_ar: string
  name_en: string
  role_ar: string
  role_en: string
  phone: string
  commission: number
  active: boolean
  created_at: string
}

export interface Service {
  id: string
  name_ar: string
  name_en: string
  category_ar: string
  category_en: string
  duration: number
  price: number
  active: boolean
}

export interface Automation {
  id: string
  title_ar: string
  title_en: string
  trigger_type: string
  channel: string
  active: boolean
  sent_count: number
}

export interface Invoice {
  id: string
  invoice_number: string
  customer_id: string
  appointment_id?: string
  staff_id?: string
  customer_name: string
  subtotal: number
  discount: number
  vat: number
  total: number
  payment_method: string
  status: string
  outstanding_balance: number
  created_at: string
  updated_at: string
  deleted_at?: string
  cancelled_at?: string
  cancelled_by?: string
  cancellation_reason?: string
  created_by?: string
  updated_by?: string
}

export interface Appointment {
  id: string
  customer_id: string
  staff_id?: string
  service_id: string
  appointment_date: string
  appointment_time: string
  duration_minutes: number
  status: string
  notes?: string
  created_at: string
  updated_at: string
  created_by?: string
  updated_by?: string
}

export interface InvoiceItem {
  id: string
  invoice_id: string
  service_id?: string
  product_id?: string
  item_type: string
  description: string
  quantity: number
  unit_price: number
  discount: number
  tax: number
  total: number
  created_at: string
  created_by?: string
}

export interface Payment {
  id: string
  invoice_id: string
  amount: number
  payment_method: string
  status: string
  notes?: string
  created_at: string
  created_by?: string
}

export interface StaffRevenue {
  id: string
  staff_id: string
  appointment_id?: string
  invoice_id?: string
  service_revenue: number
  commission: number
  revenue_date: string
  created_at: string
}

export interface ServiceProduct {
  id: string
  service_id: string
  product_id: string
  quantity_required: number
  created_at: string
}

export interface AuditLog {
  id: string
  table_name: string
  record_id: string
  action: string
  old_values?: any
  new_values?: any
  user_id?: string
  timestamp: string
  ip_address?: string
  user_agent?: string
}
