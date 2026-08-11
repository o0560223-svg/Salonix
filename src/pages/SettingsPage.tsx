import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang, SalonSettings } from '../lib/supabase'
import Icon from '../components/Icon'
import { Input, Button, Card, Select, Badge, useToast } from '../components/ui'

interface Props {
  lang: Lang
}

const CITIES_AR = ['الرياض', 'جدة', 'الدمام', 'الخبر', 'مكة المكرمة', 'المدينة المنورة', 'أبها', 'تبوك', 'حائل', 'نجران']
const CITIES_EN = ['Riyadh', 'Jeddah', 'Dammam', 'Khobar', 'Makkah', 'Madinah', 'Abha', 'Tabuk', 'Hail', 'Najran']

export default function SettingsPage({ lang }: Props) {
  const { showToast } = useToast()
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'

  const [settings, setSettings] = useState<SalonSettings | null>(null)
  const [activeTab, setActiveTab] = useState<'profile' | 'tax' | 'operations' | 'receipt'>('profile')

  const [form, setForm] = useState({
    salon_name_ar: 'صالون التجميل',
    salon_name_en: 'Beauty Salon',
    cr_number: '1234567890',
    phone: '+966 50 123 4567',
    city_ar: 'الرياض',
    tax_enabled: true,
    tax_rate: 15,
    receipt_footer_ar: 'شكراً لزيارتكم صالونيكس — يسعدنا خدمتك دائماً',
    receipt_footer_en: 'Thank you for visiting Salonix — Always a pleasure',
    opening_time: '10:00',
    closing_time: '22:00',
    brand_color: '#E11D6A',
  })

  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const { data } = await supabase.from('salon_settings').select('*').limit(1).maybeSingle()
        if (data) {
          setSettings(data)
          setForm({
            salon_name_ar: data.salon_name_ar || 'صالون التجميل',
            salon_name_en: data.salon_name_en || 'Beauty Salon',
            cr_number: data.cr_number || '',
            phone: data.phone || '',
            city_ar: data.city_ar || 'الرياض',
            tax_enabled: data.tax_enabled ?? true,
            tax_rate: data.tax_rate ?? 15,
            receipt_footer_ar: (data as any).receipt_footer_ar || 'شكراً لزيارتكم صالونيكس — يسعدنا خدمتك دائماً',
            receipt_footer_en: (data as any).receipt_footer_en || 'Thank you for visiting Salonix',
            opening_time: (data as any).opening_time || '10:00',
            closing_time: (data as any).closing_time || '22:00',
            brand_color: (data as any).brand_color || '#E11D6A',
          })
        }
      } catch (err: any) {
        console.error('Error loading settings:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  async function handleSave() {
    setSaving(true)
    const cityIdx = CITIES_AR.indexOf(form.city_ar)
    const city_en = cityIdx >= 0 ? CITIES_EN[cityIdx] : form.city_ar

    try {
      if (settings) {
        const { error } = await supabase.from('salon_settings').update({ ...form, city_en }).eq('id', settings.id)
        if (error) throw error
      } else {
        const { data, error } = await supabase.from('salon_settings').insert({ ...form, city_en, tax_status: 'under_development' }).select().single()
        if (error) throw error
        if (data) setSettings(data)
      }
      showToast(isRtl ? '✓ تم حفظ إعدادات الصالون بنجاح' : 'Settings saved successfully', 'success')
    } catch (err: any) {
      console.error('Save settings error:', err)
      showToast(err.message || (isRtl ? 'حدث خطأ أثناء حفظ الإعدادات' : 'Error saving settings'), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-2 border-[#E11D6A] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm text-white/50">{isRtl ? 'جارٍ تحميل إعدادات الصالون...' : 'Loading settings...'}</p>
      </div>
    )
  }

  const tabs = [
    { id: 'profile', label: isRtl ? 'معلومات الصالون' : 'Salon Profile', icon: 'settings' },
    { id: 'tax', label: isRtl ? 'الضريبة والفوترة' : 'Tax & Invoicing', icon: 'invoice' },
    { id: 'operations', label: isRtl ? 'العمليات والدوام' : 'Operations & Hours', icon: 'calendar' },
    { id: 'receipt', label: isRtl ? 'تنسيق الفاتورة' : 'Receipt Styling', icon: 'print' },
  ]

  return (
    <div className="space-y-6 max-w-5xl mx-auto" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Hero Salon Profile Banner */}
      <Card className="p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-[#162032] border-white/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#E11D6A]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-2xl text-white shadow-xl shadow-[#E11D6A]/30 shrink-0"
              style={{ background: form.brand_color || '#E11D6A' }}
            >
              {form.salon_name_ar.charAt(0) || 'S'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-white font-bold text-2xl" style={{ fontFamily: 'Playfair Display, serif' }}>
                  {isRtl ? form.salon_name_ar : form.salon_name_en}
                </h1>
                <Badge variant="success" dot className="text-xs">
                  {isRtl ? 'صالون موثق' : 'Verified Salon'}
                </Badge>
              </div>
              <p className="text-xs text-white/50 mt-1" style={{ fontFamily: ff }}>
                {form.city_ar} • {form.phone || 'بدون رقم جوال'} {form.cr_number && `• س.ت: ${form.cr_number}`}
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={handleSave}
            loading={saving}
            icon={<Icon name="check" size={16} />}
            className="shrink-0"
          >
            {isRtl ? 'حفظ التغييرات' : 'Save Changes'}
          </Button>
        </div>
      </Card>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-white/8">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#E11D6A] text-white shadow-lg shadow-[#E11D6A]/30'
                : 'bg-white/4 text-white/60 hover:bg-white/8 hover:text-white border border-white/6'
            }`}
            style={{ fontFamily: ff }}
          >
            <Icon name={tab.icon} size={15} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ── TAB 1: SALON PROFILE & BRANCH ─────────────────────────────────────── */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            <Card className="p-5 space-y-4">
              <h3 className="text-white font-bold text-base border-b border-white/8 pb-3">{isRtl ? 'بيانات المركز الأساسية' : 'General Information'}</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'اسم الصالون (بالعربي) *' : 'Salon Name (Arabic) *'}</label>
                  <Input
                    placeholder="مثال: صالون التجميل والأنشطة"
                    value={form.salon_name_ar}
                    onChange={e => setForm(f => ({ ...f, salon_name_ar: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'اسم الصالون (بالإنجليزي) *' : 'Salon Name (English) *'}</label>
                  <Input
                    placeholder="e.g. Beauty Salon & Spa"
                    value={form.salon_name_en}
                    onChange={e => setForm(f => ({ ...f, salon_name_en: e.target.value }))}
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'المدينة *' : 'City *'}</label>
                  <Select
                    value={form.city_ar}
                    onChange={e => setForm(f => ({ ...f, city_ar: e.target.value }))}
                    options={CITIES_AR.map((c, i) => ({ value: c, label: isRtl ? c : CITIES_EN[i] }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'رقم الهاتف / الجوال *' : 'Phone Number *'}</label>
                  <Input
                    placeholder="+966 5X XXX XXXX"
                    value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="pt-2">
                <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'رقم السجل التجاري (CR) — 10 أرقام' : 'Commercial Registration (CR)'}</label>
                <Input
                  placeholder="1010XXXXXX"
                  value={form.cr_number}
                  onChange={e => setForm(f => ({ ...f, cr_number: e.target.value }))}
                  dir="ltr"
                />
              </div>
            </Card>
          </div>

          {/* Right Live Preview Box */}
          <div>
            <Card className="p-5 sticky top-4 space-y-4 bg-white/4 border border-white/8">
              <h4 className="text-xs font-bold text-white/60 uppercase tracking-wider">{isRtl ? 'معاينة كارت الهوية' : 'Identity Preview'}</h4>
              
              <div className="p-4 rounded-2xl bg-white text-slate-900 shadow-xl space-y-3" style={{ fontFamily: ff }}>
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-base shadow-md"
                    style={{ background: form.brand_color || '#E11D6A' }}
                  >
                    {form.salon_name_ar.charAt(0) || 'S'}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-slate-900">{form.salon_name_ar || 'اسم الصالون'}</div>
                    <div className="text-[11px] text-slate-500">{form.salon_name_en || 'Salon Name'}</div>
                  </div>
                </div>
                <div className="border-t border-slate-200 pt-2 space-y-1 text-xs text-slate-600">
                  <div>📍 {form.city_ar}</div>
                  <div>📞 {form.phone || '05XXXXXXXX'}</div>
                  {form.cr_number && <div>📜 س.ت: {form.cr_number}</div>}
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ── TAB 2: TAX & INVOICING ────────────────────────────────────────────── */}
      {activeTab === 'tax' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            <Card className="p-5 space-y-5">
              <h3 className="text-white font-bold text-base border-b border-white/8 pb-3">{isRtl ? 'سياسة ضريبة القيمة المضافة' : 'VAT Tax Policy'}</h3>

              {/* Toggle switch */}
              <div className="p-4 rounded-2xl bg-white/4 border border-white/8 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-white">{isRtl ? 'تفعيل تطبيق الضريبة على الفواتير' : 'Enable VAT on Invoices'}</div>
                  <div className="text-xs text-white/50">{isRtl ? 'عند التفعيل، سيتم احتساب الضريبة تلقائياً بالفواتير' : 'Tax will be computed automatically'}</div>
                </div>

                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, tax_enabled: !f.tax_enabled }))}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    form.tax_enabled ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'bg-white/10 text-white/40'
                  }`}
                >
                  {form.tax_enabled ? (isRtl ? 'مفعلة ✅' : 'Enabled ✅') : (isRtl ? 'معطلة ❌' : 'Disabled ❌')}
                </button>
              </div>

              {form.tax_enabled && (
                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'نسبة ضريبة القيمة المضافة المعتمدة (%)' : 'VAT Percentage (%)'}</label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={form.tax_rate}
                    onChange={e => setForm(f => ({ ...f, tax_rate: parseFloat(e.target.value) || 0 }))}
                    dir="ltr"
                  />
                  <p className="text-[11px] text-white/40 mt-1">{isRtl ? 'النسبة الرسمية المعيارية بالمملكة العربية السعودية هي 15%' : 'Standard Saudi VAT rate is 15%'}</p>
                </div>
              )}

              {/* Saudi Compliance Badge */}
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3">
                <span className="text-2xl">🇸🇦</span>
                <div>
                  <div className="text-xs font-bold text-emerald-400">{isRtl ? 'نظام الفوترة متوافق مع متطلبات السوق السعودي' : 'Saudi Market Compliant'}</div>
                  <div className="text-[11px] text-white/50">{isRtl ? 'العملة المعتمدة: الريال السعودي (ر.س SAR)' : 'Currency: Saudi Riyals (SAR)'}</div>
                </div>
              </div>

              {/* ZATCA Info Banner */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3">
                <Icon name="warning" size={20} color="#FBBF24" className="shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-amber-400">{isRtl ? 'ربط هيئة الزكاة والضريبة والجمارك (ZATCA)' : 'ZATCA E-Invoicing Status'}</div>
                  <div className="text-[11px] text-white/60 mt-0.5">{isRtl ? 'يتم إعداد الفواتير الضريبية المبسطة ودعم الـ QR Code المعتمد في جميع الفواتير الصادرة.' : 'Simplified Tax Invoices with ZATCA compliant QR code preview supported.'}</div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ── TAB 3: OPERATIONS & HOURS ───────────────────────────────────────── */}
      {activeTab === 'operations' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            <Card className="p-5 space-y-4">
              <h3 className="text-white font-bold text-base border-b border-white/8 pb-3">{isRtl ? 'أوقات العمل والدوام الرسمي' : 'Opening Hours'}</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'وقت الافتتاح' : 'Opening Time'}</label>
                  <Input
                    type="time"
                    value={form.opening_time}
                    onChange={e => setForm(f => ({ ...f, opening_time: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'وقت الإغلاق' : 'Closing Time'}</label>
                  <Input
                    type="time"
                    value={form.closing_time}
                    onChange={e => setForm(f => ({ ...f, closing_time: e.target.value }))}
                  />
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ── TAB 4: RECEIPT STYLING & BRANDING ─────────────────────────────────── */}
      {activeTab === 'receipt' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            <Card className="p-5 space-y-4">
              <h3 className="text-white font-bold text-base border-b border-white/8 pb-3">{isRtl ? 'تنسيق الفاتورة الحرارية والشعار' : 'Receipt Styling & Branding'}</h3>

              {/* Brand color selector */}
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-2">{isRtl ? 'اللون المميز للعلامة التجارية' : 'Brand Accent Color'}</label>
                <div className="flex items-center gap-3">
                  {[
                    { color: '#E11D6A', label: 'Salonix Rose' },
                    { color: '#D97706', label: 'Royal Gold' },
                    { color: '#059669', label: 'Emerald' },
                    { color: '#7C3AED', label: 'Purple' },
                    { color: '#2563EB', label: 'Sapphire' },
                  ].map(c => (
                    <button
                      key={c.color}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, brand_color: c.color }))}
                      className={`w-9 h-9 rounded-xl border-2 transition-all flex items-center justify-center ${
                        form.brand_color === c.color ? 'border-white scale-110 shadow-lg' : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                      style={{ background: c.color }}
                    >
                      {form.brand_color === c.color && <span className="text-white text-xs font-bold">✓</span>}
                    </button>
                  ))}
                </div>
              </div>

              {/* Receipt Footer Message */}
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'عبارة الشكر بالتذييل (عربي)' : 'Receipt Footer Message (Arabic)'}</label>
                <Input
                  value={form.receipt_footer_ar}
                  onChange={e => setForm(f => ({ ...f, receipt_footer_ar: e.target.value }))}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'عبارة الشكر بالتذييل (إنجليزي)' : 'Receipt Footer Message (English)'}</label>
                <Input
                  value={form.receipt_footer_en}
                  onChange={e => setForm(f => ({ ...f, receipt_footer_en: e.target.value }))}
                  dir="ltr"
                />
              </div>
            </Card>
          </div>

          {/* Right Thermal Receipt Live Preview */}
          <div>
            <Card className="p-4 bg-white/4 border border-white/8 space-y-3">
              <h4 className="text-xs font-bold text-white/60 uppercase tracking-wider">{isRtl ? 'معاينة أسفل الفاتورة' : 'Receipt Footer Preview'}</h4>
              <div className="p-4 rounded-2xl bg-white text-slate-900 text-center text-xs space-y-2" style={{ fontFamily: ff }}>
                <div className="w-8 h-8 rounded-lg text-white font-bold text-sm mx-auto flex items-center justify-center" style={{ background: form.brand_color || '#E11D6A' }}>
                  S
                </div>
                <div className="font-bold text-slate-900">{form.salon_name_ar}</div>
                <div className="border-t border-dashed border-slate-300 pt-2 text-[11px] text-slate-600">
                  {form.receipt_footer_ar}
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
