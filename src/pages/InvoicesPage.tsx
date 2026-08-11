import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Lang, Invoice, Customer, InvoiceItem, Payment } from '../lib/supabase'
import Icon from '../components/Icon'
import { Input, Button, Badge, Modal, Card, Select, useToast } from '../components/ui'
import { ThermalReceipt } from '../components/ThermalReceipt'

interface Props { lang: Lang }

const statusVariants: Record<string, 'success' | 'warning' | 'danger' | 'purple' | 'neutral'> = {
  paid: 'success',
  unpaid: 'warning',
  partially_paid: 'warning',
  cancelled: 'danger',
  refunded: 'purple',
}

const paymentMethodLabels: Record<string, { ar: string; en: string }> = {
  card: { ar: 'بطاقة (شبكة)', en: 'Card' },
  cash: { ar: 'نقداً (كاش)', en: 'Cash' },
  transfer: { ar: 'تحويل بنكي', en: 'Bank Transfer' },
  stcpay: { ar: 'STC Pay', en: 'STC Pay' },
  tabby: { ar: 'تابي (Tabby)', en: 'Tabby' },
  online: { ar: 'دفع إلكتروني', en: 'Online Payment' },
}

// ── Thermal Receipt Component ───────────────────────────────────────────────────
function PrintReceipt({ invoice, items, salonName, lang, onClose }: { invoice: Invoice; items: InvoiceItem[]; salonName: string; lang: Lang; onClose: () => void }) {
  return (
    <ThermalReceipt
      invoice={invoice}
      items={items}
      salonName={salonName}
      lang={lang}
      onClose={onClose}
    />
  )
}

// ── Commercial Invoice Details View Modal ──────────────────────────────────────
function InvoiceDetailModal({
  invoice,
  salonName,
  lang,
  onClose,
  onSaved,
}: {
  invoice: Invoice
  salonName: string
  lang: Lang
  onClose: () => void
  onSaved: () => void
}) {
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'
  const { showToast } = useToast()

  const [data, setData] = useState<Invoice>(invoice)
  const [items, setItems] = useState<InvoiceItem[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)

  // Payment Recording state
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState('card')
  const [payNotes, setPayNotes] = useState('')
  const [savingPayment, setSavingPayment] = useState(false)

  // Cancellation Modal state
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)

  // Print modal state
  const [showPrint, setShowPrint] = useState(false)

  async function loadDetails() {
    setLoading(true)
    const [invRes, itemsRes, payRes] = await Promise.all([
      supabase.from('invoices').select('*').eq('id', invoice.id).single(),
      supabase.from('invoice_items').select('*').eq('invoice_id', invoice.id),
      supabase.from('payments').select('*').eq('invoice_id', invoice.id).order('created_at', { ascending: false }),
    ])

    if (invRes.data) setData(invRes.data)
    setItems(itemsRes.data ?? [])
    setPayments(payRes.data ?? [])
    setLoading(false)
  }

  useEffect(() => { loadDetails() }, [invoice.id])

  const paidTotal = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0)
  const remainingBalance = Math.max(Number(data.total || 0) - paidTotal, 0)

  // Trigger Record Payment
  async function handleRecordPayment() {
    const val = parseFloat(payAmount)
    if (!val || val <= 0) {
      showToast(isRtl ? 'يرجى إدخال مبلغ صحيح' : 'Please enter a valid amount', 'error')
      return
    }
    setSavingPayment(true)
    try {
      await supabase.from('payments').insert({
        invoice_id: data.id,
        amount: val,
        payment_method: payMethod,
        status: 'successful',
        notes: payNotes || undefined,
        created_at: new Date().toISOString(),
      })

      const newRemaining = Math.max(remainingBalance - val, 0)
      const newStatus = newRemaining <= 0 ? 'paid' : 'partially_paid'

      await supabase.from('invoices').update({
        outstanding_balance: newRemaining,
        status: newStatus,
        updated_at: new Date().toISOString(),
      }).eq('id', data.id)

      showToast(isRtl ? 'تم تسجيل الدفعة بنجاح' : 'Payment recorded successfully', 'success')
      setShowPaymentModal(false)
      setPayAmount('')
      setPayNotes('')
      await loadDetails()
      onSaved()
    } catch (err: any) {
      showToast(err.message || 'Error recording payment', 'error')
    } finally {
      setSavingPayment(false)
    }
  }

  // Soft Cancel Invoice
  async function handleConfirmCancel() {
    if (!cancelReason.trim()) {
      showToast(isRtl ? 'سبب الإلغاء مطلوب' : 'Cancellation reason is required', 'error')
      return
    }
    setCancelling(true)
    try {
      await supabase.from('invoices').update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
        cancellation_reason: cancelReason,
        outstanding_balance: 0,
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }).eq('id', data.id)

      showToast(isRtl ? 'تم إلغاء الفاتورة' : 'Invoice cancelled', 'warning')
      setShowCancelModal(false)
      await loadDetails()
      onSaved()
    } catch (err: any) {
      showToast(err.message || 'Error cancelling invoice', 'error')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <>
      {showPrint && (
        <PrintReceipt invoice={data} items={items} salonName={salonName} lang={lang} onClose={() => setShowPrint(false)} />
      )}

      {/* Record Payment Modal */}
      {showPaymentModal && (
        <Modal
          title={isRtl ? 'تسجيل دفعة للفاتورة' : 'Record Invoice Payment'}
          subtitle={`${data.invoice_number} • ${data.customer_name}`}
          onClose={() => setShowPaymentModal(false)}
          size="md"
        >
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/8 space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-white/50">{isRtl ? 'إجمالي الفاتورة' : 'Invoice Total'}</span><span className="font-bold text-white">{Number(data.total).toLocaleString()} {cur}</span></div>
              <div className="flex justify-between"><span className="text-white/50">{isRtl ? 'المدفوع سابقاً' : 'Previously Paid'}</span><span className="font-bold text-emerald-400">{paidTotal.toLocaleString()} {cur}</span></div>
              <div className="flex justify-between font-semibold border-t border-white/8 pt-2 text-sm">
                <span className="text-white">{isRtl ? 'المتبقي المستحق' : 'Remaining Balance'}</span>
                <span className="text-amber-400">{remainingBalance.toLocaleString()} {cur}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'مبلغ الدفعة *' : 'Payment Amount *'}</label>
              <Input
                type="number"
                placeholder={remainingBalance.toString()}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                dir="ltr"
              />
              <button
                type="button"
                onClick={() => setPayAmount(remainingBalance.toString())}
                className="mt-1 text-[11px] text-[#E11D6A] hover:underline"
              >
                {isRtl ? 'دفع كامل المبلغ المتبقي' : 'Pay full remaining balance'} ({remainingBalance} {cur})
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'طريقة الدفع *' : 'Payment Method *'}</label>
              <Select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                options={Object.entries(paymentMethodLabels).map(([k, v]) => ({ value: k, label: v[isRtl ? 'ar' : 'en'] }))}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/70 mb-1.5">{isRtl ? 'ملاحظات الدفعة' : 'Payment Notes'}</label>
              <textarea
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder={isRtl ? 'ملاحظات إضافية، مرجع التحويل...' : 'Additional notes, reference code...'}
                className="input-field w-full rounded-xl p-3 text-sm min-h-20"
                style={{ fontFamily: ff }}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="primary" size="md" onClick={handleRecordPayment} loading={savingPayment} fullWidth>
                {isRtl ? 'تأكيد الدفعة' : 'Confirm Payment'}
              </Button>
              <Button variant="ghost" size="md" onClick={() => setShowPaymentModal(false)} disabled={savingPayment} fullWidth>
                {isRtl ? 'إلغاء' : 'Cancel'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <Modal
          title={isRtl ? 'إلغاء الفاتورة' : 'Cancel Invoice'}
          subtitle={`${data.invoice_number} • ${data.customer_name}`}
          onClose={() => setShowCancelModal(false)}
          size="md"
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-start gap-2.5">
              <Icon name="warning" size={16} color="#F87171" className="shrink-0 mt-0.5" />
              <span>{isRtl ? 'سيتم تغيير حالة الفاتورة إلى ملغية ولن تؤثر في إجمالي الإيرادات النشطة. هذه العملية محميّة وتتطلب تبريراً.' : 'This will mark the invoice as Cancelled and exclude it from active revenue. Reason is required.'}</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/80 mb-1.5">{isRtl ? 'سبب الإلغاء (مطلوب) *' : 'Cancellation Reason (Required) *'}</label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder={isRtl ? 'أدخل سبب إلغاء هذه الفاتورة...' : 'Enter cancellation reason...'}
                className="input-field w-full rounded-xl p-3 text-sm min-h-24"
                style={{ fontFamily: ff }}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="danger" size="md" onClick={handleConfirmCancel} loading={cancelling} fullWidth>
                {isRtl ? 'إلغاء الفاتورة الآن' : 'Cancel Invoice Now'}
              </Button>
              <Button variant="ghost" size="md" onClick={() => setShowCancelModal(false)} disabled={cancelling} fullWidth>
                {isRtl ? 'التراجع' : 'Go Back'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Main Invoice View Modal */}
      <Modal onClose={onClose} size="xl" className="overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-white/50">{isRtl ? 'جارٍ تحميل تفاصيل الفاتورة...' : 'Loading invoice details...'}</div>
        ) : (
          <div className="space-y-5" dir={isRtl ? 'rtl' : 'ltr'}>
            {/* Header Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/8">
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-lg font-bold text-white">{data.invoice_number}</span>
                  <Badge variant={statusVariants[data.status] || 'neutral'} dot>
                    {data.status.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-xs text-white/40 mt-1" style={{ fontFamily: ff }}>
                  {isRtl ? 'تاريخ الإنشاء' : 'Created'}: {new Date(data.created_at).toLocaleString(isRtl ? 'ar-SA' : 'en-US')}
                </p>
              </div>

              {/* Header Actions */}
              <div className="flex items-center gap-2 flex-wrap">
                <Button variant="outline" size="sm" onClick={() => setShowPrint(true)} icon={<Icon name="print" size={15} />}>
                  {isRtl ? 'طباعة' : 'Print'}
                </Button>
                {data.status !== 'cancelled' && remainingBalance > 0 && (
                  <Button variant="primary" size="sm" onClick={() => { setPayAmount(remainingBalance.toString()); setShowPaymentModal(true) }} icon={<Icon name="money" size={15} />}>
                    {isRtl ? 'تسجيل دفعة' : 'Record Payment'}
                  </Button>
                )}
                {data.status !== 'cancelled' && (
                  <Button variant="danger" size="sm" onClick={() => setShowCancelModal(true)} icon={<Icon name="x" size={15} />}>
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </Button>
                )}
              </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Customer Card */}
              <div className="p-4 rounded-2xl bg-white/4 border border-white/6 space-y-2">
                <div className="text-[11px] font-semibold text-white/40 uppercase tracking-wider">{isRtl ? 'معلومات العميل' : 'Customer Info'}</div>
                <div className="text-sm font-bold text-white">{data.customer_name}</div>
                <div className="text-xs text-white/50">{isRtl ? 'رقم العميل' : 'Customer ID'}: {data.customer_id || 'Walk-in'}</div>
              </div>

              {/* Status & Balance Card */}
              <div className="p-4 rounded-2xl bg-white/4 border border-white/6 space-y-2">
                <div className="text-[11px] font-semibold text-white/40 uppercase tracking-wider">{isRtl ? 'طريقة الدفع والرصيد' : 'Payment & Balance'}</div>
                <div className="flex justify-between text-xs">
                  <span className="text-white/60">{isRtl ? 'الطريقة الأساسية' : 'Primary Method'}</span>
                  <span className="font-semibold text-white">{paymentMethodLabels[data.payment_method]?.[isRtl ? 'ar' : 'en'] || data.payment_method}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-white/60">{isRtl ? 'الرصيد المستحق' : 'Outstanding Balance'}</span>
                  <span className="font-bold text-amber-400">{remainingBalance.toLocaleString()} {cur}</span>
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="rounded-2xl bg-white/4 border border-white/6 overflow-hidden">
              <div className="p-4 border-b border-white/6 flex items-center justify-between">
                <h4 className="text-sm font-semibold text-white">{isRtl ? 'تفاصيل العناصر والخدمات' : 'Line Items'}</h4>
                <span className="text-xs text-white/40">{items.length} {isRtl ? 'عنصر' : 'items'}</span>
              </div>
              {items.length === 0 ? (
                <div className="p-6 text-center text-xs text-white/40">{isRtl ? 'لا توجد عناصر مفصلة لهذه الفاتورة' : 'No line items recorded for this invoice'}</div>
              ) : (
                <div className="table-responsive-container">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-white/5 border-b border-white/6">
                      <tr>
                        <th className="p-3 text-start text-white/40 font-medium">{isRtl ? 'الوصف' : 'Description'}</th>
                        <th className="p-3 text-center text-white/40 font-medium">{isRtl ? 'الكمية' : 'Qty'}</th>
                        <th className="p-3 text-end text-white/40 font-medium">{isRtl ? 'سعر الوحدة' : 'Unit Price'}</th>
                        <th className="p-3 text-end text-white/40 font-medium">{isRtl ? 'الضريبة (15%)' : 'Tax (15%)'}</th>
                        <th className="p-3 text-end text-white/40 font-medium">{isRtl ? 'الإجمالي' : 'Total'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/4">
                      {items.map((it) => (
                        <tr key={it.id} className="hover:bg-white/2">
                          <td className="p-3 font-medium text-white">{it.description}</td>
                          <td className="p-3 text-center text-white/70">{it.quantity}</td>
                          <td className="p-3 text-end text-white/70">{Number(it.unit_price).toLocaleString()} {cur}</td>
                          <td className="p-3 text-end text-white/50">{Number(it.tax || 0).toLocaleString()} {cur}</td>
                          <td className="p-3 text-end font-semibold text-emerald-400">{Number(it.total).toLocaleString()} {cur}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Financial Summary */}
            <div className="p-4 rounded-2xl bg-white/4 border border-white/6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-1 text-xs text-white/50">
                <div>{isRtl ? 'الفوترة الإلكترونية' : 'E-Invoicing'}: <span className="text-amber-400 font-semibold">{isRtl ? 'قيد التطوير' : 'Under Development'}</span></div>
                <div>{isRtl ? 'حالة الضريبة' : 'Tax Rate'}: 15% VAT</div>
              </div>

              <div className="w-full sm:w-64 space-y-2 text-xs">
                <div className="flex justify-between text-white/60"><span>{isRtl ? 'المجموع الفرعي' : 'Subtotal'}</span><span>{Number(data.subtotal).toLocaleString()} {cur}</span></div>
                {Number(data.discount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-400"><span>{isRtl ? 'الخصم' : 'Discount'}</span><span>-{Number(data.discount).toLocaleString()} {cur}</span></div>
                )}
                <div className="flex justify-between text-white/60"><span>{isRtl ? 'الضريبة (15%)' : 'VAT (15%)'}</span><span>{Number(data.vat || 0).toLocaleString()} {cur}</span></div>
                <div className="flex justify-between text-sm font-bold text-white border-t border-white/10 pt-2">
                  <span>{isRtl ? 'الإجمالي الكلي' : 'Grand Total'}</span>
                  <span className="text-[#E11D6A]">{Number(data.total).toLocaleString()} {cur}</span>
                </div>
                <div className="flex justify-between text-xs text-emerald-400 pt-1">
                  <span>{isRtl ? 'المدفوع حتى الآن' : 'Total Paid'}</span>
                  <span>{paidTotal.toLocaleString()} {cur}</span>
                </div>
              </div>
            </div>

            {/* Payment History List */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-white/70 uppercase tracking-wider">{isRtl ? 'سجل الدفعات المسجلة' : 'Payment History'} ({payments.length})</h4>
              {payments.length === 0 ? (
                <div className="p-4 rounded-xl bg-white/2 text-center text-xs text-white/40">{isRtl ? 'لم يتم تسجيل أي دفعات بعد' : 'No payments recorded yet'}</div>
              ) : (
                <div className="space-y-2">
                  {payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-white/4 border border-white/6 text-xs">
                      <div>
                        <div className="font-semibold text-white">{paymentMethodLabels[p.payment_method]?.[isRtl ? 'ar' : 'en'] || p.payment_method}</div>
                        <div className="text-white/40 text-[11px]">{new Date(p.created_at).toLocaleString(isRtl ? 'ar-SA' : 'en-US')} {p.notes ? `• ${p.notes}` : ''}</div>
                      </div>
                      <div className="font-bold text-emerald-400 text-sm">+{Number(p.amount).toLocaleString()} {cur}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Audit / Cancellation info if exists */}
            {data.status === 'cancelled' && (
              <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-xs space-y-1.5">
                <div className="font-semibold text-red-300">{isRtl ? 'معلومات الإلغاء' : 'Cancellation Details'}</div>
                <div className="text-white/70">{isRtl ? 'سبب الإلغاء' : 'Reason'}: {data.cancellation_reason || 'N/A'}</div>
                <div className="text-white/40 text-[11px]">{isRtl ? 'تاريخ الإلغاء' : 'Cancelled Date'}: {data.cancelled_at ? new Date(data.cancelled_at).toLocaleString() : 'N/A'}</div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  )
}

// ── Invoices Main Page ────────────────────────────────────────────────────────
export default function InvoicesPage({ lang }: Props) {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'paid' | 'unpaid' | 'cancelled' | 'refunded'>('all')
  const [search, setSearch] = useState('')
  const [printInvoice, setPrintInvoice] = useState<Invoice | null>(null)
  const [printItems, setPrintItems] = useState<InvoiceItem[]>([])
  const [detailInvoice, setDetailInvoice] = useState<Invoice | null>(null)
  const [salonName, setSalonName] = useState('Salonix')
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'

  async function load() {
    setLoading(true)
    const [invRes, settingsRes, customersRes] = await Promise.all([
      supabase.from('invoices').select('*').order('created_at', { ascending: false }),
      supabase.from('salon_settings').select('salon_name_ar, salon_name_en').limit(1).maybeSingle(),
      supabase.from('customers').select('*').order('name'),
    ])
    setInvoices(invRes.data ?? [])
    setCustomers(customersRes.data ?? [])
    if (settingsRes.data) setSalonName(isRtl ? settingsRes.data.salon_name_ar : settingsRes.data.salon_name_en)
    setLoading(false)
  }

  useEffect(() => { load() }, [lang])

  async function handleDirectPrint(inv: Invoice) {
    const { data: items } = await supabase.from('invoice_items').select('*').eq('invoice_id', inv.id)
    setPrintItems(items ?? [])
    setPrintInvoice(inv)
  }

  // Calculations excluding cancelled
  const activeInvoices = invoices.filter(i => i.status !== 'cancelled')
  const filtered = invoices.filter(i => {
    const matchFilter = filter === 'all' ? true : i.status === filter
    const matchSearch = i.invoice_number.toLowerCase().includes(search.toLowerCase()) || i.customer_name.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  const totalCollected = invoices.filter(i => i.status === 'paid').reduce((a, b) => a + Number(b.total), 0)
  const totalOutstanding = activeInvoices.reduce((a, b) => a + Number(b.outstanding_balance || 0), 0)
  const totalCancelled = invoices.filter(i => i.status === 'cancelled').reduce((a, b) => a + Number(b.total), 0)

  const filterTabs = [
    { k: 'all', label: isRtl ? 'الكل' : 'All' },
    { k: 'paid', label: isRtl ? 'مدفوعة' : 'Paid' },
    { k: 'unpaid', label: isRtl ? 'غير مدفوعة' : 'Unpaid' },
    { k: 'cancelled', label: isRtl ? 'ملغاة' : 'Cancelled' },
  ]

  return (
    <div className="space-y-5" dir={isRtl ? 'rtl' : 'ltr'}>
      {printInvoice && (
        <PrintReceipt invoice={printInvoice} items={printItems} salonName={salonName} lang={lang} onClose={() => setPrintInvoice(null)} />
      )}

      {detailInvoice && (
        <InvoiceDetailModal
          invoice={detailInvoice}
          salonName={salonName}
          lang={lang}
          onClose={() => setDetailInvoice(null)}
          onSaved={() => { load(); setDetailInvoice(null) }}
        />
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-white font-bold text-2xl" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isRtl ? 'الفواتير والحسابات' : 'Invoices & Financials'}
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-xs text-white/50" style={{ fontFamily: ff }}>
              {invoices.length} {isRtl ? 'فاتورة مسجلة' : 'total invoices'}
            </p>
            <Badge variant="warning" dot className="text-[10px]">
              {isRtl ? 'الفوترة قيد التطوير' : 'E-Invoicing Under Dev'}
            </Badge>
          </div>
        </div>
      </div>

      {/* Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="text-xs text-white/50 mb-1">{isRtl ? 'إجمالي المقبوضات' : 'Total Collected'}</div>
          <div className="text-2xl font-bold text-emerald-400" style={{ fontFamily: 'Playfair Display, serif' }}>
            {totalCollected.toLocaleString()} {cur}
          </div>
          <div className="text-[11px] text-emerald-400/70 mt-1">{isRtl ? 'فواتير مكتملة الدفع' : 'Paid invoices'}</div>
        </Card>

        <Card className="p-4">
          <div className="text-xs text-white/50 mb-1">{isRtl ? 'المبالغ المتبقية المستحقة' : 'Outstanding Balance'}</div>
          <div className="text-2xl font-bold text-amber-400" style={{ fontFamily: 'Playfair Display, serif' }}>
            {totalOutstanding.toLocaleString()} {cur}
          </div>
          <div className="text-[11px] text-amber-400/70 mt-1">{isRtl ? 'ذمم مدينة معلقة' : 'Pending balance'}</div>
        </Card>

        <Card className="p-4">
          <div className="text-xs text-white/50 mb-1">{isRtl ? 'الفواتير الملغاة' : 'Cancelled Invoices'}</div>
          <div className="text-2xl font-bold text-red-400" style={{ fontFamily: 'Playfair Display, serif' }}>
            {totalCancelled.toLocaleString()} {cur}
          </div>
          <div className="text-[11px] text-red-400/70 mt-1">{isRtl ? 'مستبعدة من الأرباح' : 'Excluded from revenue'}</div>
        </Card>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {filterTabs.map((t) => (
            <button
              key={t.k}
              onClick={() => setFilter(t.k as any)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                filter === t.k
                  ? 'bg-[#E11D6A] text-white shadow-lg shadow-[#E11D6A]/20'
                  : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
              }`}
              style={{ fontFamily: ff }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search input */}
        <div className="w-full sm:w-64">
          <Input
            placeholder={isRtl ? 'بحث برقم الفاتورة أو العميل...' : 'Search by invoice # or customer...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={<Icon name="search" size={15} />}
          />
        </div>
      </div>

      {/* Invoices List / Table */}
      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-white/50">{isRtl ? 'جارٍ تحميل الفواتير...' : 'Loading invoices...'}</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Icon name="invoice" size={40} color="rgba(255,255,255,0.2)" className="mx-auto mb-3" />
            <h3 className="text-white font-semibold text-base mb-1">{isRtl ? 'لا توجد فواتير' : 'No invoices found'}</h3>
            <p className="text-xs text-white/40">{isRtl ? 'جرب تغيير فلاتر البحث' : 'Try changing search filters'}</p>
          </div>
        ) : (
          <div className="table-responsive-container">
            <table className="w-full text-xs text-start">
              <thead className="bg-white/4 border-b border-white/6">
                <tr>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'رقم الفاتورة' : 'Invoice #'}</th>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'العميل' : 'Customer'}</th>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'طريقة الدفع' : 'Payment Method'}</th>
                  <th className="p-3.5 text-end text-white/40 font-semibold">{isRtl ? 'الإجمالي' : 'Total'}</th>
                  <th className="p-3.5 text-end text-white/40 font-semibold">{isRtl ? 'المتبقي' : 'Remaining'}</th>
                  <th className="p-3.5 text-center text-white/40 font-semibold">{isRtl ? 'الحالة' : 'Status'}</th>
                  <th className="p-3.5 text-start text-white/40 font-semibold">{isRtl ? 'التاريخ' : 'Date'}</th>
                  <th className="p-3.5 text-center text-white/40 font-semibold">{isRtl ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/4">
                {filtered.map((inv) => {
                  const rem = Math.max(Number(inv.total || 0) - (inv.status === 'paid' ? Number(inv.total || 0) : 0), 0)
                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-white/3 transition-colors cursor-pointer"
                      onClick={() => setDetailInvoice(inv)}
                    >
                      <td className="p-3.5 font-mono font-bold text-white">{inv.invoice_number}</td>
                      <td className="p-3.5 font-semibold text-white">{inv.customer_name}</td>
                      <td className="p-3.5 text-white/70">
                        <span className="px-2 py-0.5 rounded-lg bg-white/5 border border-white/8 text-[11px]">
                          {paymentMethodLabels[inv.payment_method]?.[isRtl ? 'ar' : 'en'] || inv.payment_method}
                        </span>
                      </td>
                      <td className="p-3.5 text-end font-bold text-emerald-400">{Number(inv.total).toLocaleString()} {cur}</td>
                      <td className="p-3.5 text-end font-bold text-amber-400">{Number(inv.outstanding_balance ?? rem).toLocaleString()} {cur}</td>
                      <td className="p-3.5 text-center">
                        <Badge variant={statusVariants[inv.status] || 'neutral'} dot>
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-white/40">{new Date(inv.created_at).toLocaleDateString(isRtl ? 'ar-SA' : 'en-US')}</td>
                      <td className="p-3.5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setDetailInvoice(inv)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                            title={isRtl ? 'عرض التفاصيل' : 'View Details'}
                          >
                            <Icon name="eye" size={14} />
                          </button>
                          <button
                            onClick={() => handleDirectPrint(inv)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                            title={isRtl ? 'طباعة' : 'Print'}
                          >
                            <Icon name="print" size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

