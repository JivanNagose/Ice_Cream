import { useState } from 'react'
import { Printer, X, Share2, FileText, Receipt } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import {
  formatDate,
  formatINR,
  numberToIndianWords,
  STATE_CODES,
  buildWhatsAppLink,
} from '../../utils/formatters'

export default function InvoicePrintModal({ doc, settings, docTitle = 'TAX INVOICE', onClose }) {
  const [format, setFormat] = useState('a4') // 'a4' | 'thermal'
  if (!doc) return null

  const balance = Math.max(0, Number(doc.grandTotal || 0) - Number(doc.paidAmount || 0))
  const stateCode = STATE_CODES[settings.state] || '24'
  const partyStateCode = STATE_CODES[doc.partyState] || stateCode
  const upiAmount = balance > 0 ? balance : doc.grandTotal
  const upiUri = `upi://pay?pa=${encodeURIComponent(settings.upiId || 'agency@upi')}&pn=${encodeURIComponent(
    settings.businessName
  )}&am=${Number(upiAmount || 0).toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Bill ${doc.number}`)}`

  const waText = `Hello ${doc.partyName},\n\nInvoice: ${doc.number}\nDate: ${formatDate(
    doc.date
  )}\nTotal Amount: ${formatINR(doc.grandTotal)}\nPaid: ${formatINR(
    doc.paidAmount
  )}\nBalance Due: ${formatINR(balance)}\n\nPay via UPI: ${settings.upiId}\n\nThank you for your business!\n— ${
    settings.businessName
  }`

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-[2px] flex flex-col items-center overflow-y-auto p-3 sm:p-6">
      {/* Toolbar (hidden on print) */}
      <div className="no-print w-full max-w-4xl bg-white rounded-xl shadow-lg border border-slate-200 px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFormat('a4')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              format === 'a4'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> A4 GST Invoice
          </button>
          <button
            type="button"
            onClick={() => setFormat('thermal')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              format === 'thermal'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" /> Thermal (3&quot;)
          </button>
        </div>
        <div className="flex items-center gap-2">
          {doc.partyPhone && (
            <a
              href={buildWhatsAppLink(doc.partyPhone, waText)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Share2 className="w-3.5 h-3.5" /> WhatsApp Share
            </a>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
          >
            <Printer className="w-3.5 h-3.5" /> Print / Save PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close print preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Printable Sheet */}
      {format === 'a4' ? (
        <div className="print-sheet w-full max-w-4xl bg-white rounded-xl shadow-2xl border border-slate-200 p-6 sm:p-8 text-slate-900">
          {/* Header */}
          <div className="border border-slate-900">
            <div className="text-center py-1.5 bg-slate-900 text-white text-xs font-bold tracking-[0.2em] uppercase">
              {docTitle} · ORIGINAL FOR RECIPIENT
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 border-b border-slate-900">
              <div className="sm:col-span-7 p-4 sm:border-r border-slate-900">
                <h2 className="text-2xl font-extrabold font-sans tracking-tight text-slate-900">
                  {settings.businessName}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">{settings.tagline}</p>
                <p className="text-xs text-slate-700 mt-2">
                  {settings.address}, {settings.city}, {settings.state} - {settings.pincode}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs mt-2 font-medium">
                  <span>Ph: {settings.phone}</span>
                  <span>Email: {settings.email}</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs mt-1.5">
                  <span className="font-bold">GSTIN: {settings.gstin || 'Unregistered'}</span>
                  <span>FSSAI: {settings.fssai || '-'}</span>
                  <span>
                    State: {settings.state} ({stateCode})
                  </span>
                </div>
              </div>
              <div className="sm:col-span-5 p-4 text-xs grid grid-cols-2 gap-y-2 gap-x-3 bg-slate-50/70">
                <div>
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">Invoice No.</div>
                  <div className="font-bold text-sm text-slate-900">{doc.number}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">Date</div>
                  <div className="font-semibold">{formatDate(doc.date)}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">Due Date</div>
                  <div className="font-semibold">{formatDate(doc.dueDate || doc.date)}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-slate-500 font-semibold">Place of Supply</div>
                  <div className="font-semibold">
                    {doc.partyState} ({partyStateCode})
                  </div>
                </div>
                {doc.vehicleNo && (
                  <div className="col-span-2 pt-1 border-t border-slate-200">
                    <span className="text-slate-500">Reefer Van / Vehicle: </span>
                    <span className="font-semibold">{doc.vehicleNo}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bill To */}
            <div className="p-4 border-b border-slate-900 grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
              <div className="sm:col-span-8">
                <div className="text-[10px] uppercase text-slate-500 font-bold mb-1">Bill To</div>
                <div className="text-sm font-bold text-slate-900">{doc.partyName}</div>
                {doc.partyAddress && <div className="text-slate-700 mt-0.5">{doc.partyAddress}</div>}
                <div className="flex flex-wrap gap-x-4 mt-1">
                  {doc.partyPhone && <span>Ph: {doc.partyPhone}</span>}
                  <span>GSTIN: {doc.partyGstin || 'Unregistered / Consumer'}</span>
                  <span>
                    State: {doc.partyState} ({partyStateCode})
                  </span>
                </div>
              </div>
              <div className="sm:col-span-4 flex sm:flex-col sm:items-end justify-between">
                <span className="text-[10px] uppercase text-slate-500 font-bold">Payment Status</span>
                <span
                  className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    doc.status === 'Paid'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : doc.status === 'Partial'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {doc.status} · {doc.paymentMode}
                </span>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-900 text-left">
                    <th className="py-2 px-2 border-r border-slate-300 w-8 text-center">#</th>
                    <th className="py-2 px-2.5 border-r border-slate-300">Item Description</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-center">HSN</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-right">Qty</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-right">Rate</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-right">Scheme</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-right">Disc</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-right">Taxable</th>
                    <th className="py-2 px-2 border-r border-slate-300 text-right">GST</th>
                    <th className="py-2 px-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(doc.lines || []).map((l, idx) => (
                    <tr key={idx} className="border-b border-slate-200 tabular-nums">
                      <td className="py-2 px-2 border-r border-slate-300 text-center text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-2.5 border-r border-slate-300 font-medium text-slate-900">
                        {l.name}
                      </td>
                      <td className="py-2 px-2 border-r border-slate-300 text-center text-slate-600">
                        {l.hsn || '21050000'}
                      </td>
                      <td className="py-2 px-2 border-r border-slate-300 text-right whitespace-nowrap">
                        {l.qty} {l.unit}
                      </td>
                      <td className="py-2 px-2 border-r border-slate-300 text-right">
                        {Number(l.rate || 0).toFixed(2)}
                      </td>
                      <td className="py-2 px-2 border-r border-slate-300 text-right text-amber-800 whitespace-nowrap">
                        {(() => {
                          const schAmt = Number(l.schemeAmount || 0) + Number(l.allocatedBillScheme || 0)
                          const schPct = Number(l.schemePct || 0)
                          if (schAmt <= 0 && schPct <= 0) return '-'
                          return (
                            <span>
                              {schPct > 0 ? `${schPct}% ` : ''}
                              <span className="text-[9px]">(₹{schAmt.toFixed(0)})</span>
                            </span>
                          )
                        })()}
                      </td>
                      <td className="py-2 px-2 border-r border-slate-300 text-right text-emerald-700 whitespace-nowrap">
                        {(() => {
                          const dAmt = Number(l.discountAmount || 0)
                          const dPct = Number(l.discountPct || 0)
                          if (dAmt <= 0 && dPct <= 0) return '-'
                          return (
                            <span>
                              {dPct > 0 ? `${dPct}% ` : ''}
                              <span className="text-[9px]">(₹{dAmt.toFixed(0)})</span>
                            </span>
                          )
                        })()}
                      </td>
                      <td className="py-2 px-2 border-r border-slate-300 text-right">
                        {Number(l.taxableValue || 0).toFixed(2)}
                      </td>
                      <td className="py-2 px-2 border-r border-slate-300 text-right whitespace-nowrap">
                        {l.gstRate}% ({Number(l.taxAmount || 0).toFixed(2)})
                      </td>
                      <td className="py-2 px-2.5 text-right font-semibold">
                        {Number(l.total || 0).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals & Words */}
            <div className="grid grid-cols-1 sm:grid-cols-12 border-t border-slate-900">
              <div className="sm:col-span-7 p-4 sm:border-r border-slate-900 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-[10px] uppercase text-slate-500 font-bold">
                    Invoice Amount in Words
                  </div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">
                    {numberToIndianWords(doc.grandTotal)}
                  </div>
                </div>

                {/* HSN Tax Summary */}
                {doc.hsnSummary?.length > 0 && (
                  <div className="border border-slate-300 rounded overflow-hidden">
                    <table className="w-full text-[10px] tabular-nums">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-300 text-slate-700">
                          <th className="py-1 px-2 text-left">HSN/SAC</th>
                          <th className="py-1 px-2 text-right">Taxable</th>
                          {doc.isInterState ? (
                            <th className="py-1 px-2 text-right">IGST</th>
                          ) : (
                            <>
                              <th className="py-1 px-2 text-right">CGST</th>
                              <th className="py-1 px-2 text-right">SGST</th>
                            </>
                          )}
                          <th className="py-1 px-2 text-right">Total Tax</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.hsnSummary.map((h, i) => (
                          <tr key={i} className="border-t border-slate-200">
                            <td className="py-1 px-2 font-medium">
                              {h.hsn} ({h.gstRate}%)
                            </td>
                            <td className="py-1 px-2 text-right">{h.taxableValue.toFixed(2)}</td>
                            {doc.isInterState ? (
                              <td className="py-1 px-2 text-right">{h.igst.toFixed(2)}</td>
                            ) : (
                              <>
                                <td className="py-1 px-2 text-right">{h.cgst.toFixed(2)}</td>
                                <td className="py-1 px-2 text-right">{h.sgst.toFixed(2)}</td>
                              </>
                            )}
                            <td className="py-1 px-2 text-right font-semibold">
                              {h.taxAmount.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {doc.notes && (
                  <div className="text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-800">Notes: </span>
                    {doc.notes}
                  </div>
                )}
              </div>

              <div className="sm:col-span-5 text-xs tabular-nums">
                <div className="flex justify-between px-4 py-1.5 border-b border-slate-200">
                  <span className="text-slate-600">Sub Total</span>
                  <span className="font-medium">{formatINR(doc.subtotal)}</span>
                </div>
                <div className="flex justify-between px-4 py-1.5 border-b border-slate-200 text-amber-800 font-semibold">
                  <span>
                    Scheme (Pre-GST)
                    {Number(doc.billSchemePct || 0) > 0 ? ` · +${doc.billSchemePct}% bill` : ''}
                  </span>
                  <span>-{formatINR(doc.totalScheme || 0)}</span>
                </div>
                <div className="flex justify-between px-4 py-1.5 border-b border-slate-200 text-emerald-700 font-semibold">
                  <span>Discount</span>
                  <span>-{formatINR(doc.totalDiscount || 0)}</span>
                </div>
                <div className="flex justify-between px-4 py-1.5 border-b border-slate-200 font-medium">
                  <span className="text-slate-600">Taxable Value</span>
                  <span>{formatINR(doc.taxableTotal)}</span>
                </div>
                {doc.isInterState ? (
                  <div className="flex justify-between px-4 py-1.5 border-b border-slate-200">
                    <span className="text-slate-600">IGST</span>
                    <span>{formatINR(doc.igstTotal)}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between px-4 py-1.5 border-b border-slate-200">
                      <span className="text-slate-600">CGST</span>
                      <span>{formatINR(doc.cgstTotal)}</span>
                    </div>
                    <div className="flex justify-between px-4 py-1.5 border-b border-slate-200">
                      <span className="text-slate-600">SGST</span>
                      <span>{formatINR(doc.sgstTotal)}</span>
                    </div>
                  </>
                )}
                {Number(doc.roundOff || 0) !== 0 && (
                  <div className="flex justify-between px-4 py-1.5 border-b border-slate-200">
                    <span className="text-slate-600">Round Off</span>
                    <span>{Number(doc.roundOff) > 0 ? '+' : ''}{Number(doc.roundOff).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between px-4 py-2.5 bg-slate-900 text-white text-sm font-bold">
                  <span>Grand Total</span>
                  <span>{formatINR(doc.grandTotal)}</span>
                </div>
                <div className="flex justify-between px-4 py-1.5 border-b border-slate-200">
                  <span className="text-slate-600">Received</span>
                  <span className="font-semibold text-emerald-700">{formatINR(doc.paidAmount)}</span>
                </div>
                <div className="flex justify-between px-4 py-2 font-bold">
                  <span className="text-slate-800">Balance Due</span>
                  <span className={balance > 0 ? 'text-rose-600' : 'text-emerald-700'}>
                    {formatINR(balance)}
                  </span>
                </div>
              </div>
            </div>

            {/* Bank Details, UPI QR & Signatory */}
            <div className="grid grid-cols-1 sm:grid-cols-12 border-t border-slate-900 text-[11px]">
              <div className="sm:col-span-5 p-4 sm:border-r border-slate-300">
                <div className="text-[10px] uppercase text-slate-500 font-bold mb-1">
                  Bank &amp; UPI Details
                </div>
                <div className="space-y-0.5 text-slate-700">
                  <div>
                    <span className="font-semibold">Bank:</span> {settings.bankName}
                  </div>
                  <div>
                    <span className="font-semibold">A/C No:</span> {settings.accountNumber}
                  </div>
                  <div>
                    <span className="font-semibold">IFSC:</span> {settings.ifsc}
                  </div>
                  <div>
                    <span className="font-semibold">Branch:</span> {settings.branch}
                  </div>
                  <div className="font-semibold text-indigo-700 pt-0.5">UPI: {settings.upiId}</div>
                </div>
              </div>
              <div className="sm:col-span-3 p-3 sm:border-r border-slate-300 flex flex-col items-center justify-center">
                <QRCodeSVG value={upiUri} size={82} level="M" />
                <span className="text-[9px] text-slate-500 font-semibold mt-1 uppercase tracking-wider">
                  Scan to Pay {formatINR(upiAmount, 0)}
                </span>
              </div>
              <div className="sm:col-span-4 p-4 flex flex-col justify-between text-right">
                <div className="text-[10px] text-slate-500 font-semibold">
                  For {settings.businessName}
                </div>
                <div className="pt-8">
                  <div className="border-t border-slate-400 inline-block pt-1 px-4 text-[10px] font-bold uppercase text-slate-700">
                    Authorized Signatory
                  </div>
                </div>
              </div>
            </div>

            {/* Terms */}
            <div className="p-3 border-t border-slate-300 bg-slate-50 text-[10px] text-slate-600 whitespace-pre-line">
              <div className="font-bold text-slate-800 uppercase mb-0.5">Terms &amp; Conditions</div>
              {settings.terms}
            </div>
          </div>
        </div>
      ) : (
        /* 3-inch Thermal Receipt View */
        <div className="print-sheet w-full max-w-[320px] bg-white rounded-xl shadow-2xl border border-slate-200 p-4 font-mono text-[11px] text-slate-900">
          <div className="text-center border-b border-dashed border-slate-400 pb-2">
            <div className="font-bold text-sm">{settings.businessName}</div>
            <div>{settings.address}</div>
            <div>
              {settings.city}, {settings.state}
            </div>
            <div>Ph: {settings.phone}</div>
            <div>GSTIN: {settings.gstin}</div>
          </div>
          <div className="py-2 border-b border-dashed border-slate-400 space-y-0.5">
            <div className="flex justify-between">
              <span>Bill: {doc.number}</span>
              <span>{formatDate(doc.date)}</span>
            </div>
            <div>Party: {doc.partyName}</div>
            {doc.partyPhone && <div>Ph: {doc.partyPhone}</div>}
          </div>
          <div className="py-2 border-b border-dashed border-slate-400 space-y-1.5">
            {(doc.lines || []).map((l, idx) => (
              <div key={idx}>
                <div className="font-semibold">{l.name}</div>
                <div className="flex justify-between tabular-nums">
                  <span>
                    {l.qty} {l.unit} × {Number(l.rate).toFixed(2)} (GST {l.gstRate}%)
                  </span>
                  <span>{Number(l.total).toFixed(2)}</span>
                </div>
                {(Number(l.schemePct || 0) > 0 || Number(l.schemeAmount || 0) > 0 || Number(l.discountPct || 0) > 0 || Number(l.discountAmount || 0) > 0) && (
                  <div className="text-[10px] text-slate-600 tabular-nums">
                    {(Number(l.schemePct || 0) > 0 || Number(l.schemeAmount || 0) > 0) && (
                      <span>Sch: {l.schemePct > 0 ? `${l.schemePct}% ` : ''}(-₹{Number(l.schemeAmount || 0).toFixed(2)}) </span>
                    )}
                    {(Number(l.discountPct || 0) > 0 || Number(l.discountAmount || 0) > 0) && (
                      <span>Disc: {l.discountPct > 0 ? `${l.discountPct}% ` : ''}(-₹{Number(l.discountAmount || 0).toFixed(2)})</span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="py-2 border-b border-dashed border-slate-400 space-y-0.5 tabular-nums">
            <div className="flex justify-between">
              <span>Scheme (Pre-GST)</span>
              <span>-{formatINR(doc.totalScheme || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span>Discount</span>
              <span>-{formatINR(doc.totalDiscount || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span>Taxable</span>
              <span>{formatINR(doc.taxableTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Total GST</span>
              <span>{formatINR(doc.taxTotal)}</span>
            </div>
            <div className="flex justify-between font-bold text-sm pt-1 border-t border-slate-300">
              <span>TOTAL</span>
              <span>{formatINR(doc.grandTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Paid ({doc.paymentMode})</span>
              <span>{formatINR(doc.paidAmount)}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span>Balance</span>
              <span>{formatINR(balance)}</span>
            </div>
          </div>
          <div className="pt-3 flex flex-col items-center">
            <QRCodeSVG value={upiUri} size={88} level="M" />
            <div className="text-[10px] mt-1">UPI: {settings.upiId}</div>
            <div className="text-[10px] mt-2 text-center">Thank you! Keep frozen at -18°C</div>
          </div>
        </div>
      )}
    </div>
  )
}
