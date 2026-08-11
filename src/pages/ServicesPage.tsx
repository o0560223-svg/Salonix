import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang, Service } from '../lib/supabase'
import { Input, Button } from '../components/ui'

interface Props { lang: Lang }

export default function ServicesPage({ lang }: Props) {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name_ar: '', name_en: '', category_ar: '', category_en: '', duration: '30', price: '' })
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'

  async function load() {
    const { data } = await supabase.from('services').select('*').order('created_at', { ascending: false })
    setServices(data ?? [])
    setLoading(false)
  }

  async function toggleActive(id: string, current: boolean) {
    await supabase.from('services').update({ active: !current }).eq('id', id)
    setServices(prev => prev.map(s => s.id === id ? { ...s, active: !current } : s))
  }

  async function addService() {
    if (!form.name_ar && !form.name_en) return
    setSaving(true)
    await supabase.from('services').insert({
      name_ar: form.name_ar || form.name_en,
      name_en: form.name_en || form.name_ar,
      category_ar: form.category_ar || form.category_en || (isRtl ? 'عام' : 'General'),
      category_en: form.category_en || form.category_ar || 'General',
      duration: parseInt(form.duration) || 30,
      price: parseFloat(form.price) || 0,
      active: true,
    })
    setSaving(false)
    setShowAdd(false)
    setForm({ name_ar: '', name_en: '', category_ar: '', category_en: '', duration: '30', price: '' })
    load()
  }

  useEffect(() => { load() }, [])

  const categories = [...new Set(services.map(s => isRtl ? s.category_ar : s.category_en))]

  return (
    <div className="p-6 space-y-5" dir={isRtl ? 'rtl' : 'ltr'}>
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.1)' }} dir={isRtl ? 'rtl' : 'ltr'}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-white font-semibold" style={{ fontFamily: 'Playfair Display, serif', fontSize: 18 }}>
                {isRtl ? 'إضافة خدمة' : 'Add Service'}
              </h2>
              <button onClick={() => setShowAdd(false)} style={{ color: 'rgba(255,255,255,0.4)' }}>✕</button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: isRtl ? 'اسم الخدمة (عربي)' : 'Service (Arabic)', field: 'name_ar', ph: 'قص شعر', fnt: 'Noto Sans Arabic, sans-serif' },
                  { label: isRtl ? 'اسم الخدمة (إنجليزي)' : 'Service (English)', field: 'name_en', ph: 'Haircut', fnt: 'Outfit, sans-serif' },
                  { label: isRtl ? 'الفئة (عربي)' : 'Category (Arabic)', field: 'category_ar', ph: 'شعر', fnt: 'Noto Sans Arabic, sans-serif' },
                  { label: isRtl ? 'الفئة (إنجليزي)' : 'Category (English)', field: 'category_en', ph: 'Hair', fnt: 'Outfit, sans-serif' },
                ].map(({ label, field, ph, fnt }) => (
                  <div key={field}>
                    <label className="block mb-1.5 text-xs font-medium" style={{ color: 'rgba(255,255,255,0.55)', fontFamily: ff }}>{label}</label>
                    <Input placeholder={ph} value={(form as any)[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} style={{ fontFamily: fnt }} />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1.5 text-xs font-medium" style={{ color: 'rgba(255,255,255,0.55)', fontFamily: ff }}>{isRtl ? 'المدة (دقيقة)' : 'Duration (min)'}</label>
                  <input type="number" className="input-field w-full rounded-xl px-4 py-3 text-white text-sm" value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} dir="ltr" style={{ fontFamily: 'Outfit, sans-serif' }} />
                </div>
                <div>
                  <label className="block mb-1.5 text-xs font-medium" style={{ color: 'rgba(255,255,255,0.55)', fontFamily: ff }}>{isRtl ? `السعر (${cur})` : `Price (${cur})`}</label>
                  <input type="number" className="input-field w-full rounded-xl px-4 py-3 text-white text-sm" placeholder="0.00" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} dir="ltr" style={{ fontFamily: 'Outfit, sans-serif' }} />
                </div>
              </div>
              <Button onClick={addService} disabled={saving} className="w-full" style={{ fontFamily: ff }}>
                {saving ? <><svg className="animate-spin" width="14" height="14" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.3)" strokeWidth="3" /><path d="M22 12a10 10 0 01-10 10" stroke="white" strokeWidth="3" strokeLinecap="round" /></svg>{isRtl ? 'جارٍ الحفظ...' : 'Saving...'}</> : (isRtl ? '+ إضافة الخدمة' : '+ Add Service')}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white font-bold text-xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'الخدمات' : 'Services'}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>
            {services.length} {isRtl ? 'خدمة مسجلة' : 'registered services'}
          </p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-rose px-5 py-2.5 rounded-xl text-white text-sm font-semibold flex items-center gap-2" style={{ fontFamily: ff }}>
          <span>+</span> {isRtl ? 'إضافة خدمة' : 'Add Service'}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 rounded-full border-2 animate-spin" style={{ borderColor: '#E11D6A', borderTopColor: 'transparent' }} />
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-2xl py-16 text-center" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="text-5xl mb-4">📦</div>
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.35)', fontFamily: ff }}>
            {isRtl ? 'لا توجد خدمات بعد' : 'No services yet'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {categories.map(cat => {
            const catServices = services.filter(s => (isRtl ? s.category_ar : s.category_en) === cat)
            return (
              <div key={cat}>
                <h3 className="text-xs font-semibold mb-3 uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'Outfit, sans-serif' }}>{cat}</h3>
                <div className="rounded-2xl overflow-hidden" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
                  {catServices.map((s, i) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between px-5 py-4"
                      style={{ borderBottom: i < catServices.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0"
                          style={{ background: s.active ? 'rgba(225,29,106,0.1)' : 'rgba(255,255,255,0.04)' }}>
                          ✂️
                        </div>
                        <div className="min-w-0">
                          <div className="text-white text-sm font-medium" style={{ fontFamily: ff }}>
                            {isRtl ? s.name_ar : s.name_en}
                          </div>
                          <div className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.35)', fontFamily: 'Outfit, sans-serif' }}>
                            {s.duration} {isRtl ? 'دقيقة' : 'min'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-sm font-bold" style={{ fontFamily: 'Playfair Display, serif', color: '#E11D6A' }}>
                          {Number(s.price).toLocaleString()} {cur}
                        </div>
                        <button
                          onClick={() => toggleActive(s.id, s.active)}
                          className="w-9 h-5 rounded-full transition-all duration-300 relative"
                          style={{ background: s.active ? '#22c55e' : 'rgba(255,255,255,0.12)' }}
                        >
                          <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-300"
                            style={{ [isRtl ? 'right' : 'left']: s.active ? (isRtl ? 1 : 17) : (isRtl ? 17 : 1) }} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
