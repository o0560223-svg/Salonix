import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang, Customer, Appointment, Invoice, Payment } from '../lib/supabase'
import Icon from '../components/Icon'
import { Input, Button, Badge, Modal, Card, Select, useToast } from '../components/ui'

interface Props { lang: Lang }

const CITIES_AR = ['الرياض', 'جدة', 'الدمام', 'الخبر', 'مكة المكرمة', 'المدينة المنورة', 'أبها', 'تبوك', 'حائل', 'نجران']
const CITIES_EN = ['Riyadh', 'Jeddah', 'Dammam', 'Khobar', 'Makkah', 'Madinah', 'Abha', 'Tabuk', 'Hail', 'Najran']

// ── Customer Add Modal ────────────────────────────────────────────────────────
function AddCustomerModal({ onClose, lang, onSaved }: { onClose: () => void; lang: Lang; onSaved: () => void }) {
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const { showToast } = useToast()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '', phone: '', email: '', gender: 'female', city_ar: 'الرياض', notes: '',
  })
  const [err, setErr] = useState('')

  async function handleSave() {
    if (!form.name.trim()) { setErr(isRtl ? 'الاسم مطلوب' : 'Name is required'); return }
    if (!form.phone.trim()) { setErr(isRtl ? 'رقم الجوال مطلوب' : 'Phone is required'); return }
    setSaving(true)
    const { error } = await supabase.from('customers').insert({
      name: form.name,
      phone: form.phone,
      email: form.email || undefined,
      gender: form.gender,
      city_ar: form.city_ar,
      notes: form.notes || undefined,
      loyalty_points: 0,
      created_at: new Date().toISOString(),
    })
    setSaving(false)
    if (error) { setErr(error.message); return }
    showToast(isRtl ? 'تمت إضافة العميل بنجاح' : 'Customer added successfully', 'success')
    onSaved()
    onClose()
  }

  return (
    <Modal title={isRtl ? 'إضافة عميل جديد' : 'Add New Customer'} onClose={onClose} size="md">
      <div className="space-y-4" dir={isRtl ? 'rtl' : 'ltr'}>
        <Input
          label={isRtl ? 'الاسم الكامل *' : 'Full Name *'}
          placeholder={isRtl ? 'أدخل الاسم الكامل' : 'Enter full name'}
          value={form.name}
          onChange={e => { setForm(f => ({ ...f, name: e.target.value })); setErr('') }}
        />
        <Input
          label={isRtl ? 'رقم الجوال السعودي *' : 'Saudi Phone Number *'}
          placeholder="+966 5X XXX XXXX"
          value={form.phone}
          onChange={e => { setForm(f => ({ ...f, phone: e.target.value })); setErr('') }}
          dir="ltr"
        />
        <Input
          label={isRtl ? 'البريد الإلكتروني' : 'Email (optional)'}
          type="email"
          placeholder="customer@example.com"
          value={form.email}
          onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
          dir="ltr"
        />
        <div className="grid grid-cols-2 gap-3">
          <Select
            label={isRtl ? 'المدينة' : 'City'}
            value={form.city_ar}
            onChange={e => setForm(f => ({ ...f, city_ar: e.target.value }))}
            options={CITIES_AR.map((c, i) => ({ value: c, label: isRtl ? c : CITIES_EN[i] }))}
          />
          <Select
            label={isRtl ? 'الجنس' : 'Gender'}
            value={form.gender}
            onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}
            options={[
              { value: 'female', label: isRtl ? 'أنثى' : 'Female' },
              { value: 'male', label: isRtl ? 'ذكر' : 'Male' },
            ]}
          />
        </div>
        <div>
          <label className="block mb-1.5 text-xs font-semibold text-white/70">{isRtl ? 'ملاحظات التفضيلات والعناية' : 'Care Notes & Preferences'}</label>
          <textarea
            rows={3}
            placeholder={isRtl ? 'نوع الشعر، الحساسية، الموظفة المفضلة...' : 'Hair type, allergies, preferred stylist...'}
            value={form.notes}
            onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            className="input-field w-full rounded-xl p-3 text-sm resize-none"
            style={{ fontFamily: ff }}
          />
        </div>
        {err && <p className="text-xs text-red-400 font-medium">{err}</p>}
        <div className="flex gap-2 pt-2">
          <Button variant="primary" size="md" onClick={handleSave} loading={saving} fullWidth>
            {isRtl ? 'حفظ العميل' : 'Save Customer'}
          </Button>
          <Button variant="ghost" size="md" onClick={onClose} disabled={saving} fullWidth>
            {isRtl ? 'إلغاء' : 'Cancel'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

// ── Customer 360 Profile View Modal ───────────────────────────────────────────
function Customer360Modal({
  customer,
  lang,
  onClose,
  onUpdated,
}: {
  customer: Customer
  lang: Lang
  onClose: () => void
  onUpdated: () => void
}) {
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'
  const { showToast } = useToast()

  const [activeTab, setActiveTab] = useState<'timeline' | 'appointments' | 'invoices' | 'payments' | 'notes'>('timeline')
  const [loading, setLoading] = useState(true)
  const [appointments, setAppointments] = useState<any[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [notes, setNotes] = useState(customer.notes || '')
  const [savingNotes, setSavingNotes] = useState(false)

  async function loadCustomerHistory() {
    setLoading(true)
    const [aptRes, invRes] = await Promise.all([
      supabase
        .from('appointments')
        .select('*, services:service_id(name_ar, name_en, price), staff:staff_id(name_ar, name_en)')
        .eq('customer_id', customer.id)
        .order('appointment_date', { ascending: false }),
      supabase
        .from('invoices')
        .select('*')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false }),
    ])

    const invData = invRes.data ?? []
    setAppointments(aptRes.data ?? [])
    setInvoices(invData)

    if (invData.length > 0) {
      const invIds = invData.map(i => i.id)
      const { data: payData } = await supabase
        .from('payments')
        .select('*')
        .in('invoice_id', invIds)
        .order('created_at', { ascending: false })
      setPayments(payData ?? [])
    } else {
      setPayments([])
    }
    setLoading(false)
  }

  useEffect(() => { loadCustomerHistory() }, [customer.id])

  async function handleSaveNotes() {
    setSavingNotes(true)
    try {
      await supabase.from('customers').update({ notes }).eq('id', customer.id)
      showToast(isRtl ? 'تم حفظ الملاحظات بنجاح' : 'Notes saved successfully', 'success')
      onUpdated()
    } catch (err: any) {
      showToast(err.message || 'Error saving notes', 'error')
    } finally {
      setSavingNotes(false)
    }
  }

  // Metrics
  const totalVisits = appointments.filter(a => a.status === 'completed' || a.status === 'scheduled').length
  const totalSpend = invoices.filter(i => i.status === 'paid').reduce((a, b) => a + Number(b.total), 0)
  const totalOutstanding = invoices.filter(i => i.status !== 'cancelled').reduce((a, b) => a + Number(b.outstanding_balance || 0), 0)
  const lastVisit = appointments.find(a => a.status === 'completed')?.appointment_date || null
  const nextBooking = appointments.find(a => a.status === 'scheduled')?.appointment_date || null

  const tabs = [
    { k: 'timeline', label: isRtl ? 'الخط الزمني' : 'Timeline' },
    { k: 'appointments', label: isRtl ? 'المواعيد' : 'Appointments' },
    { k: 'invoices', label: isRtl ? 'الفواتير' : 'Invoices' },
    { k: 'payments', label: isRtl ? 'الدفعات' : 'Payments' },
    { k: 'notes', label: isRtl ? 'الملاحظات والتفضيلات' : 'Notes & Preferences' },
  ]

  return (
    <Modal title={isRtl ? 'ملف العميل 360' : 'Customer 360 Profile'} onClose={onClose} size="xl">
      <div className="space-y-5" dir={isRtl ? 'rtl' : 'ltr'}>
        {/* Customer Header Info */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white/4 border border-white/8">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold shrink-0 shadow-lg shadow-[#E11D6A]/20" style={{ background: 'linear-gradient(135deg, #E11D6A, #B91558)', color: '#fff' }}>
              {customer.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-white font-bold text-lg">{customer.name}</h3>
                <Badge variant={customer.gender === 'female' ? 'pink' : 'info'}>
                  {customer.gender === 'female' ? (isRtl ? 'أنثى' : 'Female') : (isRtl ? 'ذكر' : 'Male')}
                </Badge>
              </div>
              <div className="flex items-center gap-3 mt-1 text-xs text-white/50" dir="ltr">
                <span>📞 {customer.phone}</span>
                {customer.email && <span>✉️ {customer.email}</span>}
                <span>📍 {customer.city_ar}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold flex items-center gap-1.5">
              ⭐ {customer.loyalty_points} {isRtl ? 'نقطة ولاء' : 'Loyalty Pts'}
            </div>
          </div>
        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3 rounded-xl bg-white/4 border border-white/6">
            <div className="text-white/40 text-[11px] mb-0.5">{isRtl ? 'إجمالي الزيارات' : 'Total Visits'}</div>
            <div className="text-lg font-bold text-white">{totalVisits}</div>
          </div>
          <div className="p-3 rounded-xl bg-white/4 border border-white/6">
            <div className="text-white/40 text-[11px] mb-0.5">{isRtl ? 'إجمالي الإنفاق' : 'Lifetime Spend'}</div>
            <div className="text-lg font-bold text-emerald-400">{totalSpend.toLocaleString()} {cur}</div>
          </div>
          <div className="p-3 rounded-xl bg-white/4 border border-white/6">
            <div className="text-white/40 text-[11px] mb-0.5">{isRtl ? 'الرصيد المستحق' : 'Outstanding'}</div>
            <div className="text-lg font-bold text-amber-400">{totalOutstanding.toLocaleString()} {cur}</div>
          </div>
          <div className="p-3 rounded-xl bg-white/4 border border-white/6">
            <div className="text-white/40 text-[11px] mb-0.5">{isRtl ? 'آخر زيارة' : 'Last Visit'}</div>
            <div className="text-xs font-bold text-white mt-1">{lastVisit ? new Date(lastVisit).toLocaleDateString() : (isRtl ? 'لا يوجد' : 'None')}</div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 border-b border-white/8 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.k}
              onClick={() => setActiveTab(t.k as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                activeTab === t.k
                  ? 'bg-white/10 text-white border border-white/15'
                  : 'text-white/50 hover:text-white hover:bg-white/5'
              }`}
              style={{ fontFamily: ff }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {loading ? (
          <div className="p-8 text-center text-xs text-white/40">{isRtl ? 'جارٍ تحميل السجل...' : 'Loading client history...'}</div>
        ) : (
          <div className="min-h-56">
            {/* Timeline Tab */}
            {activeTab === 'timeline' && (
              <div className="space-y-4">
                {appointments.length === 0 && invoices.length === 0 ? (
                  <div className="p-8 text-center text-xs text-white/40">{isRtl ? 'لا توجد نشاطات مسجلة بعد لهذا العميل' : 'No history activities recorded yet'}</div>
                ) : (
                  <div className="relative pl-6 rtl:pl-0 rtl:pr-6 border-l rtl:border-l-0 rtl:border-r border-white/10 space-y-4">
                    {appointments.map((apt) => (
                      <div key={apt.id} className="relative">
                        <div className="absolute -left-[31px] rtl:-left-auto rtl:-right-[31px] top-1 w-3 h-3 rounded-full bg-[#E11D6A] ring-4 ring-[#162032]" />
                        <div className="p-3 rounded-xl bg-white/4 border border-white/6 text-xs space-y-1">
                          <div className="flex justify-between font-semibold text-white">
                            <span>{apt.services?.name_ar || (isRtl ? 'خدمة حجز' : 'Booking Service')}</span>
                            <span className="text-white/40 font-mono">{apt.appointment_date} @ {apt.appointment_time}</span>
                          </div>
                          <div className="text-white/50">
                            {isRtl ? 'الموظف' : 'Staff'}: {apt.staff?.name_ar || (isRtl ? 'غير محدد' : 'Unassigned')} • {apt.duration_minutes} {isRtl ? 'دقيقة' : 'min'}
                          </div>
                          <div>
                            <Badge variant={apt.status === 'completed' ? 'success' : apt.status === 'scheduled' ? 'info' : 'danger'}>
                              {apt.status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Appointments Tab */}
            {activeTab === 'appointments' && (
              <div className="space-y-2">
                {appointments.length === 0 ? (
                  <div className="p-8 text-center text-xs text-white/40">{isRtl ? 'لا توجد مواعيد مسجلة' : 'No appointments recorded'}</div>
                ) : (
                  appointments.map((apt) => (
                    <div key={apt.id} className="flex items-center justify-between p-3 rounded-xl bg-white/4 border border-white/6 text-xs">
                      <div>
                        <div className="font-semibold text-white">{apt.services?.name_ar}</div>
                        <div className="text-white/40">{apt.appointment_date} • {apt.appointment_time} • {apt.staff?.name_ar}</div>
                      </div>
                      <Badge variant={apt.status === 'completed' ? 'success' : 'warning'}>
                        {apt.status}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Invoices Tab */}
            {activeTab === 'invoices' && (
              <div className="space-y-2">
                {invoices.length === 0 ? (
                  <div className="p-8 text-center text-xs text-white/40">{isRtl ? 'لا توجد فواتير مسجلة' : 'No invoices recorded'}</div>
                ) : (
                  invoices.map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between p-3 rounded-xl bg-white/4 border border-white/6 text-xs">
                      <div>
                        <div className="font-mono font-bold text-white">{inv.invoice_number}</div>
                        <div className="text-white/40">{new Date(inv.created_at).toLocaleDateString()}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-end">
                          <div className="font-bold text-emerald-400">{Number(inv.total).toLocaleString()} {cur}</div>
                          <div className="text-[10px] text-amber-400">{isRtl ? 'متبقي' : 'Rem'}: {Number(inv.outstanding_balance || 0).toLocaleString()} {cur}</div>
                        </div>
                        <Badge variant={inv.status === 'paid' ? 'success' : inv.status === 'cancelled' ? 'danger' : 'warning'}>
                          {inv.status}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Payments Tab */}
            {activeTab === 'payments' && (
              <div className="space-y-2">
                {payments.length === 0 ? (
                  <div className="p-8 text-center text-xs text-white/40">{isRtl ? 'لا توجد دفعات مسجلة' : 'No payments recorded'}</div>
                ) : (
                  payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-white/4 border border-white/6 text-xs">
                      <div>
                        <div className="font-semibold text-white">{p.payment_method.toUpperCase()}</div>
                        <div className="text-white/40">{new Date(p.created_at).toLocaleString()}</div>
                      </div>
                      <div className="font-bold text-emerald-400 text-sm">+{Number(p.amount).toLocaleString()} {cur}</div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Notes & Preferences Tab */}
            {activeTab === 'notes' && (
              <div className="space-y-3">
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isRtl ? 'اكتب أي ملاحظات خاصة بالعميل، الحساسية، الصبغة المفضلة...' : 'Enter client care notes, allergies, preferred coloring formula...'}
                  className="input-field w-full rounded-xl p-4 text-sm min-h-36 resize-none"
                  style={{ fontFamily: ff }}
                />
                <Button variant="primary" size="md" onClick={handleSaveNotes} loading={savingNotes}>
                  {isRtl ? 'حفظ التغييرات على الملاحظات' : 'Save Notes Changes'}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}

// ── Customers Page Component ──────────────────────────────────────────────────
export default function CustomersPage({ lang }: Props) {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [selected360, setSelected360] = useState<Customer | null>(null)
  const [search, setSearch] = useState('')
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'

  async function load() {
    setLoading(true)
    const { data } = await supabase.from('customers').select('*').order('created_at', { ascending: false })
    setCustomers(data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search)
  )

  const totalLoyalty = customers.reduce((sum, c) => sum + (c.loyalty_points || 0), 0)

  return (
    <div className="space-y-5" dir={isRtl ? 'rtl' : 'ltr'}>
      {showAddModal && (
        <AddCustomerModal onClose={() => setShowAddModal(false)} lang={lang} onSaved={load} />
      )}

      {selected360 && (
        <Customer360Modal
          customer={selected360}
          lang={lang}
          onClose={() => setSelected360(null)}
          onUpdated={load}
        />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-white font-bold text-2xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'إدارة العملاء و Customer 360' : 'Customer 360 & CRM'}
          </h1>
          <p className="text-xs text-white/50 mt-1" style={{ fontFamily: ff }}>
            {customers.length} {isRtl ? 'عميل مسجل بالنظام' : 'registered clients'}
          </p>
        </div>
        <Button variant="primary" size="md" onClick={() => setShowAddModal(true)} icon={<Icon name="plus" size={16} />}>
          {isRtl ? 'إضافة عميل جديد' : 'Add Customer'}
        </Button>
      </div>

      {/* Quick KPI summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="text-xs text-white/50 mb-1">{isRtl ? 'إجمالي العملاء المسجلين' : 'Total Registered Clients'}</div>
          <div className="text-2xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>{customers.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-white/50 mb-1">{isRtl ? 'نقاط الولاء الممنوحة' : 'Loyalty Points Granted'}</div>
          <div className="text-2xl font-bold text-amber-400" style={{ fontFamily: 'Playfair Display, serif' }}>⭐ {totalLoyalty.toLocaleString()}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-white/50 mb-1">{isRtl ? 'العملاء النشطون' : 'Active Clients'}</div>
          <div className="text-2xl font-bold text-emerald-400" style={{ fontFamily: 'Playfair Display, serif' }}>{customers.length}</div>
        </Card>
      </div>

      {/* Search Input */}
      <div className="w-full sm:w-80">
        <Input
          placeholder={isRtl ? 'البحث بالاسم أو رقم الجوال...' : 'Search by name or phone...'}
          value={search}
          onChange={e => setSearch(e.target.value)}
          icon={<Icon name="search" size={15} />}
        />
      </div>

      {/* Customer List Card */}
      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-white/50">{isRtl ? 'جارٍ تحميل العملاء...' : 'Loading customers...'}</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Icon name="customers" size={40} color="rgba(255,255,255,0.2)" className="mx-auto mb-3" />
            <h3 className="text-white font-semibold text-base mb-1">{isRtl ? 'لا يوجد عملاء' : 'No customers found'}</h3>
            <p className="text-xs text-white/40">{isRtl ? 'ابدأ بإضافة أول عميل إلى الصالون!' : 'Add your first client to get started!'}</p>
          </div>
        ) : (
          <div className="table-responsive-container">
            <table className="w-full text-xs text-start">
              <thead className="bg-white/4 border-b border-white/6">
                <tr>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'الاسم' : 'Name'}</th>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'رقم الجوال' : 'Phone'}</th>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'المدينة' : 'City'}</th>
                  <th className="p-3.5 text-center text-white/40 font-semibold">{isRtl ? 'الجنس' : 'Gender'}</th>
                  <th className="p-3.5 text-center text-white/40 font-semibold">{isRtl ? 'نقاط الولاء' : 'Loyalty Pts'}</th>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'تاريخ التسجيل' : 'Joined'}</th>
                  <th className="p-3.5 text-center text-white/40 font-semibold">{isRtl ? 'الملف 360' : '360 Profile'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/4">
                {filtered.map(c => (
                  <tr
                    key={c.id}
                    className="hover:bg-white/3 transition-colors cursor-pointer"
                    onClick={() => setSelected360(c)}
                  >
                    <td className="p-3.5 font-semibold text-white">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 shadow-md shadow-[#E11D6A]/20" style={{ background: 'linear-gradient(135deg, #E11D6A, #B91558)', color: '#fff' }}>
                          {c.name.charAt(0)}
                        </div>
                        <span>{c.name}</span>
                      </div>
                    </td>
                    <td className="p-3.5 font-mono text-white/70" dir="ltr">{c.phone}</td>
                    <td className="p-3.5 text-white/70">{c.city_ar}</td>
                    <td className="p-3.5 text-center">
                      <Badge variant={c.gender === 'female' ? 'pink' : 'info'}>
                        {c.gender === 'female' ? (isRtl ? 'أنثى' : 'Female') : (isRtl ? 'ذكر' : 'Male')}
                      </Badge>
                    </td>
                    <td className="p-3.5 text-center font-bold text-amber-400">⭐ {c.loyalty_points || 0}</td>
                    <td className="p-3.5 text-white/40">{new Date(c.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}</td>
                    <td className="p-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="sm" onClick={() => setSelected360(c)} icon={<Icon name="eye" size={14} />}>
                        {isRtl ? 'عرض 360' : 'View 360'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

