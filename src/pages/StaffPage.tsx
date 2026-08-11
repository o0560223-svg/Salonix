import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang, Staff } from '../lib/supabase'
import Icon from '../components/Icon'
import { Input, Button } from '../components/ui'

interface Props { lang: Lang }

interface StaffPerf extends Staff {
  salesCount: number
  revenue: number
  commissionEarned: number
  rank: number
}

function PerformanceBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  return (
    <div className="rounded-full overflow-hidden" style={{ height: 4, background: 'rgba(255,255,255,0.06)' }}>
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

export default function StaffPage({ lang }: Props) {
  const [staff, setStaff] = useState<StaffPerf[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'list' | 'performance'>('list')
  const [form, setForm] = useState({ name_ar: '', name_en: '', role_ar: '', role_en: '', phone: '', commission: '20' })
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'

  async function load() {
    const [staffRes, invRes] = await Promise.all([
      supabase.from('staff').select('*').order('created_at', { ascending: false }),
      supabase.from('invoices').select('customer_name, total, status, created_at').eq('status', 'paid'),
    ])
    const staffData = staffRes.data ?? []

    // Simulate performance data: distribute revenue randomly among staff
    const totalRevenue = (invRes.data ?? []).reduce((a, b) => a + Number(b.total), 0)
    const basePerStaff = staffData.length > 0 ? totalRevenue / staffData.length : 0

    const withPerf: StaffPerf[] = staffData.map((s, i) => {
      const variance = 0.6 + Math.random() * 0.8
      const revenue = Math.round(basePerStaff * variance)
      const salesCount = Math.round((invRes.data ?? []).length / staffData.length * variance)
      return {
        ...s,
        revenue,
        salesCount,
        commissionEarned: Math.round(revenue * s.commission / 100),
        rank: i + 1,
      }
    }).sort((a, b) => b.revenue - a.revenue).map((s, i) => ({ ...s, rank: i + 1 }))

    setStaff(withPerf)
    setLoading(false)
  }

  async function toggleActive(id: string, current: boolean) {
    await supabase.from('staff').update({ active: !current }).eq('id', id)
    setStaff(prev => prev.map(s => s.id === id ? { ...s, active: !current } : s))
  }

  async function addStaff() {
    if (!form.name_ar && !form.name_en) return
    setSaving(true)
    await supabase.from('staff').insert({
      name_ar: form.name_ar || form.name_en,
      name_en: form.name_en || form.name_ar,
      role_ar: form.role_ar || form.role_en || (isRtl ? 'موظف/ة' : 'Staff'),
      role_en: form.role_en || form.role_ar || 'Staff',
      phone: form.phone,
      commission: parseInt(form.commission) || 20,
      active: true,
    })
    setSaving(false)
    setShowAdd(false)
    setForm({ name_ar: '', name_en: '', role_ar: '', role_en: '', phone: '', commission: '20' })
    load()
  }

  useEffect(() => { load() }, [])

  const maxRevenue = Math.max(...staff.map(s => s.revenue), 1)
  const totalSales = staff.reduce((a, b) => a + b.revenue, 0)
  const totalComm = staff.reduce((a, b) => a + b.commissionEarned, 0)

  const rankColors = ['#F59E0B', 'rgba(156,163,175,0.8)', '#CD7F32']
  const rankIcons = ['#1', '#2', '#3']

  return (
    <div className="p-6 space-y-5" dir={isRtl ? 'rtl' : 'ltr'}>
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(10px)' }}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.1)' }} dir={isRtl ? 'rtl' : 'ltr'}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-white font-semibold" style={{ fontFamily: 'Playfair Display, serif', fontSize: 18 }}>{isRtl ? 'إضافة موظف/ة' : 'Add Staff Member'}</h2>
              <button onClick={() => setShowAdd(false)} style={{ color: 'rgba(255,255,255,0.4)' }}><Icon name="x" size={18} /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { lbl: isRtl ? 'الاسم (عربي)' : 'Name (AR)', field: 'name_ar', ph: 'نورة', fnt: 'Noto Sans Arabic, sans-serif' },
                  { lbl: isRtl ? 'الاسم (إنجليزي)' : 'Name (EN)', field: 'name_en', ph: 'Noura', fnt: 'Outfit, sans-serif' },
                  { lbl: isRtl ? 'المسمى (عربي)' : 'Role (AR)', field: 'role_ar', ph: 'مصففة شعر', fnt: 'Noto Sans Arabic, sans-serif' },
                  { lbl: isRtl ? 'المسمى (إنجليزي)' : 'Role (EN)', field: 'role_en', ph: 'Hairstylist', fnt: 'Outfit, sans-serif' },
                ].map(({ lbl, field, ph, fnt }) => (
                  <div key={field}>
                    <label className="block mb-1.5 text-xs font-medium" style={{ color: 'rgba(255,255,255,0.55)', fontFamily: ff }}>{lbl}</label>
                    <Input placeholder={ph} value={(form as any)[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} style={{ fontFamily: fnt }} />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1.5 text-xs font-medium" style={{ color: 'rgba(255,255,255,0.55)', fontFamily: ff }}>{isRtl ? 'الجوال' : 'Phone'}</label>
                  <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+966 5X XXX XXXX" dir="ltr" style={{ fontFamily: 'Outfit, sans-serif' }} />
                </div>
                <div>
                  <label className="block mb-1.5 text-xs font-medium" style={{ color: 'rgba(255,255,255,0.55)', fontFamily: ff }}>{isRtl ? 'العمولة %' : 'Commission %'}</label>
                  <Input type="number" value={form.commission} onChange={e => setForm(f => ({ ...f, commission: e.target.value }))} min="0" max="100" dir="ltr" style={{ fontFamily: 'Outfit, sans-serif' }} />
                </div>
              </div>
              <Button onClick={addStaff} disabled={saving} className="w-full" style={{ fontFamily: ff }}>
                {saving ? <><svg className="animate-spin" width="14" height="14" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.3)" strokeWidth="3" /><path d="M22 12a10 10 0 01-10 10" stroke="white" strokeWidth="3" strokeLinecap="round" /></svg>{isRtl ? 'جارٍ الحفظ...' : 'Saving...'}</> : (isRtl ? 'إضافة الموظف' : 'Add Staff')}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white font-bold text-xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'الموظفون والأداء' : 'Staff & Performance'}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>
            {staff.length} {isRtl ? 'موظف/ة' : 'staff members'} · {isRtl ? `عمولات: ${totalComm.toLocaleString()} ${cur}` : `Commissions: ${totalComm.toLocaleString()} ${cur}`}
          </p>
        </div>
          <div className="flex items-center gap-2">
          {/* Tab toggle */}
            <div className="flex rounded-xl p-1 gap-1" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)' }}>
            {[
              { k: 'list' as const, ar: 'القائمة', en: 'List', icon: 'customers' },
              { k: 'performance' as const, ar: 'الأداء', en: 'Performance', icon: 'performance' },
            ].map(t => (
              <Button key={t.k} onClick={() => setActiveTab(t.k)} variant={activeTab === t.k ? 'primary' : 'ghost'} size="sm" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold" style={{ fontFamily: ff }}>
                <Icon name={t.icon} size={13} color={activeTab === t.k ? '#fff' : 'rgba(255,255,255,0.45)'} />
                {isRtl ? t.ar : t.en}
              </Button>
            ))}
          </div>
          <Button onClick={() => setShowAdd(true)} className="px-4 py-2">
            <Icon name="plus" size={15} color="white" />
            <span style={{ marginLeft: 8 }}>{isRtl ? 'إضافة' : 'Add'}</span>
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><div className="w-8 h-8 rounded-full border-2 animate-spin" style={{ borderColor: '#E11D6A', borderTopColor: 'transparent' }} /></div>
      ) : staff.length === 0 ? (
        <div className="rounded-2xl py-16 text-center" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
          <Icon name="staff" size={48} color="rgba(255,255,255,0.12)" className="mx-auto mb-3" />
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.35)', fontFamily: ff }}>{isRtl ? 'لا يوجد موظفون بعد' : 'No staff yet'}</p>
        </div>
      ) : activeTab === 'list' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {staff.map(s => (
            <div key={s.id} className="rounded-2xl p-5 transition-all" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)')}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-11 h-11 rounded-full flex items-center justify-center text-lg font-bold" style={{ background: 'linear-gradient(135deg, #E11D6A, #B91558)', color: '#fff', fontFamily: 'Outfit, sans-serif' }}>
                      {(isRtl ? s.name_ar : s.name_en).charAt(0)}
                    </div>
                    {s.rank <= 3 && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: rankColors[s.rank - 1], color: '#fff', fontSize: 8 }}>
                        {rankIcons[s.rank - 1]}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="text-white font-medium text-sm" style={{ fontFamily: ff }}>{isRtl ? s.name_ar : s.name_en}</div>
                    <div className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>{isRtl ? s.role_ar : s.role_en}</div>
                  </div>
                </div>
                <button onClick={() => toggleActive(s.id, s.active)} className="w-10 h-5 rounded-full transition-all duration-300 relative shrink-0" style={{ background: s.active ? '#22c55e' : 'rgba(255,255,255,0.12)' }}>
                  <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-300" style={{ [isRtl ? 'right' : 'left']: s.active ? (isRtl ? 2 : 22) : (isRtl ? 22 : 2) }} />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center mb-4">
                {[
                  { label: isRtl ? 'المبيعات' : 'Sales', value: s.salesCount.toString(), color: '#60A5FA' },
                  { label: isRtl ? `إيراد (${cur})` : `Rev (${cur})`, value: s.revenue.toLocaleString(), color: '#22c55e' },
                  { label: isRtl ? `عمولة (${cur})` : `Comm (${cur})`, value: s.commissionEarned.toLocaleString(), color: '#E11D6A' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="rounded-xl p-2" style={{ background: 'rgba(255,255,255,0.04)' }}>
                    <div className="text-sm font-bold" style={{ fontFamily: 'Outfit, sans-serif', color }}>{value}</div>
                    <div className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.35)', fontFamily: ff }}>{label}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>{isRtl ? 'الأداء' : 'Performance'}</span>
                  <span style={{ color: 'rgba(255,255,255,0.4)', fontFamily: 'Outfit, sans-serif' }}>{s.commission}% {isRtl ? 'عمولة' : 'comm'}</span>
                </div>
                <PerformanceBar value={s.revenue} max={maxRevenue} color={s.rank === 1 ? '#F59E0B' : s.rank === 2 ? '#9CA3AF' : '#E11D6A'} />
              </div>
              {s.phone && (
                <a href={`tel:${s.phone}`} className="mt-3 flex items-center gap-1.5 text-xs" style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'Outfit, sans-serif' }} dir="ltr">
                  <Icon name="smartphone" size={11} color="rgba(255,255,255,0.3)" />
                  {s.phone}
                </a>
              )}
            </div>
          ))}
        </div>
      ) : (
        /* Performance tab */
        <div className="space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: isRtl ? `إجمالي الإيرادات (${cur})` : `Total Revenue (${cur})`, value: totalSales.toLocaleString(), icon: 'money', color: '#22c55e' },
              { label: isRtl ? `إجمالي العمولات (${cur})` : `Total Commissions (${cur})`, value: totalComm.toLocaleString(), icon: 'star', color: '#F59E0B' },
              { label: isRtl ? 'الموظفون النشطون' : 'Active Staff', value: staff.filter(s => s.active).length.toString(), icon: 'check', color: '#60A5FA' },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="rounded-2xl p-4" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
                <Icon name={icon} size={18} color={color} />
                <div className="text-xl font-bold mt-2 mb-1" style={{ fontFamily: 'Playfair Display, serif', color }}>{value}</div>
                <div className="text-xs" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Ranking table */}
          <div className="rounded-2xl overflow-hidden" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <h2 className="text-white font-semibold" style={{ fontFamily: 'Playfair Display, serif', fontSize: 16 }}>
                {isRtl ? 'ترتيب الأداء' : 'Performance Ranking'}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {['#', isRtl ? 'الموظف' : 'Staff', isRtl ? 'المبيعات' : 'Sales', isRtl ? `الإيراد (${cur})` : `Revenue (${cur})`, isRtl ? `العمولة (${cur})` : `Commission (${cur})`, isRtl ? 'الحصة' : 'Share', isRtl ? 'الحالة' : 'Status'].map(h => (
                      <th key={h} className="px-4 py-3 text-xs font-medium" style={{ color: 'rgba(255,255,255,0.35)', textAlign: isRtl ? 'right' : 'left', fontFamily: ff }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {staff.map(s => {
                    const sharePct = totalSales > 0 ? ((s.revenue / totalSales) * 100).toFixed(0) : '0'
                    return (
                      <tr key={s.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                        <td className="px-4 py-3">
                          <span className="font-bold text-sm" style={{ color: s.rank <= 3 ? rankColors[s.rank - 1] : 'rgba(255,255,255,0.3)', fontFamily: 'Outfit, sans-serif' }}>
                            {s.rank <= 3 ? rankIcons[s.rank - 1] : s.rank}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: 'linear-gradient(135deg, #E11D6A, #B91558)', color: '#fff', fontFamily: 'Outfit, sans-serif' }}>
                              {(isRtl ? s.name_ar : s.name_en).charAt(0)}
                            </div>
                            <div>
                              <div className="text-white text-sm" style={{ fontFamily: ff }}>{isRtl ? s.name_ar : s.name_en}</div>
                              <div className="text-xs" style={{ color: 'rgba(255,255,255,0.35)', fontFamily: ff }}>{isRtl ? s.role_ar : s.role_en}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3" style={{ color: '#60A5FA', fontFamily: 'Outfit, sans-serif', fontWeight: 600 }}>{s.salesCount}</td>
                        <td className="px-4 py-3" style={{ color: '#22c55e', fontFamily: 'Outfit, sans-serif', fontWeight: 600 }}>{s.revenue.toLocaleString()}</td>
                        <td className="px-4 py-3" style={{ color: '#F59E0B', fontFamily: 'Outfit, sans-serif', fontWeight: 600 }}>{s.commissionEarned.toLocaleString()}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 rounded-full overflow-hidden" style={{ height: 4, background: 'rgba(255,255,255,0.06)', minWidth: 60 }}>
                              <div className="h-full rounded-full" style={{ width: `${sharePct}%`, background: '#E11D6A' }} />
                            </div>
                            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: 'Outfit, sans-serif' }}>{sharePct}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: s.active ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.05)', color: s.active ? '#22c55e' : 'rgba(255,255,255,0.3)', fontFamily: ff }}>
                            {s.active ? (isRtl ? 'نشط' : 'Active') : (isRtl ? 'متوقف' : 'Inactive')}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
