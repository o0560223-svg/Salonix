import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang } from '../lib/supabase'
import Icon from '../components/Icon'

interface Props { lang: Lang }

interface DayStat { date: string; revenue: number; count: number }

function buildWhatsAppReport(
  isRtl: boolean,
  salonName: string,
  date: string,
  revenue: number,
  invoicesCount: number,
  topStaff: string,
  topService: string,
  cur: string,
): string {
  if (isRtl) {
    return encodeURIComponent(
      `📊 *تقرير يوم ${date}*\n` +
      `━━━━━━━━━━━━━━\n` +
      `🏪 ${salonName}\n\n` +
      `💰 الإيرادات: *${revenue.toLocaleString()} ${cur}*\n` +
      `🧾 الفواتير: *${invoicesCount}* فاتورة\n` +
      `👑 الموظفة الأفضل: *${topStaff || 'لا يوجد'}*\n` +
      `✂️ الخدمة الأكثر طلباً: *${topService || 'لا يوجد'}*\n` +
      `━━━━━━━━━━━━━━\n` +
      `_تقرير تلقائي من منصة سالونيكس_`
    )
  }
  return encodeURIComponent(
    `📊 *Daily Report — ${date}*\n` +
    `━━━━━━━━━━━━━━\n` +
    `🏪 ${salonName}\n\n` +
    `💰 Revenue: *${revenue.toLocaleString()} ${cur}*\n` +
    `🧾 Invoices: *${invoicesCount}*\n` +
    `👑 Top Performer: *${topStaff || 'N/A'}*\n` +
    `✂️ Top Service: *${topService || 'N/A'}*\n` +
    `━━━━━━━━━━━━━━\n` +
    `_Auto-report from Salonix platform_`
  )
}

export default function ReportsPage({ lang }: Props) {
  const [loading, setLoading] = useState(true)
  const [invoices, setInvoices] = useState<any[]>([])
  const [staffList, setStaffList] = useState<any[]>([])
  const [salonName, setSalonName] = useState('Salonix')
  const [ownerPhone, setOwnerPhone] = useState('')
  const [range, setRange] = useState<'today' | 'week' | 'month'>('today')
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'

  useEffect(() => {
    async function load() {
      const [invRes, staffRes, settingsRes] = await Promise.all([
        supabase.from('invoices').select('*').order('created_at', { ascending: false }),
        supabase.from('staff').select('*'),
        supabase.from('salon_settings').select('*').limit(1).maybeSingle(),
      ])
      setInvoices(invRes.data ?? [])
      setStaffList(staffRes.data ?? [])
      if (settingsRes.data) {
        setSalonName(isRtl ? settingsRes.data.salon_name_ar : settingsRes.data.salon_name_en)
        setOwnerPhone(settingsRes.data.phone || '')
      }
      setLoading(false)
    }
    load()
  }, [])

  const now = new Date()
  const todayStr = now.toISOString().slice(0, 10)

  function filterByRange(invs: any[]) {
    if (range === 'today') return invs.filter(i => i.created_at?.slice(0, 10) === todayStr)
    if (range === 'week') {
      const weekAgo = new Date(now); weekAgo.setDate(weekAgo.getDate() - 7)
      return invs.filter(i => new Date(i.created_at) >= weekAgo)
    }
    const monthAgo = new Date(now); monthAgo.setDate(monthAgo.getDate() - 30)
    return invs.filter(i => new Date(i.created_at) >= monthAgo)
  }

  const rangeInvoices = filterByRange(invoices).filter(i => i.status === 'paid')
  const totalRevenue = rangeInvoices.reduce((a, b) => a + Number(b.total), 0)
  const avgTicket = rangeInvoices.length > 0 ? totalRevenue / rangeInvoices.length : 0
  const cancelledCount = filterByRange(invoices).filter(i => i.status === 'cancelled').length

  // Payment method breakdown
  const paymentBreakdown = rangeInvoices.reduce((acc, inv) => {
    acc[inv.payment_method] = (acc[inv.payment_method] ?? 0) + Number(inv.total)
    return acc
  }, {} as Record<string, number>)

  // Daily revenue for last 7 days
  const last7: DayStat[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now); d.setDate(d.getDate() - (6 - i))
    const dateStr = d.toISOString().slice(0, 10)
    const dayInvs = invoices.filter(inv => inv.created_at?.slice(0, 10) === dateStr && inv.status === 'paid')
    return { date: dateStr, revenue: dayInvs.reduce((a, b) => a + Number(b.total), 0), count: dayInvs.length }
  })
  const maxRevenue = Math.max(...last7.map(d => d.revenue), 1)

  // Top customer names
  const customerCounts = rangeInvoices.reduce((acc, inv) => {
    const name = inv.customer_name || (isRtl ? 'عميل عابر' : 'Walk-in')
    acc[name] = (acc[name] ?? 0) + 1
    return acc
  }, {} as Record<string, number>)
  const topCustomers = Object.entries(customerCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)

  const todayInvs = invoices.filter(i => i.created_at?.slice(0, 10) === todayStr && i.status === 'paid')
  const todayRevenue = todayInvs.reduce((a, b) => a + Number(b.total), 0)
  const topStaff = staffList[0]
  const topStaffName = topStaff ? (isRtl ? topStaff.name_ar : topStaff.name_en) : ''

  const whatsappMsg = buildWhatsAppReport(isRtl, salonName, todayStr, todayRevenue, todayInvs.length, topStaffName, '', cur)
  const waLink = ownerPhone
    ? `https://wa.me/${ownerPhone.replace(/[^0-9]/g, '')}?text=${whatsappMsg}`
    : `https://wa.me/?text=${whatsappMsg}`

  const pmLabels: Record<string, string> = {
    cash: isRtl ? 'كاش' : 'Cash',
    card: isRtl ? 'شبكة' : 'Card',
    stcpay: 'STC Pay',
    tabby: 'Tabby',
    transfer: isRtl ? 'تحويل' : 'Transfer',
  }
  const pmColors: Record<string, string> = { cash: '#22c55e', card: '#60A5FA', stcpay: '#A78BFA', tabby: '#F59E0B', transfer: '#06B6D4' }

  const rangeTabs = [
    { k: 'today' as const, ar: 'اليوم', en: 'Today' },
    { k: 'week' as const, ar: 'آخر 7 أيام', en: 'Last 7 Days' },
    { k: 'month' as const, ar: 'آخر 30 يوم', en: 'Last 30 Days' },
  ]

  return (
    <div className="p-6 space-y-5" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white font-bold text-xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'التقارير والتحليلات' : 'Reports & Analytics'}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>
            {isRtl ? 'تحليل شامل لأداء الصالون' : 'Comprehensive salon performance analysis'}
          </p>
        </div>
        {/* Send daily report to owner via WhatsApp */}
        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition-all"
          style={{ background: 'linear-gradient(135deg, #25D366, #128C7E)', boxShadow: '0 4px 16px rgba(37,211,102,0.3)', fontFamily: ff }}
        >
          <Icon name="whatsapp" size={16} color="white" />
          {isRtl ? 'إرسال التقرير اليومي' : 'Send Daily Report'}
        </a>
      </div>

      {/* Range tabs */}
      <div className="flex gap-2">
        {rangeTabs.map(t => (
          <button key={t.k} onClick={() => setRange(t.k)}
            className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
            style={{ background: range === t.k ? '#E11D6A' : 'rgba(255,255,255,0.05)', color: range === t.k ? '#fff' : 'rgba(255,255,255,0.45)', fontFamily: ff }}>
            {isRtl ? t.ar : t.en}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20"><div className="w-8 h-8 rounded-full border-2 animate-spin" style={{ borderColor: '#E11D6A', borderTopColor: 'transparent' }} /></div>
      ) : (
        <>
          {/* KPI row */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: isRtl ? `الإيرادات (${cur})` : `Revenue (${cur})`, value: totalRevenue.toLocaleString(), icon: 'money', color: '#22c55e' },
              { label: isRtl ? 'عدد الفواتير' : 'Invoices', value: rangeInvoices.length.toString(), icon: 'invoice', color: '#60A5FA' },
              { label: isRtl ? `متوسط الفاتورة (${cur})` : `Avg Ticket (${cur})`, value: avgTicket.toFixed(0), icon: 'chart', color: '#E11D6A' },
              { label: isRtl ? 'فواتير ملغاة' : 'Cancelled', value: cancelledCount.toString(), icon: 'x', color: '#F59E0B' },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="rounded-2xl p-5" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
                <Icon name={icon} size={20} color={color} />
                <div className="text-2xl font-bold mt-2 mb-1" style={{ fontFamily: 'Playfair Display, serif', color }}>{value}</div>
                <div className="text-xs" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: ff }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Revenue chart (last 7 days bar) */}
          <div className="rounded-2xl p-5" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
            <h2 className="text-white font-semibold mb-5" style={{ fontFamily: 'Playfair Display, serif', fontSize: 16 }}>
              {isRtl ? 'الإيرادات — آخر 7 أيام' : 'Revenue — Last 7 Days'}
            </h2>
            <div className="flex items-end gap-2 h-36">
              {last7.map((d, i) => {
                const pct = maxRevenue > 0 ? (d.revenue / maxRevenue) * 100 : 0
                const isToday = d.date === todayStr
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                    {d.revenue > 0 && (
                      <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-xs px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap" style={{ fontFamily: 'Outfit, sans-serif' }}>
                        {d.revenue.toLocaleString()} {cur}
                      </div>
                    )}
                    <div className="w-full rounded-t-lg transition-all duration-500" style={{ height: `${Math.max(pct, 4)}%`, background: isToday ? 'linear-gradient(180deg, #E11D6A, #B91558)' : 'rgba(255,255,255,0.1)', boxShadow: isToday ? '0 0 12px rgba(225,29,106,0.4)' : 'none' }} />
                    <div className="text-xs" style={{ color: isToday ? '#E11D6A' : 'rgba(255,255,255,0.3)', fontFamily: 'Outfit, sans-serif' }}>
                      {new Date(d.date).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US', { weekday: 'short' })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Payment breakdown + top customers */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Payment methods */}
            <div className="rounded-2xl p-5" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
              <h2 className="text-white font-semibold mb-4" style={{ fontFamily: 'Playfair Display, serif', fontSize: 16 }}>
                {isRtl ? 'طرق الدفع' : 'Payment Methods'}
              </h2>
              {Object.keys(paymentBreakdown).length === 0 ? (
                <p className="text-sm py-6 text-center" style={{ color: 'rgba(255,255,255,0.3)', fontFamily: ff }}>{isRtl ? 'لا توجد بيانات' : 'No data'}</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(paymentBreakdown).sort((a, b) => b[1] - a[1]).map(([method, amount]) => {
                    const pct = totalRevenue > 0 ? (amount / totalRevenue) * 100 : 0
                    const color = pmColors[method] ?? '#6B7280'
                    return (
                      <div key={method}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm" style={{ color: 'rgba(255,255,255,0.7)', fontFamily: ff }}>{pmLabels[method] ?? method}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)', fontFamily: 'Outfit, sans-serif' }}>{pct.toFixed(0)}%</span>
                            <span className="text-sm font-semibold" style={{ color, fontFamily: 'Outfit, sans-serif' }}>{amount.toLocaleString()} {cur}</span>
                          </div>
                        </div>
                        <div className="rounded-full overflow-hidden" style={{ height: 5, background: 'rgba(255,255,255,0.06)' }}>
                          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Top customers */}
            <div className="rounded-2xl p-5" style={{ background: '#162032', border: '1px solid rgba(255,255,255,0.07)' }}>
              <h2 className="text-white font-semibold mb-4" style={{ fontFamily: 'Playfair Display, serif', fontSize: 16 }}>
                {isRtl ? 'أكثر العملاء تكراراً' : 'Top Repeat Customers'}
              </h2>
              {topCustomers.length === 0 ? (
                <p className="text-sm py-6 text-center" style={{ color: 'rgba(255,255,255,0.3)', fontFamily: ff }}>{isRtl ? 'لا توجد بيانات' : 'No data'}</p>
              ) : (
                <div className="space-y-3">
                  {topCustomers.map(([name, count], i) => (
                    <div key={name} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: i === 0 ? '#E11D6A' : 'rgba(255,255,255,0.08)', color: '#fff', fontFamily: 'Outfit, sans-serif' }}>
                          {i + 1}
                        </div>
                        <span className="text-sm text-white" style={{ fontFamily: ff }}>{name}</span>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.55)', fontFamily: 'Outfit, sans-serif' }}>
                        {count}×
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Daily report card */}
          <div className="rounded-2xl p-5" style={{ background: 'linear-gradient(135deg, rgba(37,211,102,0.06) 0%, rgba(18,140,126,0.06) 100%)', border: '1px solid rgba(37,211,102,0.15)' }}>
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(37,211,102,0.12)' }}>
                  <Icon name="whatsapp" size={22} color="#25D366" />
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1" style={{ fontFamily: 'Playfair Display, serif', fontSize: 16 }}>
                    {isRtl ? 'التقرير اليومي التلقائي لصاحب الصالون' : 'Automated Daily Report to Salon Owner'}
                  </h3>
                  <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)', fontFamily: ff, maxWidth: 420 }}>
                    {isRtl
                      ? 'يُرسل ملخص يومي شامل لإيرادات اليوم وعدد الفواتير وأفضل الموظفين مباشرةً عبر واتساب إلى صاحب الصالون.'
                      : 'Sends a daily summary with today\'s revenue, invoice count, and top performer directly via WhatsApp to the salon owner.'}
                  </p>
                  {ownerPhone && (
                    <div className="mt-2 text-xs" style={{ color: 'rgba(255,255,255,0.35)', fontFamily: 'Outfit, sans-serif' }} dir="ltr">
                      {ownerPhone}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <a href={waLink} target="_blank" rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold flex items-center gap-2 transition-all"
                  style={{ background: 'linear-gradient(135deg, #25D366, #128C7E)', fontFamily: ff, boxShadow: '0 4px 12px rgba(37,211,102,0.25)' }}>
                  <Icon name="whatsapp" size={15} color="white" />
                  {isRtl ? 'إرسال الآن' : 'Send Now'}
                </a>
                {!ownerPhone && (
                  <p className="text-xs text-center" style={{ color: 'rgba(255,255,255,0.3)', fontFamily: ff }}>
                    {isRtl ? 'أضف رقم الجوال في الإعدادات' : 'Add phone in Settings'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
