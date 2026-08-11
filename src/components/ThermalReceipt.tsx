import type { Lang, Invoice, InvoiceItem } from '../lib/supabase'
import Icon from './Icon'
import { Button, Modal } from './ui'

interface Props {
  invoice: Invoice
  items: InvoiceItem[]
  salonName: string
  crNumber?: string
  phone?: string
  lang: Lang
  onClose: () => void
}

const PAYMENT_LABELS: Record<string, { ar: string; en: string }> = {
  card: { ar: 'بطاقة مدى / شبكة', en: 'Card' },
  cash: { ar: 'نقداً (كاش)', en: 'Cash' },
  transfer: { ar: 'تحويل بنكي', en: 'Bank Transfer' },
  stcpay: { ar: 'STC Pay', en: 'STC Pay' },
  tabby: { ar: 'تابي (Tabby)', en: 'Tabby' },
}

export function printThermalReceipt(invoice: Invoice, items: InvoiceItem[], salonName: string, crNumber?: string, phone?: string, lang: Lang = 'ar') {
  const isRtl = lang === 'ar'
  const cur = isRtl ? 'ر.س' : 'SAR'
  const vatRateStr = Number(invoice.vat || 0) > 0 ? '15%' : '0%'

  const itemsRows = items.length === 0
    ? `<tr><td colspan="3" style="text-align:center;padding:8px 0;color:#666;font-style:italic;">${isRtl ? 'خدمات مبيعات عامة' : 'General Sales'}</td></tr>`
    : items.map(it => `
        <tr style="border-bottom: 1px dashed #eee;">
          <td style="padding: 6px 0; font-weight: 600; text-align: ${isRtl ? 'right' : 'left'}; color: #111;">${it.description}</td>
          <td style="padding: 6px 0; text-align: center; color: #444; font-family: monospace;">x${it.quantity}</td>
          <td style="padding: 6px 0; text-align: ${isRtl ? 'left' : 'right'}; font-weight: 700; color: #111;">${Number(it.total).toFixed(2)} ${cur}</td>
        </tr>
      `).join('')

  const printWin = window.open('', '_blank', 'width=420,height=680,left=300,top=100')
  if (!printWin) {
    alert(isRtl ? 'يرجى السماح بالنوافذ المنبثقة للطباعة' : 'Please allow popups to print receipt')
    return
  }

  const html = `
    <!DOCTYPE html>
    <html dir="${isRtl ? 'rtl' : 'ltr'}">
    <head>
      <meta charset="UTF-8">
      <title>Receipt_${invoice.invoice_number}</title>
      <style>
        @page {
          size: 80mm auto;
          margin: 0;
        }
        @media print {
          html, body {
            width: 80mm;
            margin: 0 auto;
            padding: 0;
            background: #ffffff !important;
            color: #000000 !important;
          }
          .no-print { display: none !important; }
        }
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body {
          font-family: ${isRtl ? "'Noto Sans Arabic', 'Segoe UI', Arial, sans-serif" : "'Outfit', 'Segoe UI', Arial, sans-serif"};
          direction: ${isRtl ? 'rtl' : 'ltr'};
          background: #ffffff;
          color: #000000;
          width: 80mm;
          max-width: 100%;
          padding: 15px 12px;
          margin: 0 auto;
          font-size: 11px;
          line-height: 1.4;
        }
        .center { text-align: center; }
        .logo-box {
          width: 44px;
          height: 44px;
          background: #E11D6A;
          color: #ffffff;
          border-radius: 10px;
          margin: 0 auto 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 22px;
          line-height: 44px;
          text-align: center;
        }
        .title {
          font-size: 16px;
          font-weight: 800;
          color: #000000;
          margin-bottom: 2px;
        }
        .subtitle {
          font-size: 11px;
          color: #555555;
          font-weight: 600;
        }
        .dash {
          border-top: 1px dashed #777777;
          margin: 8px 0;
        }
        .thick-dash {
          border-top: 2px solid #000000;
          margin: 8px 0;
        }
        .row {
          display: flex;
          justify-content: space-between;
          padding: 2.5px 0;
          font-size: 11px;
        }
        .label { color: #555555; }
        .val { font-weight: 700; color: #000000; }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 6px 0;
        }
        th {
          font-size: 10px;
          color: #555555;
          border-bottom: 1.5px solid #000000;
          padding-bottom: 4px;
          text-align: ${isRtl ? 'right' : 'left'};
        }
        .total-row {
          font-size: 14px;
          font-weight: 900;
          color: #E11D6A;
          padding-top: 4px;
        }
        .status-badge {
          display: inline-block;
          padding: 3px 10px;
          border-radius: 4px;
          font-weight: 800;
          font-size: 10px;
          background: #000000;
          color: #ffffff;
          margin: 6px 0;
          letter-spacing: 0.5px;
        }
        .qr-box {
          width: 80px;
          height: 80px;
          margin: 8px auto 4px;
          border: 1px solid #333333;
          padding: 4px;
          border-radius: 6px;
          background: #ffffff;
        }
      </style>
    </head>
    <body>
      <div class="center">
        <div class="logo-box">S</div>
        <div class="title">${salonName}</div>
        <div class="subtitle">${isRtl ? 'فاتورة ضريبية مبسطة' : 'Simplified Tax Invoice'}</div>
        ${crNumber ? `<div style="font-size:10px;color:#666;">${isRtl ? 'س.ت:' : 'CR:'} ${crNumber}</div>` : ''}
        ${phone ? `<div style="font-size:10px;color:#666;">${phone}</div>` : ''}
      </div>

      <div class="dash"></div>

      <div class="row"><span class="label">${isRtl ? 'رقم الفاتورة:' : 'Invoice No:'}</span><span class="val" style="font-family:monospace;">${invoice.invoice_number}</span></div>
      <div class="row"><span class="label">${isRtl ? 'التاريخ والوقت:' : 'Date & Time:'}</span><span class="val">${new Date(invoice.created_at || Date.now()).toLocaleString(isRtl ? 'ar-SA' : 'en-US')}</span></div>
      <div class="row"><span class="label">${isRtl ? 'اسم العميل:' : 'Customer:'}</span><span class="val">${invoice.customer_name}</span></div>
      <div class="row"><span class="label">${isRtl ? 'طريقة الدفع:' : 'Payment Method:'}</span><span class="val">${PAYMENT_LABELS[invoice.payment_method]?.[isRtl ? 'ar' : 'en'] || invoice.payment_method}</span></div>

      <div class="dash"></div>

      <table>
        <thead>
          <tr>
            <th style="width:55%;">${isRtl ? 'الوصف' : 'Description'}</th>
            <th style="width:15%;text-align:center;">${isRtl ? 'الكمية' : 'Qty'}</th>
            <th style="width:30%;text-align:${isRtl ? 'left' : 'right'};">${isRtl ? 'الإجمالي' : 'Total'}</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>

      <div class="dash"></div>

      <div class="row"><span class="label">${isRtl ? 'المجموع الفرعي:' : 'Subtotal:'}</span><span class="val">${Number(invoice.subtotal).toFixed(2)} ${cur}</span></div>
      ${Number(invoice.discount || 0) > 0 ? `<div class="row"><span class="label">${isRtl ? 'الخصم:' : 'Discount:'}</span><span class="val" style="color:#d97706;">-${Number(invoice.discount).toFixed(2)} ${cur}</span></div>` : ''}
      <div class="row"><span class="label">${isRtl ? `الضريبة (${vatRateStr}):` : `VAT (${vatRateStr}):`}</span><span class="val">${Number(invoice.vat || 0).toFixed(2)} ${cur}</span></div>

      <div class="thick-dash"></div>

      <div class="row total-row">
        <span>${isRtl ? 'الإجمالي الكلي:' : 'Grand Total:'}</span>
        <span>${Number(invoice.total).toFixed(2)} ${cur}</span>
      </div>

      <div class="center" style="margin-top:10px;">
        <span class="status-badge">${(invoice.status || 'PAID').toUpperCase()}</span>
        <div class="qr-box">
          <svg viewBox="0 0 100 100" fill="#000" style="width:100%;height:100%;">
            <path d="M10 10h30v30H10zM15 15v20h20V15zM20 20h10v10H20zM60 10h30v30H60zM65 15v20h20V15zM70 20h10v10H70zM10 60h30v30H10zM15 65v20h20V65zM20 70h10v10H20zM50 50h10v10H50zM70 50h20v10H70zM50 70h20v20H50zM80 80h10v10H80z"/>
          </svg>
        </div>
        <div style="font-size:10px;color:#555;margin-top:4px;">${isRtl ? 'شكراً لزيارتكم — صالونيكس' : 'Thank you — Salonix'}</div>
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.focus();
            window.print();
          }, 300);
        };
      </script>
    </body>
    </html>
  `

  printWin.document.open()
  printWin.document.write(html)
  printWin.document.close()
}

export function ThermalReceipt({ invoice, items, salonName, crNumber, phone, lang, onClose }: Props) {
  const isRtl = lang === 'ar'
  const ff = isRtl ? 'Noto Sans Arabic, Outfit, sans-serif' : 'Outfit, sans-serif'
  const cur = isRtl ? 'ر.س' : 'SAR'

  function handleTriggerPrint() {
    printThermalReceipt(invoice, items, salonName, crNumber, phone, lang)
  }

  function handleShareWhatsApp() {
    const text = isRtl
      ? `مرحباً ${invoice.customer_name}، فاتورتك من ${salonName}:\nرقم الفاتورة: ${invoice.invoice_number}\nالإجمالي: ${invoice.total} ر.س\nشكراً لزيارتكم!`
      : `Hello ${invoice.customer_name}, your receipt from ${salonName}:\nInvoice #: ${invoice.invoice_number}\nTotal: ${invoice.total} SAR\nThank you!`
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`
    window.open(url, '_blank')
  }

  const vatRateStr = Number(invoice.vat || 0) > 0 ? '15%' : '0%'

  return (
    <Modal title={isRtl ? 'معاينة وطباعة الفاتورة' : 'Print & Preview Receipt'} onClose={onClose} size="md">
      <div className="space-y-4" dir={isRtl ? 'rtl' : 'ltr'}>
        {/* On-Screen Luxury Thermal Paper Card */}
        <div
          className="mx-auto w-[300px] bg-white text-slate-900 p-5 rounded-2xl shadow-2xl border border-slate-200 select-none"
          style={{ fontFamily: ff }}
        >
          {/* Header & Logo */}
          <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-300">
            <div className="w-12 h-12 bg-[#E11D6A] text-white rounded-2xl flex items-center justify-center font-bold text-xl mx-auto mb-2 shadow-md shadow-[#E11D6A]/30">
              S
            </div>
            <h2 className="font-bold text-base text-slate-900 tracking-tight">{salonName}</h2>
            <p className="text-[11px] text-slate-500 font-semibold uppercase">{isRtl ? 'فاتورة ضريبية مبسطة' : 'Simplified Tax Invoice'}</p>
            {crNumber && <p className="text-[10px] text-slate-400 font-mono">{isRtl ? 'س.ت:' : 'CR:'} {crNumber}</p>}
            {phone && <p className="text-[10px] text-slate-400 font-mono">{phone}</p>}
          </div>

          {/* Invoice Meta */}
          <div className="py-2.5 space-y-1 text-xs border-b border-dashed border-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-500">{isRtl ? 'رقم الفاتورة:' : 'Invoice No:'}</span>
              <span className="font-mono font-bold text-slate-900">{invoice.invoice_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{isRtl ? 'التاريخ والوقت:' : 'Date & Time:'}</span>
              <span className="font-medium text-slate-700">
                {new Date(invoice.created_at || Date.now()).toLocaleString(isRtl ? 'ar-SA' : 'en-US', {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{isRtl ? 'العميل:' : 'Customer:'}</span>
              <span className="font-bold text-slate-900">{invoice.customer_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{isRtl ? 'طريقة الدفع:' : 'Payment:'}</span>
              <span className="font-semibold text-slate-800">
                {PAYMENT_LABELS[invoice.payment_method]?.[isRtl ? 'ar' : 'en'] || invoice.payment_method}
              </span>
            </div>
          </div>

          {/* Items Table */}
          <div className="py-3 border-b border-dashed border-slate-300">
            <div className="grid grid-cols-12 text-[10px] font-bold text-slate-400 uppercase mb-1.5 pb-1 border-b border-slate-200">
              <span className="col-span-6">{isRtl ? 'الوصف' : 'Description'}</span>
              <span className="col-span-2 text-center">{isRtl ? 'الكمية' : 'Qty'}</span>
              <span className="col-span-4 text-end">{isRtl ? 'الإجمالي' : 'Total'}</span>
            </div>

            <div className="space-y-1.5 text-xs">
              {items.length === 0 ? (
                <div className="text-center py-2 text-slate-400 text-[11px]">{isRtl ? 'فاتورة مباشرة' : 'Direct Invoice'}</div>
              ) : (
                items.map((it) => (
                  <div key={it.id} className="grid grid-cols-12 text-xs items-center">
                    <span className="col-span-6 font-medium text-slate-800 truncate">{it.description}</span>
                    <span className="col-span-2 text-center text-slate-500 font-mono">x{it.quantity}</span>
                    <span className="col-span-4 text-end font-semibold text-slate-900">{Number(it.total).toFixed(2)} {cur}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Financial Totals */}
          <div className="py-2.5 space-y-1 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>{isRtl ? 'المجموع الفرعي:' : 'Subtotal:'}</span>
              <span>{Number(invoice.subtotal).toFixed(2)} {cur}</span>
            </div>

            {Number(invoice.discount || 0) > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>{isRtl ? 'الخصم:' : 'Discount:'}</span>
                <span>-{Number(invoice.discount).toFixed(2)} {cur}</span>
              </div>
            )}

            <div className="flex justify-between text-slate-600">
              <span>{isRtl ? `الضريبة (${vatRateStr}):` : `VAT (${vatRateStr}):`}</span>
              <span>{Number(invoice.vat || 0).toFixed(2)} {cur}</span>
            </div>

            <div className="flex justify-between text-sm font-bold text-slate-900 border-t-2 border-slate-900 pt-2 mt-1">
              <span>{isRtl ? 'الإجمالي الكلي:' : 'Grand Total:'}</span>
              <span className="text-[#E11D6A] text-base">{Number(invoice.total).toFixed(2)} {cur}</span>
            </div>
          </div>

          {/* QR Code Mockup & Footer */}
          <div className="pt-3 border-t border-dashed border-slate-300 text-center space-y-2">
            <div className="w-20 h-20 mx-auto bg-slate-100 p-1.5 rounded-xl border border-slate-300 flex items-center justify-center">
              <svg className="w-full h-full text-slate-800" viewBox="0 0 100 100" fill="currentColor">
                <path d="M10 10h30v30H10zM15 15v20h20V15zM20 20h10v10H20zM60 10h30v30H60zM65 15v20h20V15zM70 20h10v10H70zM10 60h30v30H10zM15 65v20h20V65zM20 70h10v10H20zM50 50h10v10H50zM70 50h20v10H70zM50 70h20v20H50zM80 80h10v10H80z" />
              </svg>
            </div>
            <p className="text-[10px] text-slate-400">{isRtl ? 'رمز الفوترة الإلكترونية المعتمد' : 'ZATCA E-Invoice QR Code'}</p>
            <p className="text-[11px] font-semibold text-slate-700">{isRtl ? 'شكراً لزيارتكم — صالونيكس' : 'Thank you for visiting — Salonix'}</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-white/8">
          <Button
            variant="primary"
            size="md"
            onClick={handleTriggerPrint}
            icon={<Icon name="print" size={16} />}
            className="flex-1"
          >
            {isRtl ? '🖨️ طباعة الآن (Thermal Print)' : '🖨️ Print Now'}
          </Button>

          <Button
            variant="outline"
            size="md"
            onClick={handleShareWhatsApp}
            icon={<Icon name="whatsapp" size={16} />}
            className="flex-1"
          >
            {isRtl ? 'مشاركة عبر الواتساب' : 'Share WhatsApp'}
          </Button>

          <Button variant="ghost" size="md" onClick={onClose}>
            {isRtl ? 'إغلاق' : 'Close'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
