import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  Plus,
  X,
  FileText,
  Search,
  Printer,
  Trash2,
  PlusCircle,
  CheckCircle,
  Send,
} from 'lucide-react'
import { Quote, Contact, PriceItem, QuoteItem } from '../types'

const STATUS_STYLES: Record<string, string> = {
  draft: 'badge-gray',
  sent: 'badge-blue',
  accepted: 'badge-green',
  declined: 'badge-red',
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

function formatDate(d?: string): string {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Quotes() {
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [priceList, setPriceList] = useState<PriceItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editQuote, setEditQuote] = useState<Quote | null>(null)
  const [previewQuote, setPreviewQuote] = useState<Quote | null>(null)
  const [saving, setSaving] = useState(false)

  // Form state
  const [contactId, setContactId] = useState('')
  const [status, setStatus] = useState('draft')
  const [items, setItems] = useState<QuoteItem[]>([])
  const [notes, setNotes] = useState('')
  const [validUntil, setValidUntil] = useState('')
  const [showPriceSelector, setShowPriceSelector] = useState(false)
  const [priceSearch, setPriceSearch] = useState('')

  const fetchQuotes = () => {
    setLoading(true)
    axios.get<Quote[]>('/api/quotes', { params: { status: statusFilter || undefined } })
      .then(res => setQuotes(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchQuotes()
    axios.get<Contact[]>('/api/contacts').then(r => setContacts(r.data))
    axios.get<PriceItem[]>('/api/price-list', { params: { active_only: true } }).then(r => setPriceList(r.data))
  }, [statusFilter])

  const resetForm = () => {
    setContactId('')
    setStatus('draft')
    setItems([])
    setNotes('')
    const d = new Date()
    d.setDate(d.getDate() + 30)
    setValidUntil(d.toISOString().split('T')[0])
  }

  const openAddModal = () => {
    setEditQuote(null)
    resetForm()
    setShowModal(true)
  }

  const openEditModal = (quote: Quote) => {
    setEditQuote(quote)
    setContactId(quote.contact_id || '')
    setStatus(quote.status)
    setNotes(quote.notes || '')
    setValidUntil(quote.valid_until ? quote.valid_until.split('T')[0] : '')
    try {
      setItems(JSON.parse(quote.items_json))
    } catch {
      setItems([])
    }
    setShowModal(true)
  }

  const addPriceItem = (item: PriceItem) => {
    const existing = items.findIndex(i => i.name === item.name)
    if (existing >= 0) {
      const updated = [...items]
      updated[existing].quantity += 1
      updated[existing].total = updated[existing].quantity * updated[existing].unit_price
      setItems(updated)
    } else {
      setItems(prev => [...prev, {
        id: item.id,
        name: item.name,
        description: item.description,
        quantity: 1,
        unit_price: item.price,
        total: item.price,
      }])
    }
    setShowPriceSelector(false)
    setPriceSearch('')
  }

  const addManualItem = () => {
    setItems(prev => [...prev, {
      id: `manual_${Date.now()}`,
      name: '',
      quantity: 1,
      unit_price: 0,
      total: 0,
    }])
  }

  const updateItem = (idx: number, field: keyof QuoteItem, value: string | number) => {
    const updated = [...items]
    updated[idx] = { ...updated[idx], [field]: value }
    if (field === 'quantity' || field === 'unit_price') {
      updated[idx].total = Number(updated[idx].quantity) * Number(updated[idx].unit_price)
    }
    if (field === 'total') {
      updated[idx].unit_price = Number(value) / (Number(updated[idx].quantity) || 1)
    }
    setItems(updated)
  }

  const removeItem = (idx: number) => {
    setItems(prev => prev.filter((_, i) => i !== idx))
  }

  const subtotal = items.reduce((sum, i) => sum + (i.total || 0), 0)
  const vat = Math.round(subtotal * 0.2 * 100) / 100
  const total = subtotal + vat

  const handleSave = async () => {
    if (!contactId) return alert('Please select a customer')
    setSaving(true)
    try {
      const payload = { contact_id: contactId, status, items, notes, valid_until: validUntil }
      if (editQuote) {
        await axios.put(`/api/quotes/${editQuote.id}`, payload)
      } else {
        await axios.post('/api/quotes', payload)
      }
      setShowModal(false)
      fetchQuotes()
    } catch (err) {
      console.error(err)
      alert('Failed to save quote')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this quote?')) return
    try {
      await axios.delete(`/api/quotes/${id}`)
      fetchQuotes()
    } catch (err) {
      console.error(err)
    }
  }

  const handleUpdateStatus = async (quote: Quote, newStatus: string) => {
    try {
      await axios.put(`/api/quotes/${quote.id}`, { status: newStatus })
      fetchQuotes()
    } catch (err) {
      console.error(err)
    }
  }

  const filteredQuotes = quotes.filter(q =>
    !search || q.quote_number.toLowerCase().includes(search.toLowerCase()) ||
    q.contact_name?.toLowerCase().includes(search.toLowerCase())
  )

  const filteredPriceList = priceList.filter(item =>
    !priceSearch || item.name.toLowerCase().includes(priceSearch.toLowerCase()) ||
    item.category.toLowerCase().includes(priceSearch.toLowerCase())
  )

  return (
    <div className="p-6 space-y-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search quotes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="sent">Sent</option>
          <option value="accepted">Accepted</option>
          <option value="declined">Declined</option>
        </select>
        <button onClick={openAddModal} className="btn-primary ml-auto">
          <Plus size={16} />
          New Quote
        </button>
      </div>

      {/* Quotes table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Quote #</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Customer</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Subtotal</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">VAT</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Total</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">Valid Until</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredQuotes.map(quote => (
                <tr key={quote.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <button
                      onClick={() => setPreviewQuote(quote)}
                      className="font-medium text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <FileText size={14} />
                      {quote.quote_number}
                    </button>
                  </td>
                  <td className="px-5 py-3 text-gray-700">{quote.contact_name || '-'}</td>
                  <td className="px-5 py-3">
                    <span className={STATUS_STYLES[quote.status] || 'badge-gray'}>
                      {quote.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-700">{formatCurrency(quote.subtotal)}</td>
                  <td className="px-5 py-3 text-gray-500">{formatCurrency(quote.vat)}</td>
                  <td className="px-5 py-3 font-semibold text-gray-900">{formatCurrency(quote.total)}</td>
                  <td className="px-5 py-3 text-gray-500 text-xs">{formatDate(quote.valid_until)}</td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setPreviewQuote(quote)}
                        className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        title="Preview"
                      >
                        <FileText size={14} />
                      </button>
                      {quote.status === 'draft' && (
                        <button
                          onClick={() => handleUpdateStatus(quote, 'sent')}
                          className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                          title="Mark as Sent"
                        >
                          <Send size={14} />
                        </button>
                      )}
                      {quote.status === 'sent' && (
                        <button
                          onClick={() => handleUpdateStatus(quote, 'accepted')}
                          className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                          title="Mark as Accepted"
                        >
                          <CheckCircle size={14} />
                        </button>
                      )}
                      <button
                        onClick={() => openEditModal(quote)}
                        className="text-xs px-2 py-1 bg-gray-100 hover:bg-blue-50 text-blue-600 rounded"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(quote.id)}
                        className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredQuotes.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <FileText size={32} className="mx-auto text-gray-300 mb-2" />
                    <p className="text-gray-500">No quotes found</p>
                    <button onClick={openAddModal} className="btn-primary mt-3">Create First Quote</button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Quote Builder Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">{editQuote ? `Edit ${editQuote.quote_number}` : 'New Quote'}</h2>
              <button onClick={() => setShowModal(false)}>
                <X size={20} className="text-gray-400 hover:text-gray-600" />
              </button>
            </div>

            <div className="px-6 py-4 space-y-5">
              {/* Customer & status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Customer *</label>
                  <select
                    value={contactId}
                    onChange={e => setContactId(e.target.value)}
                    className="input-field"
                  >
                    <option value="">Select customer...</option>
                    {contacts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value)}
                    className="input-field"
                  >
                    <option value="draft">Draft</option>
                    <option value="sent">Sent</option>
                    <option value="accepted">Accepted</option>
                    <option value="declined">Declined</option>
                  </select>
                </div>
              </div>

              {/* Line items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700">Line Items</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowPriceSelector(true)}
                      className="text-xs px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 flex items-center gap-1"
                    >
                      <Plus size={12} /> From Price List
                    </button>
                    <button
                      onClick={addManualItem}
                      className="text-xs px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 flex items-center gap-1"
                    >
                      <PlusCircle size={12} /> Manual Item
                    </button>
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-xs font-medium text-gray-500 uppercase">
                      <tr>
                        <th className="text-left px-3 py-2">Item</th>
                        <th className="text-center px-3 py-2 w-20">Qty</th>
                        <th className="text-right px-3 py-2 w-28">Unit Price</th>
                        <th className="text-right px-3 py-2 w-28">Total</th>
                        <th className="w-8"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              value={item.name}
                              onChange={e => updateItem(idx, 'name', e.target.value)}
                              className="w-full text-sm border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1"
                              placeholder="Item description"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              value={item.quantity}
                              onChange={e => updateItem(idx, 'quantity', parseFloat(e.target.value) || 1)}
                              className="w-full text-center text-sm border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1"
                              min="0.5"
                              step="0.5"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              value={item.unit_price}
                              onChange={e => updateItem(idx, 'unit_price', parseFloat(e.target.value) || 0)}
                              className="w-full text-right text-sm border-0 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1"
                              min="0"
                              step="0.01"
                            />
                          </td>
                          <td className="px-3 py-2 text-right font-medium">
                            {item.unit_price === 0 ? <span className="text-gray-500 text-xs">POA</span> : formatCurrency(item.total)}
                          </td>
                          <td className="px-3 py-2">
                            <button
                              onClick={() => removeItem(idx)}
                              className="text-gray-400 hover:text-red-500"
                            >
                              <X size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {items.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-3 py-6 text-center text-gray-400 text-xs">
                            No items added. Use "From Price List" or "Manual Item" to add.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals */}
              <div className="flex justify-end">
                <div className="w-64 space-y-1 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>VAT (20%)</span>
                    <span>{formatCurrency(vat)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-gray-900 text-base border-t border-gray-200 pt-1">
                    <span>Total</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Valid Until</label>
                  <input
                    type="date"
                    value={validUntil}
                    onChange={e => setValidUntil(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label">Notes</label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="input-field"
                  rows={3}
                  placeholder="Additional terms, notes, or conditions..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : editQuote ? 'Save Changes' : 'Create Quote'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Price list selector modal */}
      {showPriceSelector && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900">Add from Price List</h3>
              <button onClick={() => setShowPriceSelector(false)}>
                <X size={18} className="text-gray-400 hover:text-gray-600" />
              </button>
            </div>
            <div className="px-5 py-3 border-b border-gray-100">
              <input
                type="text"
                placeholder="Search items..."
                value={priceSearch}
                onChange={e => setPriceSearch(e.target.value)}
                className="input-field"
                autoFocus
              />
            </div>
            <div className="overflow-y-auto flex-1 p-3 space-y-1">
              {filteredPriceList.map(item => (
                <button
                  key={item.id}
                  onClick={() => addPriceItem(item)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-blue-50 text-left transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                    <p className="text-xs text-gray-500">{item.category} · per {item.unit}</p>
                  </div>
                  <div className="ml-3 flex-shrink-0">
                    {item.price === 0 ? (
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">POA</span>
                    ) : (
                      <span className="text-sm font-semibold text-gray-900">{formatCurrency(item.price)}</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Quote Preview Modal */}
      {previewQuote && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[95vh] overflow-y-auto">
            {/* Print header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 no-print">
              <h2 className="font-semibold text-gray-900">Quote Preview</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="btn-secondary"
                >
                  <Printer size={15} />
                  Print / PDF
                </button>
                <button onClick={() => setPreviewQuote(null)}>
                  <X size={20} className="text-gray-400 hover:text-gray-600" />
                </button>
              </div>
            </div>

            {/* Quote content */}
            <div className="p-8 space-y-6">
              {/* Header */}
              <div className="flex justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                      <span className="text-white font-bold text-xs">BC</span>
                    </div>
                    <div>
                      <h1 className="font-bold text-gray-900 text-lg">Bayline Carpentry</h1>
                      <p className="text-xs text-gray-500">Professional Door Installation</p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">info@baylinecarpentry.co.uk</p>
                  <p className="text-xs text-gray-500">VAT Reg: GB 000 0000 00</p>
                </div>
                <div className="text-right">
                  <h2 className="text-2xl font-bold text-gray-900">QUOTE</h2>
                  <p className="text-lg font-semibold text-blue-600">{previewQuote.quote_number}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Date: {new Date(previewQuote.created_at).toLocaleDateString('en-GB')}
                  </p>
                  {previewQuote.valid_until && (
                    <p className="text-xs text-gray-500">
                      Valid until: {formatDate(previewQuote.valid_until)}
                    </p>
                  )}
                  <span className={`mt-1 inline-block ${STATUS_STYLES[previewQuote.status]}`}>
                    {previewQuote.status}
                  </span>
                </div>
              </div>

              {/* Customer */}
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-medium text-gray-500 uppercase mb-1">Bill To</p>
                <p className="font-semibold text-gray-900">{previewQuote.contact_name}</p>
                {previewQuote.contact_email && <p className="text-sm text-gray-600">{previewQuote.contact_email}</p>}
                {previewQuote.contact_phone && <p className="text-sm text-gray-600">{previewQuote.contact_phone}</p>}
                {previewQuote.contact_address && <p className="text-sm text-gray-600">{previewQuote.contact_address}</p>}
              </div>

              {/* Items */}
              <div>
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b-2 border-gray-900">
                      <th className="text-left py-2 font-semibold text-gray-900">Description</th>
                      <th className="text-center py-2 font-semibold text-gray-900 w-16">Qty</th>
                      <th className="text-right py-2 font-semibold text-gray-900 w-28">Unit Price</th>
                      <th className="text-right py-2 font-semibold text-gray-900 w-28">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      try {
                        const parsed: QuoteItem[] = JSON.parse(previewQuote.items_json)
                        return parsed.map((item, idx) => (
                          <tr key={idx} className="border-b border-gray-100">
                            <td className="py-2.5 text-gray-800">{item.name}</td>
                            <td className="py-2.5 text-center text-gray-600">{item.quantity}</td>
                            <td className="py-2.5 text-right text-gray-600">
                              {item.unit_price === 0 ? 'POA' : formatCurrency(item.unit_price)}
                            </td>
                            <td className="py-2.5 text-right font-medium text-gray-900">
                              {item.unit_price === 0 ? 'POA' : formatCurrency(item.total)}
                            </td>
                          </tr>
                        ))
                      } catch {
                        return null
                      }
                    })()}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="flex justify-end">
                <div className="w-56 space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatCurrency(previewQuote.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>VAT (20%)</span>
                    <span>{formatCurrency(previewQuote.vat)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-gray-900 text-lg border-t-2 border-gray-900 pt-2">
                    <span>Total</span>
                    <span>{formatCurrency(previewQuote.total)}</span>
                  </div>
                </div>
              </div>

              {previewQuote.notes && (
                <div className="border-t border-gray-200 pt-4">
                  <p className="text-xs font-medium text-gray-500 uppercase mb-1">Notes & Terms</p>
                  <p className="text-sm text-gray-700">{previewQuote.notes}</p>
                </div>
              )}

              <div className="border-t border-gray-200 pt-4 text-xs text-gray-400">
                <p>This quote is valid for 30 days from the date of issue. All prices include installation unless stated otherwise.</p>
                <p className="mt-1">Bayline Carpentry · Professional Door Installation Services · West Midlands</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
