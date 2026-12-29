import { useEffect, useState } from 'react'
import Modal from '../shared/Modal'
import { useStore } from '../../context/StoreContext'
import { todayISO } from '../../utils/formatters'

export default function PaymentModal({ open, onClose, type = 'in', defaultPartyId = '' }) {
  const { state, partyBalances, addPayment } = useStore()
  const { parties } = state
  const isIn = type === 'in'

  const [partyId, setPartyId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [amount, setAmount] = useState('')
  const [mode, setMode] = useState('UPI')
  const [refNo, setRefNo] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!open) return
    const fallback = parties.find((p) => (isIn ? p.type !== 'Supplier' : p.type !== 'Customer'))
    const chosen = defaultPartyId || fallback?.id || parties[0]?.id || ''
    setPartyId(chosen)
    setDate(todayISO())
    const bal = Math.abs(partyBalances[chosen] || 0)
    setAmount(bal > 0 ? String(bal) : '')
    setMode('UPI')
    setRefNo('')
    setNote('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, type, defaultPartyId])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!partyId || !Number(amount)) return
    addPayment({ type, partyId, date, amount: Number(amount), mode, refNo, note })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-md"
      title={isIn ? 'Record Payment In (Receipt)' : 'Record Payment Out (Paid)'}
      subtitle="Automatically updates party ledger & Cash/Bank/UPI balance"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="pay-form"
            className={`px-5 py-2 rounded-xl text-white text-xs font-bold ${
              isIn ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            Save {isIn ? 'Payment In' : 'Payment Out'}
          </button>
        </>
      }
    >
      <form id="pay-form" onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
            {isIn ? 'Received From (Customer)' : 'Paid To (Supplier)'}
          </label>
          <select
            required
            value={partyId}
            onChange={(e) => setPartyId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            {parties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.type})
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Amount (₹) *
            </label>
            <input
              required
              type="number"
              min={1}
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Payment Mode
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              UTR / Cheque Ref
            </label>
            <input
              value={refNo}
              onChange={(e) => setRefNo(e.target.value)}
              placeholder="Optional"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
            Notes
          </label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Settled against invoice..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
      </form>
    </Modal>
  )
}
