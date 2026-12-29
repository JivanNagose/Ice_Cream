import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { getSeedState } from '../data/seedData'
import { computeDocumentTotals, getPaymentStatus, round2 } from '../utils/gst'
import { todayISO, uid } from '../utils/formatters'

const STORAGE_KEY = 'frostline_jivan_store_v1'
const LEGACY_STORAGE_KEY = 'frostline_vyapar_store_v1'
const StoreContext = createContext(null)

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return getSeedState()
    const parsed = JSON.parse(raw)
    if (!parsed || !parsed.settings || !Array.isArray(parsed.items)) return getSeedState()
    const seed = getSeedState()
    return {
      ...seed,
      ...parsed,
      schemes: Array.isArray(parsed.schemes) ? parsed.schemes : seed.schemes,
      settings: {
        ...seed.settings,
        ...(parsed.settings || {}),
        categoryImages: {
          ...seed.settings.categoryImages,
          ...(parsed.settings?.categoryImages || {}),
        },
        categoryCards:
          Array.isArray(parsed.settings?.categoryCards) && parsed.settings.categoryCards.length === 3
            ? parsed.settings.categoryCards
            : seed.settings.categoryCards,
      },
    }
  } catch {
    return getSeedState()
  }
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(loadInitialState)
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      console.error('Failed to persist store:', e)
    }
  }, [state])

  const notify = useCallback((message, type = 'success') => {
    const id = uid('toast')
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3400)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // --- Party Balance & Ledger Engine ---
  // Positive balance = Party owes US ("To Receive")
  // Negative balance = We owe Party ("To Pay")
  const partyBalances = useMemo(() => {
    const map = {}
    for (const p of state.parties) {
      const opening = Number(p.openingBalance || 0)
      map[p.id] = p.openingType === 'pay' ? -opening : opening
    }
    for (const inv of state.invoices) {
      if (map[inv.partyId] === undefined) map[inv.partyId] = 0
      map[inv.partyId] += Number(inv.grandTotal || 0) - Number(inv.paidAmount || 0)
    }
    for (const pur of state.purchases) {
      if (map[pur.partyId] === undefined) map[pur.partyId] = 0
      map[pur.partyId] -= Number(pur.grandTotal || 0) - Number(pur.paidAmount || 0)
    }
    for (const pay of state.payments) {
      if (map[pay.partyId] === undefined) map[pay.partyId] = 0
      if (pay.type === 'in') map[pay.partyId] -= Number(pay.amount || 0)
      else map[pay.partyId] += Number(pay.amount || 0)
    }
    for (const ret of state.returns) {
      if (map[ret.partyId] === undefined) map[ret.partyId] = 0
      if (ret.kind === 'sale_return') map[ret.partyId] -= Number(ret.grandTotal || 0)
      else map[ret.partyId] += Number(ret.grandTotal || 0)
    }
    Object.keys(map).forEach((k) => {
      map[k] = round2(map[k])
    })
    return map
  }, [state.parties, state.invoices, state.purchases, state.payments, state.returns])

  const getPartyLedger = useCallback(
    (partyId) => {
      const party = state.parties.find((p) => p.id === partyId)
      if (!party) return []
      const entries = []
      const opening = Number(party.openingBalance || 0)
      if (opening > 0) {
        entries.push({
          id: `open_${party.id}`,
          date: '1970-01-01',
          displayDate: 'Opening',
          type: 'Opening Balance',
          number: '-',
          debit: party.openingType === 'receive' ? opening : 0,
          credit: party.openingType === 'pay' ? opening : 0,
          note: party.openingType === 'receive' ? 'Opening Receivable' : 'Opening Payable',
        })
      }
      state.invoices
        .filter((i) => i.partyId === partyId)
        .forEach((inv) => {
          entries.push({
            id: inv.id,
            date: inv.date,
            type: 'Sale Invoice',
            number: inv.number,
            debit: Number(inv.grandTotal || 0),
            credit: Number(inv.paidAmount || 0),
            note:
              inv.paidAmount > 0
                ? `Paid ₹${round2(inv.paidAmount)} via ${inv.paymentMode}`
                : 'Credit Sale',
            ref: inv,
          })
        })
      state.purchases
        .filter((p) => p.partyId === partyId)
        .forEach((pur) => {
          entries.push({
            id: pur.id,
            date: pur.date,
            type: 'Purchase Bill',
            number: pur.number,
            debit: Number(pur.paidAmount || 0),
            credit: Number(pur.grandTotal || 0),
            note:
              pur.paidAmount > 0
                ? `Paid ₹${round2(pur.paidAmount)} via ${pur.paymentMode}`
                : 'Credit Purchase',
            ref: pur,
          })
        })
      state.payments
        .filter((p) => p.partyId === partyId)
        .forEach((pay) => {
          entries.push({
            id: pay.id,
            date: pay.date,
            type: pay.type === 'in' ? 'Payment In' : 'Payment Out',
            number: pay.number,
            debit: pay.type === 'out' ? Number(pay.amount || 0) : 0,
            credit: pay.type === 'in' ? Number(pay.amount || 0) : 0,
            note: `${pay.mode}${pay.refNo ? ' · ' + pay.refNo : ''}${pay.note ? ' — ' + pay.note : ''}`,
          })
        })
      state.returns
        .filter((r) => r.partyId === partyId)
        .forEach((ret) => {
          entries.push({
            id: ret.id,
            date: ret.date,
            type: ret.kind === 'sale_return' ? 'Sale Return (Cr Note)' : 'Purchase Return (Dr Note)',
            number: ret.number,
            debit: ret.kind === 'purchase_return' ? Number(ret.grandTotal || 0) : 0,
            credit: ret.kind === 'sale_return' ? Number(ret.grandTotal || 0) : 0,
            note: ret.reason || '',
          })
        })
      entries.sort((a, b) => a.date.localeCompare(b.date))
      let running = 0
      return entries.map((e) => {
        running = round2(running + e.debit - e.credit)
        return { ...e, balance: running }
      })
    },
    [state.parties, state.invoices, state.purchases, state.payments, state.returns]
  )

  // --- Cash / Bank / UPI Live Balances ---
  const cashBankSummary = useMemo(() => {
    const balances = {
      Cash: Number(state.settings.openingCashBalance || 0),
      'Bank Transfer': Number(state.settings.openingBankBalance || 0),
      UPI: Number(state.settings.openingUpiBalance || 0),
    }
    const txns = []

    const normalizeMode = (m) => {
      if (m === 'Cash') return 'Cash'
      if (m === 'UPI') return 'UPI'
      if (m === 'Bank Transfer' || m === 'Cheque') return 'Bank Transfer'
      return null
    }

    state.invoices.forEach((inv) => {
      const m = normalizeMode(inv.paymentMode)
      if (m && Number(inv.paidAmount || 0) > 0) {
        balances[m] += Number(inv.paidAmount)
        txns.push({
          id: `inv_${inv.id}`,
          date: inv.date,
          mode: m,
          direction: 'in',
          amount: Number(inv.paidAmount),
          title: `Sale ${inv.number} — ${inv.partyName}`,
          category: 'Sale Invoice',
        })
      }
    })
    state.purchases.forEach((pur) => {
      const m = normalizeMode(pur.paymentMode)
      if (m && Number(pur.paidAmount || 0) > 0) {
        balances[m] -= Number(pur.paidAmount)
        txns.push({
          id: `pur_${pur.id}`,
          date: pur.date,
          mode: m,
          direction: 'out',
          amount: Number(pur.paidAmount),
          title: `Purchase ${pur.number} — ${pur.partyName}`,
          category: 'Purchase Bill',
        })
      }
    })
    state.payments.forEach((pay) => {
      const m = normalizeMode(pay.mode)
      if (m && Number(pay.amount || 0) > 0) {
        balances[m] += pay.type === 'in' ? Number(pay.amount) : -Number(pay.amount)
        txns.push({
          id: pay.id,
          date: pay.date,
          mode: m,
          direction: pay.type,
          amount: Number(pay.amount),
          title: `${pay.type === 'in' ? 'Payment In' : 'Payment Out'} ${pay.number} — ${pay.partyName}`,
          category: pay.note || pay.refNo || '-',
        })
      }
    })
    state.expenses.forEach((exp) => {
      const m = normalizeMode(exp.mode)
      if (m && Number(exp.amount || 0) > 0) {
        balances[m] -= Number(exp.amount)
        txns.push({
          id: exp.id,
          date: exp.date,
          mode: m,
          direction: 'out',
          amount: Number(exp.amount),
          title: exp.title,
          category: exp.category,
        })
      }
    })

    txns.sort((a, b) => b.date.localeCompare(a.date))
    return {
      cash: round2(balances.Cash),
      bank: round2(balances['Bank Transfer']),
      upi: round2(balances.UPI),
      total: round2(balances.Cash + balances['Bank Transfer'] + balances.UPI),
      txns,
    }
  }, [state.settings, state.invoices, state.purchases, state.payments, state.expenses])

  // --- CRUD Actions ---
  const updateSettings = useCallback(
    (patch) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }))
      notify('Agency settings saved')
    },
    [notify]
  )

  const upsertParty = useCallback(
    (party) => {
      setState((prev) => {
        const exists = prev.parties.some((p) => p.id === party.id)
        if (exists) {
          return {
            ...prev,
            parties: prev.parties.map((p) => (p.id === party.id ? { ...p, ...party } : p)),
          }
        }
        return {
          ...prev,
          parties: [{ ...party, id: party.id || uid('pty') }, ...prev.parties],
        }
      })
      notify(party.id ? 'Party updated' : 'Party added')
    },
    [notify]
  )

  const deleteParty = useCallback(
    (partyId) => {
      setState((prev) => ({
        ...prev,
        parties: prev.parties.filter((p) => p.id !== partyId),
      }))
      notify('Party removed', 'info')
    },
    [notify]
  )

  const upsertItem = useCallback(
    (item) => {
      setState((prev) => {
        const exists = prev.items.some((i) => i.id === item.id)
        if (exists) {
          return {
            ...prev,
            items: prev.items.map((i) => (i.id === item.id ? { ...i, ...item } : i)),
          }
        }
        return {
          ...prev,
          items: [{ ...item, id: item.id || uid('itm') }, ...prev.items],
        }
      })
      notify(item.id ? 'Item updated' : 'New ice cream SKU added')
    },
    [notify]
  )

  const upsertScheme = useCallback(
    (scheme) => {
      setState((prev) => {
        const list = prev.schemes || []
        const exists = scheme.id && list.some((s) => s.id === scheme.id)
        if (exists) {
          return {
            ...prev,
            schemes: list.map((s) => (s.id === scheme.id ? { ...s, ...scheme } : s)),
          }
        }
        return {
          ...prev,
          schemes: [{ ...scheme, id: scheme.id || uid('sch') }, ...list],
        }
      })
      notify(scheme.id ? 'Scheme rule updated' : 'New % scheme saved — auto-applies in bills!')
    },
    [notify]
  )

  const deleteScheme = useCallback(
    (schemeId) => {
      setState((prev) => ({
        ...prev,
        schemes: (prev.schemes || []).filter((s) => s.id !== schemeId),
      }))
      notify('Scheme deleted', 'info')
    },
    [notify]
  )

  const toggleSchemeActive = useCallback((schemeId) => {
    setState((prev) => ({
      ...prev,
      schemes: (prev.schemes || []).map((s) =>
        s.id === schemeId ? { ...s, active: !s.active } : s
      ),
    }))
  }, [])

  const deleteItem = useCallback(
    (itemId) => {
      setState((prev) => ({
        ...prev,
        items: prev.items.filter((i) => i.id !== itemId),
      }))
      notify('Item deleted', 'info')
    },
    [notify]
  )

  const adjustStock = useCallback(
    ({ itemId, type, qty, reason, date }) => {
      const nQty = Math.max(0, Number(qty || 0))
      if (!nQty) return
      setState((prev) => {
        const target = prev.items.find((i) => i.id === itemId)
        if (!target) return prev
        const nextStock =
          type === 'add' ? Number(target.stock || 0) + nQty : Math.max(0, Number(target.stock || 0) - nQty)
        return {
          ...prev,
          items: prev.items.map((i) => (i.id === itemId ? { ...i, stock: nextStock } : i)),
          stockLogs: [
            {
              id: uid('slog'),
              date: date || todayISO(),
              itemId,
              itemName: target.name,
              type,
              qty: nQty,
              reason: reason || (type === 'add' ? 'Stock In' : 'Manual Reduction'),
            },
            ...prev.stockLogs,
          ],
        }
      })
      notify('Stock adjusted successfully')
    },
    [notify]
  )

  // Save/Update Sale Invoice (auto-reverses old stock impact if editing!)
  const saveInvoice = useCallback(
    (payload) => {
      let savedInvoice = null
      setState((prev) => {
        const party = prev.parties.find((p) => p.id === payload.partyId)
        const partyState = payload.partyState || party?.state || prev.settings.state
        const isInterState =
          String(partyState).toLowerCase() !== String(prev.settings.state).toLowerCase()
        const totals = computeDocumentTotals(payload.lines, {
          isInterState,
          applyRoundOff: payload.applyRoundOff !== false,
          extraDiscount: payload.extraDiscount || 0,
          billSchemePct: payload.billSchemePct || 0,
          schemeTotal: payload.schemeTotal || 0,
        })
        const paidAmount = Math.min(totals.grandTotal, Math.max(0, Number(payload.paidAmount || 0)))
        const status = getPaymentStatus(totals.grandTotal, paidAmount)

        const isEdit = Boolean(payload.id && prev.invoices.some((i) => i.id === payload.id))
        const oldInv = isEdit ? prev.invoices.find((i) => i.id === payload.id) : null
        const number =
          payload.number ||
          `${prev.settings.invoicePrefix}${String(prev.settings.nextInvoiceSeq).padStart(3, '0')}`

        savedInvoice = {
          id: isEdit ? payload.id : uid('inv'),
          number,
          date: payload.date || todayISO(),
          dueDate: payload.dueDate || payload.date || todayISO(),
          partyId: payload.partyId,
          partyName: payload.partyName || party?.name || 'Walk-in Customer',
          partyState,
          partyGstin: payload.partyGstin ?? party?.gstin ?? '',
          partyPhone: payload.partyPhone ?? party?.phone ?? '',
          partyAddress: payload.partyAddress ?? party?.address ?? '',
          isInterState,
          lines: totals.lines,
          totalQty: totals.totalQty,
          subtotal: totals.subtotal,
          totalPctDiscount: totals.totalPctDiscount,
          totalDiscount: totals.totalDiscount,
          extraDiscount: totals.extraDiscount,
          lineSchemeTotal: totals.lineSchemeTotal,
          billSchemePct: totals.billSchemePct,
          billSchemeAmount: totals.billSchemeAmount,
          schemeTotal: totals.billSchemeAmount,
          totalScheme: totals.totalScheme,
          taxableTotal: totals.taxableTotal,
          cgstTotal: totals.cgstTotal,
          sgstTotal: totals.sgstTotal,
          igstTotal: totals.igstTotal,
          taxTotal: totals.taxTotal,
          roundOff: totals.roundOff,
          grandTotal: totals.grandTotal,
          paidAmount,
          paymentMode: payload.paymentMode || 'Credit',
          status,
          hsnSummary: totals.hsnSummary,
          notes: payload.notes || '',
          vehicleNo: payload.vehicleNo || '',
          challanNo: payload.challanNo || '',
        }

        // Update stock: restore old invoice lines, deduct new invoice lines
        const stockDelta = {}
        if (oldInv) {
          oldInv.lines.forEach((l) => {
            if (l.itemId) stockDelta[l.itemId] = (stockDelta[l.itemId] || 0) + Number(l.qty || 0)
          })
        }
        savedInvoice.lines.forEach((l) => {
          if (l.itemId) stockDelta[l.itemId] = (stockDelta[l.itemId] || 0) - Number(l.qty || 0)
        })

        const items = prev.items.map((itm) =>
          stockDelta[itm.id]
            ? { ...itm, stock: Math.max(0, Number(itm.stock || 0) + stockDelta[itm.id]) }
            : itm
        )

        const invoices = isEdit
          ? prev.invoices.map((i) => (i.id === savedInvoice.id ? savedInvoice : i))
          : [savedInvoice, ...prev.invoices]

        const orders = payload.sourceOrderId
          ? prev.orders.map((o) =>
              o.id === payload.sourceOrderId ? { ...o, status: 'Converted', unread: false } : o
            )
          : prev.orders

        return {
          ...prev,
          items,
          invoices,
          orders,
          settings: isEdit
            ? prev.settings
            : { ...prev.settings, nextInvoiceSeq: Number(prev.settings.nextInvoiceSeq || 1) + 1 },
        }
      })
      notify(payload.id ? 'Invoice updated' : 'Tax invoice created')
      return savedInvoice
    },
    [notify]
  )

  const deleteInvoice = useCallback(
    (invoiceId) => {
      setState((prev) => {
        const inv = prev.invoices.find((i) => i.id === invoiceId)
        if (!inv) return prev
        const restore = {}
        inv.lines.forEach((l) => {
          if (l.itemId) restore[l.itemId] = (restore[l.itemId] || 0) + Number(l.qty || 0)
        })
        return {
          ...prev,
          items: prev.items.map((i) =>
            restore[i.id] ? { ...i, stock: Number(i.stock || 0) + restore[i.id] } : i
          ),
          invoices: prev.invoices.filter((i) => i.id !== invoiceId),
        }
      })
      notify('Invoice deleted & stock restored', 'info')
    },
    [notify]
  )

  // Save Purchase Bill (auto-adds stock to inventory)
  const savePurchase = useCallback(
    (payload) => {
      setState((prev) => {
        const party = prev.parties.find((p) => p.id === payload.partyId)
        const partyState = payload.partyState || party?.state || prev.settings.state
        const isInterState =
          String(partyState).toLowerCase() !== String(prev.settings.state).toLowerCase()
        const totals = computeDocumentTotals(payload.lines, {
          isInterState,
          applyRoundOff: payload.applyRoundOff !== false,
          extraDiscount: payload.extraDiscount || 0,
          billSchemePct: payload.billSchemePct || 0,
          schemeTotal: payload.schemeTotal || 0,
        })
        const paidAmount = Math.min(totals.grandTotal, Math.max(0, Number(payload.paidAmount || 0)))
        const status = getPaymentStatus(totals.grandTotal, paidAmount)

        const isEdit = Boolean(payload.id && prev.purchases.some((p) => p.id === payload.id))
        const oldPur = isEdit ? prev.purchases.find((p) => p.id === payload.id) : null
        const number =
          payload.number || `PUR-${String(prev.settings.nextPurchaseSeq || 501).padStart(3, '0')}`

        const saved = {
          id: isEdit ? payload.id : uid('pur'),
          number,
          date: payload.date || todayISO(),
          dueDate: payload.dueDate || payload.date || todayISO(),
          partyId: payload.partyId,
          partyName: payload.partyName || party?.name || 'Supplier',
          partyState,
          partyGstin: payload.partyGstin ?? party?.gstin ?? '',
          partyPhone: payload.partyPhone ?? party?.phone ?? '',
          isInterState,
          lines: totals.lines,
          totalQty: totals.totalQty,
          subtotal: totals.subtotal,
          totalPctDiscount: totals.totalPctDiscount,
          totalDiscount: totals.totalDiscount,
          extraDiscount: totals.extraDiscount,
          lineSchemeTotal: totals.lineSchemeTotal,
          billSchemePct: totals.billSchemePct,
          billSchemeAmount: totals.billSchemeAmount,
          schemeTotal: totals.billSchemeAmount,
          totalScheme: totals.totalScheme,
          taxableTotal: totals.taxableTotal,
          cgstTotal: totals.cgstTotal,
          sgstTotal: totals.sgstTotal,
          igstTotal: totals.igstTotal,
          taxTotal: totals.taxTotal,
          roundOff: totals.roundOff,
          grandTotal: totals.grandTotal,
          paidAmount,
          paymentMode: payload.paymentMode || 'Credit',
          status,
          hsnSummary: totals.hsnSummary,
          notes: payload.notes || '',
          supplierBillNo: payload.supplierBillNo || '',
        }

        const stockDelta = {}
        if (oldPur) {
          oldPur.lines.forEach((l) => {
            if (l.itemId) stockDelta[l.itemId] = (stockDelta[l.itemId] || 0) - Number(l.qty || 0)
          })
        }
        saved.lines.forEach((l) => {
          if (l.itemId) stockDelta[l.itemId] = (stockDelta[l.itemId] || 0) + Number(l.qty || 0)
        })

        const items = prev.items.map((itm) =>
          stockDelta[itm.id]
            ? { ...itm, stock: Math.max(0, Number(itm.stock || 0) + stockDelta[itm.id]) }
            : itm
        )

        return {
          ...prev,
          items,
          purchases: isEdit
            ? prev.purchases.map((p) => (p.id === saved.id ? saved : p))
            : [saved, ...prev.purchases],
          settings: isEdit
            ? prev.settings
            : { ...prev.settings, nextPurchaseSeq: Number(prev.settings.nextPurchaseSeq || 501) + 1 },
        }
      })
      notify(payload.id ? 'Purchase bill updated' : 'Purchase bill saved & stock added')
    },
    [notify]
  )

  const deletePurchase = useCallback(
    (purchaseId) => {
      setState((prev) => {
        const pur = prev.purchases.find((p) => p.id === purchaseId)
        if (!pur) return prev
        const deduct = {}
        pur.lines.forEach((l) => {
          if (l.itemId) deduct[l.itemId] = (deduct[l.itemId] || 0) + Number(l.qty || 0)
        })
        return {
          ...prev,
          items: prev.items.map((i) =>
            deduct[i.id] ? { ...i, stock: Math.max(0, Number(i.stock || 0) - deduct[i.id]) } : i
          ),
          purchases: prev.purchases.filter((p) => p.id !== purchaseId),
        }
      })
      notify('Purchase bill removed', 'info')
    },
    [notify]
  )

  // Storefront / Estimate Orders
  const addOrder = useCallback(
    (orderPayload) => {
      let created = null
      setState((prev) => {
        const totals = computeDocumentTotals(orderPayload.lines, { isInterState: false })
        const number = `ORD-${String(prev.settings.nextOrderSeq || 201).padStart(3, '0')}`
        created = {
          id: uid('ord'),
          number,
          source: orderPayload.source || 'Storefront',
          status: 'Pending',
          date: todayISO(),
          partyId: orderPayload.partyId || '',
          customerName: orderPayload.customerName,
          customerType: orderPayload.customerType || 'Retail Shop',
          phone: orderPayload.phone,
          gstin: orderPayload.gstin || '',
          state: orderPayload.state || prev.settings.state,
          address: orderPayload.address || '',
          deliverySlot: orderPayload.deliverySlot || 'Next Morning Slot',
          lines: totals.lines,
          totalQty: totals.totalQty,
          subtotal: totals.subtotal,
          totalScheme: totals.totalScheme,
          totalDiscount: totals.totalDiscount,
          taxableTotal: totals.taxableTotal,
          taxTotal: totals.taxTotal,
          grandTotal: totals.grandTotal,
          notes: orderPayload.notes || '',
          unread: orderPayload.source === 'Storefront',
        }
        return {
          ...prev,
          orders: [created, ...prev.orders],
          settings: { ...prev.settings, nextOrderSeq: Number(prev.settings.nextOrderSeq || 201) + 1 },
        }
      })
      notify(`Order ${created?.number || ''} submitted!`)
      return created
    },
    [notify]
  )

  const updateOrderStatus = useCallback((orderId, status) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status, unread: false } : o)),
    }))
  }, [])

  const markOrdersRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.unread ? { ...o, unread: false } : o)),
    }))
  }, [])

  const convertOrderToInvoice = useCallback(
    (orderId) => {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return null

      let partyId = order.partyId
      if (!partyId) {
        const existingParty = state.parties.find(
          (p) => p.phone === order.phone || p.name.toLowerCase() === order.customerName.toLowerCase()
        )
        if (existingParty) {
          partyId = existingParty.id
        } else {
          const newPartyId = uid('pty')
          partyId = newPartyId
          setState((prev) => ({
            ...prev,
            parties: [
              {
                id: newPartyId,
                name: order.customerName,
                type: 'Customer',
                phone: order.phone,
                email: '',
                gstin: order.gstin || '',
                state: order.state || prev.settings.state,
                address: order.address || '',
                openingBalance: 0,
                openingType: 'receive',
                creditLimit: 50000,
                notes: `Added from ${order.source} order ${order.number}`,
              },
              ...prev.parties,
            ],
          }))
        }
      }

      return saveInvoice({
        partyId,
        partyName: order.customerName,
        partyState: order.state || state.settings.state,
        partyGstin: order.gstin || '',
        partyPhone: order.phone,
        partyAddress: order.address || '',
        lines: order.lines,
        paidAmount: 0,
        paymentMode: 'Credit',
        notes: `Converted from ${order.number} (${order.deliverySlot}). ${order.notes || ''}`.trim(),
        sourceOrderId: order.id,
      })
    },
    [state.orders, state.parties, state.settings.state, saveInvoice]
  )

  // Payments In / Out
  const addPayment = useCallback(
    (payload) => {
      setState((prev) => {
        const party = prev.parties.find((p) => p.id === payload.partyId)
        const isIn = payload.type === 'in'
        const number = isIn
          ? `PI-${prev.settings.nextPaymentInSeq || 601}`
          : `PO-${prev.settings.nextPaymentOutSeq || 701}`
        const payment = {
          id: uid('pay'),
          number,
          type: payload.type,
          date: payload.date || todayISO(),
          partyId: payload.partyId,
          partyName: party?.name || payload.partyName || 'Party',
          amount: Number(payload.amount || 0),
          mode: payload.mode || 'Cash',
          refNo: payload.refNo || '',
          note: payload.note || '',
        }
        return {
          ...prev,
          payments: [payment, ...prev.payments],
          settings: {
            ...prev.settings,
            nextPaymentInSeq: isIn
              ? Number(prev.settings.nextPaymentInSeq || 601) + 1
              : prev.settings.nextPaymentInSeq,
            nextPaymentOutSeq: !isIn
              ? Number(prev.settings.nextPaymentOutSeq || 701) + 1
              : prev.settings.nextPaymentOutSeq,
          },
        }
      })
      notify(payload.type === 'in' ? 'Payment In recorded' : 'Payment Out recorded')
    },
    [notify]
  )

  const deletePayment = useCallback(
    (paymentId) => {
      setState((prev) => ({
        ...prev,
        payments: prev.payments.filter((p) => p.id !== paymentId),
      }))
      notify('Payment entry deleted', 'info')
    },
    [notify]
  )

  // Sale / Purchase Returns
  const addReturn = useCallback(
    (payload) => {
      setState((prev) => {
        const party = prev.parties.find((p) => p.id === payload.partyId)
        const prefix = payload.kind === 'sale_return' ? 'CN-' : 'DN-'
        const number = `${prefix}${prev.settings.nextReturnSeq || 301}`
        const totals = computeDocumentTotals(payload.lines, {
          isInterState:
            party && party.state.toLowerCase() !== prev.settings.state.toLowerCase(),
        })
        const ret = {
          id: uid('ret'),
          number,
          kind: payload.kind, // sale_return | purchase_return
          date: payload.date || todayISO(),
          partyId: payload.partyId,
          partyName: party?.name || 'Party',
          lines: totals.lines,
          totalQty: totals.totalQty,
          subtotal: totals.subtotal,
          totalScheme: totals.totalScheme,
          totalDiscount: totals.totalDiscount,
          taxableTotal: totals.taxableTotal,
          grandTotal: totals.grandTotal,
          taxTotal: totals.taxTotal,
          reason: payload.reason || '',
        }
        const delta = {}
        totals.lines.forEach((l) => {
          if (!l.itemId) return
          const sign = payload.kind === 'sale_return' ? 1 : -1
          delta[l.itemId] = (delta[l.itemId] || 0) + sign * Number(l.qty || 0)
        })
        return {
          ...prev,
          items: prev.items.map((i) =>
            delta[i.id] ? { ...i, stock: Math.max(0, Number(i.stock || 0) + delta[i.id]) } : i
          ),
          returns: [ret, ...prev.returns],
          settings: { ...prev.settings, nextReturnSeq: Number(prev.settings.nextReturnSeq || 301) + 1 },
        }
      })
      notify(payload.kind === 'sale_return' ? 'Credit Note saved & stock returned' : 'Debit Note saved')
    },
    [notify]
  )

  // Delivery Challans
  const addChallan = useCallback(
    (payload) => {
      setState((prev) => {
        const party = prev.parties.find((p) => p.id === payload.partyId)
        const number = `DC-${prev.settings.nextChallanSeq || 401}`
        const challan = {
          id: uid('chl'),
          number,
          date: payload.date || todayISO(),
          partyId: payload.partyId,
          partyName: party?.name || payload.partyName || 'Customer',
          vehicleNo: payload.vehicleNo || '',
          driverName: payload.driverName || '',
          driverPhone: payload.driverPhone || '',
          tempLog: payload.tempLog || '-18°C',
          lines: payload.lines || [],
          status: payload.status || 'Dispatched',
          notes: payload.notes || '',
        }
        return {
          ...prev,
          challans: [challan, ...prev.challans],
          settings: { ...prev.settings, nextChallanSeq: Number(prev.settings.nextChallanSeq || 401) + 1 },
        }
      })
      notify('Delivery challan created')
    },
    [notify]
  )

  const toggleChallanStatus = useCallback((challanId) => {
    setState((prev) => ({
      ...prev,
      challans: prev.challans.map((c) =>
        c.id === challanId ? { ...c, status: c.status === 'Delivered' ? 'Dispatched' : 'Delivered' } : c
      ),
    }))
  }, [])

  // Expenses
  const addExpense = useCallback(
    (payload) => {
      setState((prev) => ({
        ...prev,
        expenses: [{ ...payload, id: uid('exp'), amount: Number(payload.amount || 0) }, ...prev.expenses],
      }))
      notify('Expense recorded')
    },
    [notify]
  )

  const deleteExpense = useCallback(
    (expenseId) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== expenseId),
      }))
      notify('Expense deleted', 'info')
    },
    [notify]
  )

  // Backup / Restore / Reset
  const exportBackupJSON = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `frostline-jivan-backup-${todayISO()}.json`
    a.click()
    URL.revokeObjectURL(url)
    notify('Full JSON backup downloaded')
  }, [state, notify])

  const importBackupJSON = useCallback(
    (rawJson) => {
      try {
        const parsed = JSON.parse(rawJson)
        if (!parsed || !parsed.settings || !Array.isArray(parsed.items) || !Array.isArray(parsed.parties)) {
          throw new Error('Invalid backup structure')
        }
        const seed = getSeedState()
        setState({ ...seed, ...parsed, settings: { ...seed.settings, ...parsed.settings } })
        notify('Backup restored successfully!')
        return true
      } catch (e) {
        notify('Invalid backup JSON file: ' + e.message, 'error')
        return false
      }
    },
    [notify]
  )

  const resetDemoData = useCallback(() => {
    setState(getSeedState())
    notify('Reset to demo ice cream agency data', 'info')
  }, [notify])

  const unreadOrdersCount = useMemo(
    () => state.orders.filter((o) => o.unread && o.status === 'Pending').length,
    [state.orders]
  )

  const pendingOrdersCount = useMemo(
    () => state.orders.filter((o) => o.status === 'Pending').length,
    [state.orders]
  )

  const value = {
    state,
    toasts,
    notify,
    dismissToast,
    partyBalances,
    getPartyLedger,
    cashBankSummary,
    unreadOrdersCount,
    pendingOrdersCount,
    updateSettings,
    upsertParty,
    deleteParty,
    upsertItem,
    deleteItem,
    upsertScheme,
    deleteScheme,
    toggleSchemeActive,
    adjustStock,
    saveInvoice,
    deleteInvoice,
    savePurchase,
    deletePurchase,
    addOrder,
    updateOrderStatus,
    markOrdersRead,
    convertOrderToInvoice,
    addPayment,
    deletePayment,
    addReturn,
    addChallan,
    toggleChallanStatus,
    addExpense,
    deleteExpense,
    exportBackupJSON,
    importBackupJSON,
    resetDemoData,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
