import { useMemo, useState } from 'react'
import {
  Plus,
  Search,
  Phone,
  Share2,
  Edit3,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Printer,
  Download,
} from 'lucide-react'
import Modal from '../shared/Modal'
import { useStore } from '../../context/StoreContext'
import {
  buildWhatsAppLink,
  exportToCSV,
  formatDate,
  formatINR,
  INDIAN_STATES,
} from '../../utils/formatters'

export default function PartiesView({ onNewPayment }) {
  const { state, partyBalances, getPartyLedger, upsertParty, deleteParty } = useStore()
  const { parties, settings } = state

  const [filter, setFilter] = useState('All') // All | Customer | Supplier | Receive | Pay
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(parties[0]?.id || null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const [form, setForm] = useState({
    name: '',
    type: 'Customer',
    phone: '',
    email: '',
    gstin: '',
    state: settings.state,
    address: '',
    openingBalance: 0,
    openingType: 'receive',
    creditLimit: 50000,
    notes: '',
  })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return parties.filter((p) => {
      const bal = partyBalances[p.id] || 0
      if (filter === 'Customer' && p.type === 'Supplier') return false
      if (filter === 'Supplier' && p.type === 'Customer') return false
      if (filter === 'Receive' && bal <= 0) return false
      if (filter === 'Pay' && bal >= 0) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (p.phone || '').includes(q) ||
        (p.gstin || '').toLowerCase().includes(q) ||
        (p.state || '').toLowerCase().includes(q)
      )
    })
  }, [parties, partyBalances, filter, query])

  const selectedParty = parties.find((p) => p.id === selectedId) || filtered[0] || null
  const ledger = selectedParty ? getPartyLedger(selectedParty.id) : []
  const selectedBalance = selectedParty ? partyBalances[selectedParty.id] || 0 : 0

  const totalReceive = Object.values(partyBalances).reduce((s, b) => (b > 0 ? s + b : s), 0)
  const totalPay = Object.values(partyBalances).reduce((s, b) => (b < 0 ? s + Math.abs(b) : s), 0)

  const openAdd = () => {
    setEditing(null)
    setForm({
      name: '',
      type: 'Customer',
      phone: '',
      email: '',
      gstin: '',
      state: settings.state,
      address: '',
      openingBalance: 0,
      openingType: 'receive',
      creditLimit: 50000,
      notes: '',
    })
    setModalOpen(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    setForm({ ...p })
    setModalOpen(true)
  }

  const handleSave = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    upsertParty({
      ...form,
      id: editing?.id,
      openingBalance: Number(form.openingBalance || 0),
      creditLimit: Number(form.creditLimit || 0),
    })
    setModalOpen(false)
  }

  const handleExportCSV = () => {
    exportToCSV(
      'parties-outstanding.csv',
      ['Party Name', 'Type', 'Phone', 'GSTIN', 'State', 'Balance (INR)', 'Status'],
      parties.map((p) => {
        const b = partyBalances[p.id] || 0
        return [p.name, p.type, p.phone, p.gstin, p.state, b, b > 0 ? 'To Receive' : b < 0 ? 'To Pay' : 'Settled']
      })
    )
  }

  const waReminderText = selectedParty
    ? `Namaste ${selectedParty.name},\n\nThis is a friendly payment reminder from ${
        settings.businessName
      }.\n\nCurrent ${
        selectedBalance >= 0 ? 'Pending Balance' : 'Credit Balance'
      }: ${formatINR(Math.abs(selectedBalance))}\n\nPay easily via UPI: ${
        settings.upiId
      }\n\nThank you!`
    : ''

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-extrabold text-slate-900 tracking-tight">
            Parties &amp; Ledgers
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Retailers, supermarkets, caterers &amp; dairy suppliers with live running statements
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Party
          </button>
        </div>
      </div>

      {/* Summary Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-500">Total Parties</div>
            <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {parties.length}
            </div>
          </div>
          <BookOpen className="w-7 h-7 text-indigo-500 opacity-70" />
        </div>
        <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase text-emerald-700">To Receive (Debtors)</div>
            <div className="text-xl font-extrabold text-emerald-900 tabular-nums mt-0.5">
              {formatINR(totalReceive)}
            </div>
          </div>
          <ArrowDownLeft className="w-7 h-7 text-emerald-600 opacity-80" />
        </div>
        <div className="bg-rose-50/70 rounded-2xl border border-rose-200 p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase text-rose-700">To Pay (Creditors)</div>
            <div className="text-xl font-extrabold text-rose-900 tabular-nums mt-0.5">
              {formatINR(totalPay)}
            </div>
          </div>
          <ArrowUpRight className="w-7 h-7 text-rose-600 opacity-80" />
        </div>
      </div>

      {/* Split Master-Detail Layout (classic Vyapar UX) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Party List */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col max-h-[680px]">
          <div className="p-3.5 border-b border-slate-100 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search party, phone, GSTIN..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Customer', 'Supplier', 'Receive', 'Pay'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                    filter === f
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
            {filtered.map((p) => {
              const bal = partyBalances[p.id] || 0
              const active = selectedParty?.id === p.id
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    active ? 'bg-indigo-50 border-l-4 border-indigo-600' : 'hover:bg-slate-50 border-l-4 border-transparent'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                          p.type === 'Supplier'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {p.type}
                      </span>
                      <span className="truncate">{p.state}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div
                      className={`text-sm font-extrabold ${
                        bal > 0 ? 'text-emerald-700' : bal < 0 ? 'text-rose-600' : 'text-slate-500'
                      }`}
                    >
                      {formatINR(Math.abs(bal), 0)}
                    </div>
                    <div className="text-[10px] text-slate-400 font-semibold">
                      {bal > 0 ? 'To Receive' : bal < 0 ? 'To Pay' : 'Settled'}
                    </div>
                  </div>
                </button>
              )
            })}
            {filtered.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-400">No parties match this filter.</div>
            )}
          </div>
        </div>

        {/* Right: Party Ledger Detail */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          {selectedParty ? (
            <>
              <div className="p-5 border-b border-slate-100 bg-slate-50/60">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-sans text-lg font-extrabold text-slate-900">
                        {selectedParty.name}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                        {selectedParty.type}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 mt-1.5">
                      {selectedParty.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {selectedParty.phone}
                        </span>
                      )}
                      <span>GSTIN: {selectedParty.gstin || 'Unregistered'}</span>
                      <span>State: {selectedParty.state}</span>
                    </div>
                    {selectedParty.address && (
                      <div className="text-xs text-slate-500 mt-1">{selectedParty.address}</div>
                    )}
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-[10px] font-bold uppercase text-slate-500">
                      {selectedBalance >= 0 ? "You'll Receive" : "You'll Pay"}
                    </div>
                    <div
                      className={`text-2xl font-extrabold ${
                        selectedBalance > 0
                          ? 'text-emerald-700'
                          : selectedBalance < 0
                            ? 'text-rose-600'
                            : 'text-slate-600'
                      }`}
                    >
                      {formatINR(Math.abs(selectedBalance))}
                    </div>
                  </div>
                </div>

                {/* Party Quick Actions */}
                <div className="flex flex-wrap items-center gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => onNewPayment(selectedParty.type === 'Supplier' ? 'out' : 'in', selectedParty.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white ${
                      selectedParty.type === 'Supplier'
                        ? 'bg-rose-600 hover:bg-rose-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {selectedParty.type === 'Supplier' ? (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                    )}
                    {selectedParty.type === 'Supplier' ? 'Record Payment Out' : 'Record Payment In'}
                  </button>
                  {selectedParty.phone && selectedBalance !== 0 && (
                    <a
                      href={buildWhatsAppLink(selectedParty.phone, waReminderText)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-600 text-white text-xs font-bold hover:bg-green-700"
                    >
                      <Share2 className="w-3.5 h-3.5" /> WhatsApp Reminder
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(selectedParty)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete party "${selectedParty.name}"?`)) {
                        deleteParty(selectedParty.id)
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-bold ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Ledger Transactions Table */}
              <div className="flex-1 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wider border-b border-slate-200">
                      <th className="py-2.5 px-4 text-left">Date</th>
                      <th className="py-2.5 px-3 text-left">Type / Ref</th>
                      <th className="py-2.5 px-3 text-right">Debit (₹)</th>
                      <th className="py-2.5 px-3 text-right">Credit (₹)</th>
                      <th className="py-2.5 px-4 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {ledger.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 whitespace-nowrap text-slate-600">
                          {row.displayDate || formatDate(row.date)}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">
                            {row.type}{' '}
                            {row.number !== '-' && (
                              <span className="text-indigo-600 font-bold">· {row.number}</span>
                            )}
                          </div>
                          {row.note && <div className="text-[10px] text-slate-500">{row.note}</div>}
                          {row.ref && (
                            <div className="flex flex-wrap gap-2 mt-0.5 text-[10px] font-semibold tabular-nums">
                              <span className="text-slate-600">
                                Qty: {row.ref.totalQty ?? (row.ref.lines || []).reduce((s, l) => s + Number(l.qty || 0), 0)}
                              </span>
                              <span className="text-amber-800">
                                Scheme: {formatINR(row.ref.totalScheme || 0, 0)}
                              </span>
                              <span className="text-emerald-700">
                                Disc: {formatINR(row.ref.totalDiscount || 0, 0)}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium text-slate-800">
                          {row.debit > 0 ? formatINR(row.debit) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium text-emerald-700">
                          {row.credit > 0 ? formatINR(row.credit) : '-'}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-bold whitespace-nowrap ${
                            row.balance > 0
                              ? 'text-emerald-700'
                              : row.balance < 0
                                ? 'text-rose-600'
                                : 'text-slate-500'
                          }`}
                        >
                          {formatINR(Math.abs(row.balance))} {row.balance > 0 ? 'Dr' : row.balance < 0 ? 'Cr' : ''}
                        </td>
                      </tr>
                    ))}
                    {ledger.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-slate-400">
                          No transactions recorded for this party yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-16 text-center text-slate-400 text-sm">
              Select a party to inspect their Jivan ledger statement.
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Party Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Party' : 'Add New Party'}
        subtitle="Customers automatically trigger CGST/SGST (same state) or IGST (other state)"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="party-form"
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
            >
              {editing ? 'Update Party' : 'Save Party'}
            </button>
          </>
        }
      >
        <form id="party-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Party / Business Name *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Anand Supermart"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    type: e.target.value,
                    openingType: e.target.value === 'Supplier' ? 'pay' : 'receive',
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Customer">Customer</option>
                <option value="Supplier">Supplier</option>
                <option value="Both">Both</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="98250xxxxx"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">GSTIN</label>
              <input
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                placeholder="24AAAAA0000A1Z5"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">State</label>
              <select
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Opening Balance (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.openingBalance}
                onChange={(e) => setForm({ ...form, openingBalance: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Opening Type
              </label>
              <select
                value={form.openingType}
                onChange={(e) => setForm({ ...form, openingType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="receive">To Receive (Dr)</option>
                <option value="pay">To Pay (Cr)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Billing Address
              </label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Credit Limit (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.creditLimit}
                onChange={(e) => setForm({ ...form, creditLimit: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
