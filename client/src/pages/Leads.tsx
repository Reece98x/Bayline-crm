import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  Plus,
  Search,
  MessageSquare,
  Mail,
  Phone,
  Facebook,
  Smartphone,
  X,
  ChevronDown,
} from 'lucide-react'
import { Lead } from '../types'

const STAGES = [
  { key: 'new', label: 'New Enquiry', color: 'bg-blue-500' },
  { key: 'contacted', label: 'Contacted', color: 'bg-yellow-500' },
  { key: 'quote_sent', label: 'Quote Sent', color: 'bg-purple-500' },
  { key: 'won', label: 'Won', color: 'bg-green-500' },
  { key: 'lost', label: 'Lost', color: 'bg-red-500' },
]

const channelIcons: Record<string, JSX.Element> = {
  whatsapp: <Smartphone size={14} className="text-green-600" />,
  email: <Mail size={14} className="text-blue-600" />,
  messenger: <Facebook size={14} className="text-blue-800" />,
  sms: <Smartphone size={14} className="text-gray-600" />,
  phone: <Phone size={14} className="text-gray-600" />,
}

function formatRelative(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffHrs = diffMs / (1000 * 60 * 60)
  const diffDays = diffMs / (1000 * 60 * 60 * 24)
  if (diffHrs < 1) return 'Just now'
  if (diffHrs < 24) return `${Math.floor(diffHrs)}h ago`
  if (diffDays < 7) return `${Math.floor(diffDays)}d ago`
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

interface LeadFormData {
  name: string
  email: string
  phone: string
  source: string
  status: string
  notes: string
  channel: string
  facebook_ad_id: string
}

const defaultForm: LeadFormData = {
  name: '',
  email: '',
  phone: '',
  source: 'manual',
  status: 'new',
  notes: '',
  channel: 'email',
  facebook_ad_id: '',
}

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [channelFilter, setChannelFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editLead, setEditLead] = useState<Lead | null>(null)
  const [form, setForm] = useState<LeadFormData>(defaultForm)
  const [saving, setSaving] = useState(false)
  const [sendingOutreach, setSendingOutreach] = useState<string | null>(null)
  const [outreachMessage, setOutreachMessage] = useState('')
  const [showOutreachModal, setShowOutreachModal] = useState<Lead | null>(null)

  const fetchLeads = () => {
    setLoading(true)
    axios.get<Lead[]>('/api/leads', {
      params: { search: search || undefined, channel: channelFilter || undefined }
    })
      .then(res => setLeads(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchLeads()
  }, [search, channelFilter])

  const openAddModal = () => {
    setEditLead(null)
    setForm(defaultForm)
    setShowModal(true)
  }

  const openEditModal = (lead: Lead) => {
    setEditLead(lead)
    setForm({
      name: lead.name,
      email: lead.email || '',
      phone: lead.phone || '',
      source: lead.source,
      status: lead.status,
      notes: lead.notes || '',
      channel: lead.channel,
      facebook_ad_id: lead.facebook_ad_id || '',
    })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) return alert('Name is required')
    setSaving(true)
    try {
      if (editLead) {
        await axios.put(`/api/leads/${editLead.id}`, form)
      } else {
        await axios.post('/api/leads', form)
      }
      setShowModal(false)
      fetchLeads()
    } catch (err) {
      console.error(err)
      alert('Failed to save lead')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this lead?')) return
    try {
      await axios.delete(`/api/leads/${id}`)
      fetchLeads()
    } catch (err) {
      console.error(err)
    }
  }

  const handleMoveStage = async (lead: Lead, newStatus: string) => {
    try {
      await axios.put(`/api/leads/${lead.id}`, { ...lead, status: newStatus })
      fetchLeads()
    } catch (err) {
      console.error(err)
    }
  }

  const handleOutreach = async (lead: Lead, channel: string) => {
    setSendingOutreach(lead.id + channel)
    try {
      await axios.post(`/api/leads/${lead.id}/outreach`, { channel })
      alert(`Outreach sent via ${channel} to ${lead.name}`)
    } catch (err) {
      console.error(err)
      alert('Failed to send outreach')
    } finally {
      setSendingOutreach(null)
    }
  }

  const handleSendOutreach = async () => {
    if (!showOutreachModal) return
    setSendingOutreach(showOutreachModal.id)
    try {
      await axios.post(`/api/leads/${showOutreachModal.id}/outreach`, {
        channel: showOutreachModal.channel,
        message: outreachMessage,
      })
      alert(`Outreach sent to ${showOutreachModal.name}`)
      setShowOutreachModal(null)
      setOutreachMessage('')
    } catch (err) {
      console.error(err)
    } finally {
      setSendingOutreach(null)
    }
  }

  const filteredLeads = leads

  const leadsInStage = (stage: string) => filteredLeads.filter(l => l.status === stage)

  return (
    <div className="p-6 space-y-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search leads..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>

        <select
          value={channelFilter}
          onChange={e => setChannelFilter(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">All Channels</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="email">Email</option>
          <option value="messenger">Messenger</option>
          <option value="sms">SMS</option>
          <option value="phone">Phone</option>
        </select>

        <button onClick={openAddModal} className="btn-primary ml-auto">
          <Plus size={16} />
          Add Lead
        </button>
      </div>

      {/* Kanban board */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: 'calc(100vh - 220px)' }}>
          {STAGES.map(stage => {
            const stageleads = leadsInStage(stage.key)
            return (
              <div key={stage.key} className="flex-shrink-0 w-64 flex flex-col">
                {/* Column header */}
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-2.5 h-2.5 rounded-full ${stage.color}`} />
                  <span className="text-sm font-semibold text-gray-700">{stage.label}</span>
                  <span className="ml-auto text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                    {stageleads.length}
                  </span>
                </div>

                {/* Cards */}
                <div className="flex-1 space-y-3">
                  {stageleads.map(lead => (
                    <div
                      key={lead.id}
                      className="card p-3 cursor-pointer hover:shadow-md transition-shadow"
                    >
                      {/* Lead header */}
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 text-sm truncate">{lead.name}</p>
                          {lead.phone && <p className="text-xs text-gray-500 truncate">{lead.phone}</p>}
                        </div>
                        {lead.source === 'facebook_ad' && (
                          <span className="flex-shrink-0 ml-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium">
                            <Facebook size={10} /> Ad
                          </span>
                        )}
                      </div>

                      {/* Channel */}
                      <div className="flex items-center gap-1 mb-2">
                        {channelIcons[lead.channel]}
                        <span className="text-xs text-gray-500 capitalize">{lead.channel}</span>
                        <span className="ml-auto text-xs text-gray-400">{formatRelative(lead.created_at)}</span>
                      </div>

                      {/* Notes preview */}
                      {lead.notes && (
                        <p className="text-xs text-gray-500 mb-2 line-clamp-2 bg-gray-50 rounded p-1.5">
                          {lead.notes}
                        </p>
                      )}

                      {/* Action buttons */}
                      <div className="flex items-center gap-1 mt-2 pt-2 border-t border-gray-100">
                        <button
                          onClick={() => handleOutreach(lead, 'whatsapp')}
                          disabled={sendingOutreach === lead.id + 'whatsapp'}
                          title="WhatsApp"
                          className="flex-1 flex items-center justify-center p-1.5 rounded hover:bg-green-50 text-green-600 transition-colors"
                        >
                          <Smartphone size={14} />
                        </button>
                        <button
                          onClick={() => handleOutreach(lead, 'email')}
                          disabled={sendingOutreach === lead.id + 'email'}
                          title="Email"
                          className="flex-1 flex items-center justify-center p-1.5 rounded hover:bg-blue-50 text-blue-600 transition-colors"
                        >
                          <Mail size={14} />
                        </button>
                        <button
                          onClick={() => handleOutreach(lead, 'messenger')}
                          disabled={sendingOutreach === lead.id + 'messenger'}
                          title="Messenger"
                          className="flex-1 flex items-center justify-center p-1.5 rounded hover:bg-blue-50 text-blue-800 transition-colors"
                        >
                          <Facebook size={14} />
                        </button>
                        <button
                          onClick={() => handleOutreach(lead, 'phone')}
                          disabled={sendingOutreach === lead.id + 'phone'}
                          title="Call"
                          className="flex-1 flex items-center justify-center p-1.5 rounded hover:bg-gray-100 text-gray-600 transition-colors"
                        >
                          <Phone size={14} />
                        </button>

                        {/* Move stage dropdown */}
                        <div className="relative group ml-auto">
                          <button
                            className="flex items-center gap-0.5 px-1.5 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded transition-colors"
                            onClick={() => openEditModal(lead)}
                          >
                            <ChevronDown size={12} />
                          </button>
                        </div>
                      </div>

                      {/* Move stage buttons */}
                      <div className="mt-2 flex flex-wrap gap-1">
                        {STAGES.filter(s => s.key !== lead.status).slice(0, 2).map(s => (
                          <button
                            key={s.key}
                            onClick={() => handleMoveStage(lead, s.key)}
                            className="text-xs px-2 py-0.5 rounded bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                          >
                            → {s.label}
                          </button>
                        ))}
                        <button
                          onClick={() => openEditModal(lead)}
                          className="text-xs px-2 py-0.5 rounded bg-gray-100 hover:bg-blue-100 text-blue-600 transition-colors ml-auto"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(lead.id)}
                          className="text-xs px-2 py-0.5 rounded bg-gray-100 hover:bg-red-100 text-red-600 transition-colors"
                        >
                          Del
                        </button>
                      </div>
                    </div>
                  ))}

                  {stageleads.length === 0 && (
                    <div className="border-2 border-dashed border-gray-200 rounded-lg p-4 text-center">
                      <p className="text-xs text-gray-400">No leads here</p>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add/Edit Lead Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                {editLead ? 'Edit Lead' : 'Add New Lead'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="label">Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="input-field"
                  placeholder="Full name"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    className="input-field"
                    placeholder="email@example.com"
                  />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    className="input-field"
                    placeholder="07xxx xxxxxx"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Source</label>
                  <select
                    value={form.source}
                    onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
                    className="input-field"
                  >
                    <option value="manual">Manual</option>
                    <option value="facebook_ad">Facebook Ad</option>
                    <option value="website">Website</option>
                    <option value="referral">Referral</option>
                    <option value="google">Google</option>
                  </select>
                </div>
                <div>
                  <label className="label">Channel</label>
                  <select
                    value={form.channel}
                    onChange={e => setForm(f => ({ ...f, channel: e.target.value }))}
                    className="input-field"
                  >
                    <option value="email">Email</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="messenger">Messenger</option>
                    <option value="sms">SMS</option>
                    <option value="phone">Phone</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Status</label>
                <select
                  value={form.status}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                  className="input-field"
                >
                  {STAGES.map(s => (
                    <option key={s.key} value={s.key}>{s.label}</option>
                  ))}
                </select>
              </div>
              {form.source === 'facebook_ad' && (
                <div>
                  <label className="label">Facebook Ad ID</label>
                  <input
                    type="text"
                    value={form.facebook_ad_id}
                    onChange={e => setForm(f => ({ ...f, facebook_ad_id: e.target.value }))}
                    className="input-field"
                    placeholder="FB_AD_XXX"
                  />
                </div>
              )}
              <div>
                <label className="label">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  className="input-field"
                  rows={3}
                  placeholder="Any additional notes..."
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button onClick={() => setShowModal(false)} className="btn-secondary">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : editLead ? 'Save Changes' : 'Add Lead'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Outreach Modal */}
      {showOutreachModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">Send Outreach</h2>
              <button onClick={() => setShowOutreachModal(null)}>
                <X size={20} className="text-gray-400 hover:text-gray-600" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <p className="text-sm text-gray-600">To: <strong>{showOutreachModal.name}</strong> via <strong>{showOutreachModal.channel}</strong></p>
              </div>
              <div>
                <label className="label">Message</label>
                <textarea
                  value={outreachMessage}
                  onChange={e => setOutreachMessage(e.target.value)}
                  className="input-field"
                  rows={4}
                  placeholder="Type your message..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button onClick={() => setShowOutreachModal(null)} className="btn-secondary">Cancel</button>
              <button onClick={handleSendOutreach} disabled={!!sendingOutreach} className="btn-primary">
                {sendingOutreach ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
