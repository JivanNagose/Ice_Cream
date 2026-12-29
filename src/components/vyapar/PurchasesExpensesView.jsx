import { useEffect, useState } from 'react'
import {
  Plus,
  Printer,
  Edit3,
  Trash2,
  PackagePlus,
  ArrowUpRight,
  RotateCcw,
  Wallet,
} from 'lucide-react'
import Modal from '../shared/Modal'
import { useStore } from '../../context/StoreContext'
import {
  EXPENSE_CATEGORIES,
  formatDate,
  formatINR,
  todayISO,
} from '../../utils/formatters'

export default function PurchasesExpensesView({
  initialSubTab = 'bills',
  onNewPurchase,
  onEditPurchase,
  onNewPayment,
  onPrintDoc,
}) {
  const {
    state,
    deletePurchase,
    deletePayment,
    addExpense,
    deleteExpense,
    addReturn,
  } = useStore()
  const { purchases, payments, expenses, returns, parties, items } = state

  const [subTab, setSubTab] = useState(initialSubTab)
  const [expModal, setExpModal] = useState(false)
  const [expForm, setExpForm] = useState({
    date: todayISO(),
    category: EXPENSE_CATEGORIES[0],
    title: '',
    amount: '',
    mode: 'Cash',
    notes: '',
  })

  const [retModal, setRetModal] = useState(false)
  const [retForm, setRetForm] = useState({
    partyId: parties.find((p) => p.type === 'Supplier')?.id || parties[0]?.id || '',
    itemId: items[0]?.id || '',
    qty: 1,
    rate: items[0]?.purchasePrice || 0,
    gstRate: items[0]?.gstRate || 18,
    reason: 'Short receipt / transit melt',
    date: todayISO(),
  })

  useEffect(() => {
    setSubTab(initialSubTab)
  }, [initialSubTab])

  const paymentsOut = payments.filter((p) => p.type === 'out')
  const purchaseReturns = returns.filter((r) => r.kind === 'purchase_return')
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0)

  const handleSaveExpense = (e) => {
    e.preventDefault()
    if (!expForm.title.trim() || !expForm.amount) return
    addExpense({ ...expForm, amount: Number(expForm.amount) })
    setExpModal(false)
    setExpForm({
      date: todayISO(),
      category: EXPENSE_CATEGORIES[0],
      title: '',
      amount: '',
      mode: 'Cash',
      notes: '',
    })
  }

  const handleSaveReturn = (e) => {
    e.preventDefault()
    const itm = items.find((i) => i.id === retForm.itemId)
    if (!retForm.partyId || !itm) return
    addReturn({
      kind: 'purchase_return',
      partyId: retForm.partyId,
      date: retForm.date,
      reason: retForm.reason,
      lines: [
        {
          itemId: itm.id,
          name: itm.name,
          hsn: itm.hsn,
          unit: itm.unit,
          qty: Number(retForm.qty),
          rate: Number(retForm.rate || itm.purchasePrice),
          gstRate: Number(retForm.gstRate ?? itm.gstRate),
          discountPct: 0,
          taxInclusive: false,
        },
      ],
    })
    setRetModal(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-extrabold text-slate-900 tracking-tight">
            Purchases &amp; Agency Expenses
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Dairy/brand purchase bills, supplier payments, debit notes &amp; cold storage overheads
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {subTab === 'bills' && (
            <button
              type="button"
              onClick={onNewPurchase}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" /> New Purchase Bill
            </button>
          )}
          {subTab === 'payments' && (
            <button
              type="button"
              onClick={() => onNewPayment('out')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
            >
              <Plus className="w-4 h-4" /> Record Payment Out
            </button>
          )}
          {subTab === 'returns' && (
            <button
              type="button"
              onClick={() => setRetModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700"
            >
              <Plus className="w-4 h-4" /> New Debit Note
            </button>
          )}
          {subTab === 'expenses' && (
            <button
              type="button"
              onClick={() => setExpModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
            >
              <Plus className="w-4 h-4" /> Add Expense
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'bills', label: `Purchase Bills (${purchases.length})`, icon: PackagePlus },
              { id: 'payments', label: `Payment Out (${paymentsOut.length})`, icon: ArrowUpRight },
              { id: 'returns', label: `Purchase Returns (${purchaseReturns.length})`, icon: RotateCcw },
              { id: 'expenses', label: `Expenses (${expenses.length})`, icon: Wallet },
            ].map((t) => {
              const Icon = t.icon
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    subTab === t.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              )
            })}
          </div>
          {subTab === 'expenses' && (
            <div className="text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1.5 rounded-xl tabular-nums">
              Total Operating Expenses: {formatINR(totalExpenses)}
            </div>
          )}
        </div>

        {/* PURCHASE BILLS */}
        {subTab === 'bills' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-3 text-left">Bill / Date</th>
                  <th className="py-2.5 px-3 text-left">Supplier</th>
                  <th className="py-2.5 px-2 text-right">Qty</th>
                  <th className="py-2.5 px-2 text-right text-amber-800">Scheme</th>
                  <th className="py-2.5 px-2 text-right text-emerald-700">Disc</th>
                  <th className="py-2.5 px-2 text-right">Taxable</th>
                  <th className="py-2.5 px-2 text-right">GST</th>
                  <th className="py-2.5 px-2 text-right">Total</th>
                  <th className="py-2.5 px-2 text-right">Bal</th>
                  <th className="py-2.5 px-2 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {purchases.map((p) => {
                  const bal = Math.max(0, Number(p.grandTotal) - Number(p.paidAmount))
                  const qty = p.totalQty ?? (p.lines || []).reduce((s, l) => s + Number(l.qty || 0), 0)
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-indigo-700">{p.number}</div>
                        <div className="text-[10px] text-slate-500">{formatDate(p.date)}</div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{p.partyName}</td>
                      <td className="py-3 px-2 text-right font-semibold text-slate-700">{qty}</td>
                      <td className="py-3 px-2 text-right font-semibold text-amber-800 whitespace-nowrap">
                        {Number(p.totalScheme || 0) > 0 ? formatINR(p.totalScheme, 0) : '-'}
                      </td>
                      <td className="py-3 px-2 text-right font-semibold text-emerald-700 whitespace-nowrap">
                        {Number(p.totalDiscount || 0) > 0 ? formatINR(p.totalDiscount, 0) : '-'}
                      </td>
                      <td className="py-3 px-2 text-right text-slate-700">{formatINR(p.taxableTotal, 0)}</td>
                      <td className="py-3 px-2 text-right text-slate-600">{formatINR(p.taxTotal, 0)}</td>
                      <td className="py-3 px-2 text-right font-extrabold text-slate-900">{formatINR(p.grandTotal, 0)}</td>
                      <td className="py-3 px-2 text-right font-bold text-rose-600">{bal > 0 ? formatINR(bal, 0) : '-'}</td>
                      <td className="py-3 px-2 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : p.status === 'Partial'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPrintDoc(p, 'PURCHASE BILL')}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-indigo-100"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditPurchase(p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete purchase bill ${p.number}?`)) {
                                deletePurchase(p.id)
                              }
                            }}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

        {/* PAYMENT OUT */}
        {subTab === 'payments' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-4 text-left">Date</th>
                  <th className="py-2.5 px-3 text-left">Voucher #</th>
                  <th className="py-2.5 px-3 text-left">Supplier</th>
                  <th className="py-2.5 px-3 text-left">Mode / Ref</th>
                  <th className="py-2.5 px-3 text-right">Amount Paid</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {paymentsOut.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 text-slate-600">{formatDate(p.date)}</td>
                    <td className="py-3 px-3 font-bold text-rose-700">{p.number}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{p.partyName}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {p.mode} {p.refNo ? `· ${p.refNo}` : ''}
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-rose-600">
                      -{formatINR(p.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => deletePayment(p.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PURCHASE RETURNS */}
        {subTab === 'returns' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-4 text-left">Date</th>
                  <th className="py-2.5 px-3 text-left">Debit Note #</th>
                  <th className="py-2.5 px-3 text-left">Supplier</th>
                  <th className="py-2.5 px-3 text-left">Items / Reason</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {purchaseReturns.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 text-slate-600">{formatDate(r.date)}</td>
                    <td className="py-3 px-3 font-bold text-amber-700">{r.number}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">{r.partyName}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {r.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')} — {r.reason}
                    </td>
                    <td className="py-3 px-4 text-right font-bold">{formatINR(r.grandTotal)}</td>
                  </tr>
                ))}
                {purchaseReturns.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No purchase returns (debit notes) recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* EXPENSES */}
        {subTab === 'expenses' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                  <th className="py-2.5 px-4 text-left">Date</th>
                  <th className="py-2.5 px-3 text-left">Category</th>
                  <th className="py-2.5 px-3 text-left">Expense Description</th>
                  <th className="py-2.5 px-3 text-left">Mode</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {expenses.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-slate-600">{formatDate(ex.date)}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                        {ex.category}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{ex.title}</div>
                      {ex.notes && <div className="text-[10px] text-slate-500">{ex.notes}</div>}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{ex.mode}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-rose-600">
                      -{formatINR(ex.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => deleteExpense(ex.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Expense Modal */}
      <Modal
        open={expModal}
        onClose={() => setExpModal(false)}
        maxWidth="max-w-md"
        title="Add Agency Expense"
        subtitle="Deducted from Cash/Bank & included in Profit & Loss"
        footer={
          <>
            <button
              type="button"
              onClick={() => setExpModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="exp-form"
              className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
            >
              Save Expense
            </button>
          </>
        }
      >
        <form id="exp-form" onSubmit={handleSaveExpense} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Category</label>
            <select
              value={expForm.category}
              onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Title / Description *</label>
            <input
              required
              value={expForm.title}
              onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
              placeholder="e.g. Cold Room Electricity Bill"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Amount (₹) *</label>
              <input
                required
                type="number"
                min={1}
                step="any"
                value={expForm.amount}
                onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Mode</label>
              <select
                value={expForm.mode}
                onChange={(e) => setExpForm({ ...expForm, mode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option>Cash</option>
                <option>UPI</option>
                <option>Bank Transfer</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Date</label>
              <input
                type="date"
                value={expForm.date}
                onChange={(e) => setExpForm({ ...expForm, date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Notes</label>
              <input
                value={expForm.notes}
                onChange={(e) => setExpForm({ ...expForm, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Debit Note Modal */}
      <Modal
        open={retModal}
        onClose={() => setRetModal(false)}
        maxWidth="max-w-md"
        title="New Purchase Return (Debit Note)"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRetModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="pret-form"
              className="px-5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700"
            >
              Save Debit Note
            </button>
          </>
        }
      >
        <form id="pret-form" onSubmit={handleSaveReturn} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Supplier</label>
            <select
              value={retForm.partyId}
              onChange={(e) => setRetForm({ ...retForm, partyId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Item</label>
            <select
              value={retForm.itemId}
              onChange={(e) => {
                const it = items.find((x) => x.id === e.target.value)
                setRetForm({
                  ...retForm,
                  itemId: e.target.value,
                  rate: it?.purchasePrice || 0,
                  gstRate: it?.gstRate ?? 18,
                })
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Qty</label>
              <input
                type="number"
                min={1}
                value={retForm.qty}
                onChange={(e) => setRetForm({ ...retForm, qty: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Rate (₹)</label>
              <input
                type="number"
                min={0}
                value={retForm.rate}
                onChange={(e) => setRetForm({ ...retForm, rate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
          </div>
          <input
            value={retForm.reason}
            onChange={(e) => setRetForm({ ...retForm, reason: e.target.value })}
            placeholder="Reason for debit note..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </form>
      </Modal>
    </div>
  )
}
