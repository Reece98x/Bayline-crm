import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  Plus,
  Search,
  Calendar,
  X,
  User,
  PoundSterling,
  AlertCircle,
  ChevronDown,
} from 'lucide-react'
import { Job, Contact } from '../types'

const STATUSES = [
  { key: 'scheduled', label: 'Scheduled', color: 'bg-blue-500', badge: 'badge-blue' },
  { key: 'in_progress', label: 'In Progress', color: 'bg-yellow-500', badge: 'badge-yellow' },
  { key: 'completed', label: 'Completed', color: 'bg-green-500', badge: 'badge-green' },
  { key: 'invoiced', label: 'Invoiced', color: 'bg-purple-500', badge: 'badge-purple' },
]

const PRIORITIES = [
  { key: 'low', label: 'Low', color: 'text-gray-500' },
  { key: 'medium', label: 'Medium', color: 'text-yellow-600' },
  { key: 'high', label: 'High', color: 'text-orange-600' },
  { key: 'urgent', label: 'Urgent', color: 'text-red-600' },
]

function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(n)
}

function formatDate(d?: string): string {
  if (!d) return 'TBC'
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

interface JobFormData {
  contact_id: string
  title: string
  description: string
  status: string
  priority: string
  scheduled_date: string
  total_value: string
  notes: string
}

const defaultForm: JobFormData = {
  contact_id: '',
  title: '',
  description: '',
  status: 'scheduled',
  priority: 'medium',
  scheduled_date: '',
  total_value: '',
  notes: '',
}

export default function Jobs() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board')
  const [showModal, setShowModal] = useState(false)
  const [editJob, setEditJob] = useState<Job | null>(null)
  const [form, setForm] = useState<JobFormData>(defaultForm)
  const [saving, setSaving] = useState(false)

  const fetchJobs = () => {
    setLoading(true)
    axios.get<Job[]>('/api/jobs', { params: { search: search || undefined, status: statusFilter || undefined } })
      .then(res => setJobs(res.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchJobs()
    axios.get<Contact[]>('/api/contacts').then(res => setContacts(res.data))
  }, [search, statusFilter])

  const openAddModal = () => {
    setEditJob(null)
    setForm(defaultForm)
    setShowModal(true)
  }

  const openEditModal = (job: Job) => {
    setEditJob(job)
    setForm({
      contact_id: job.contact_id || '',
      title: job.title,
      description: job.description || '',
      status: job.status,
      priority: job.priority,
      scheduled_date: job.scheduled_date ? job.scheduled_date.split('T')[0] : '',
      total_value: String(job.total_value),
      notes: job.notes || '',
    })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.title.trim()) return alert('Title is required')
    setSaving(true)
    try {
      const payload = {
        ...form,
        total_value: parseFloat(form.total_value) || 0,
      }
      if (editJob) {
        await axios.put(`/api/jobs/${editJob.id}`, payload)
      } else {
        await axios.post('/api/jobs', payload)
      }
      setShowModal(false)
      fetchJobs()
    } catch (err) {
      console.error(err)
      alert('Failed to save job')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this job?')) return
    try {
      await axios.delete(`/api/jobs/${id}`)
      fetchJobs()
    } catch (err) {
      console.error(err)
    }
  }

  const handleMoveStatus = async (job: Job, newStatus: string) => {
    try {
      await axios.put(`/api/jobs/${job.id}`, { status: newStatus })
      fetchJobs()
    } catch (err) {
      console.error(err)
    }
  }

  const priorityStyle = (p: string) => PRIORITIES.find(pr => pr.key === p)?.color || 'text-gray-500'

  const jobsInStatus = (status: string) => jobs.filter(j => j.status === status)

  return (
    <div className="p-6 space-y-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search jobs..."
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
          {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>

        <div className="flex border border-gray-200 rounded-lg overflow-hidden">
          <button
            onClick={() => setViewMode('board')}
            className={`px-3 py-2 text-sm ${viewMode === 'board' ? 'bg-blue-50 text-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            Board
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-2 text-sm ${viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            List
          </button>
        </div>

        <button onClick={openAddModal} className="btn-primary ml-auto">
          <Plus size={16} />
          Add Job
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : viewMode === 'board' ? (
        <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: 'calc(100vh - 220px)' }}>
          {STATUSES.map(status => {
            const statusJobs = jobsInStatus(status.key)
            const totalValue = statusJobs.reduce((sum, j) => sum + j.total_value, 0)
            return (
              <div key={status.key} className="flex-shrink-0 w-72 flex flex-col">
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-2.5 h-2.5 rounded-full ${status.color}`} />
                  <span className="text-sm font-semibold text-gray-700">{status.label}</span>
                  <span className="ml-auto text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                    {statusJobs.length}
                  </span>
                </div>
                {totalValue > 0 && (
                  <p className="text-xs text-gray-500 mb-2">{formatCurrency(totalValue)} total</p>
                )}

                <div className="flex-1 space-y-3">
                  {statusJobs.map(job => (
                    <div key={job.id} className="card p-3 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-gray-900 text-sm leading-tight flex-1">{job.title}</h3>
                        <span className={`ml-2 text-xs font-medium flex-shrink-0 ${priorityStyle(job.priority)}`}>
                          {job.priority === 'urgent' && <AlertCircle size={12} className="inline mr-0.5" />}
                          {job.priority}
                        </span>
                      </div>

                      {job.contact_name && (
                        <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                          <User size={11} />{job.contact_name}
                        </p>
                      )}

                      {job.description && (
                        <p className="text-xs text-gray-500 mb-2 line-clamp-2">{job.description}</p>
                      )}

                      <div className="flex items-center justify-between text-xs mt-2 pt-2 border-t border-gray-100">
                        <span className="flex items-center gap-1 text-gray-500">
                          <Calendar size={11} />
                          {formatDate(job.scheduled_date)}
                        </span>
                        {job.total_value > 0 && (
                          <span className="font-semibold text-gray-900 flex items-center gap-0.5">
                            <PoundSterling size={11} />
                            {formatCurrency(job.total_value).replace('£', '')}
                          </span>
                        )}
                      </div>

                      {job.notes && (
                        <p className="text-xs text-amber-700 bg-amber-50 rounded p-1.5 mt-2">{job.notes}</p>
                      )}

                      <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-gray-100">
                        {STATUSES.filter(s => s.key !== job.status).slice(0, 2).map(s => (
                          <button
                            key={s.key}
                            onClick={() => handleMoveStatus(job, s.key)}
                            className="text-xs px-2 py-0.5 rounded bg-gray-100 hover:bg-gray-200 text-gray-600"
                          >
                            → {s.label}
                          </button>
                        ))}
                        <button
                          onClick={() => openEditModal(job)}
                          className="text-xs px-2 py-0.5 rounded bg-gray-100 hover:bg-blue-100 text-blue-600 ml-auto"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(job.id)}
                          className="text-xs px-2 py-0.5 rounded bg-gray-100 hover:bg-red-100 text-red-600"
                        >
                          Del
                        </button>
                      </div>
                    </div>
                  ))}
                  {statusJobs.length === 0 && (
                    <div className="border-2 border-dashed border-gray-200 rounded-lg p-4 text-center">
                      <p className="text-xs text-gray-400">No jobs here</p>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Job</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Customer</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Priority</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Value</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {jobs.map(job => {
                const statusInfo = STATUSES.find(s => s.key === job.status)
                return (
                  <tr key={job.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{job.title}</p>
                      {job.description && <p className="text-xs text-gray-500 truncate max-w-48">{job.description}</p>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{job.contact_name || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={statusInfo?.badge || 'badge-gray'}>
                        {statusInfo?.label || job.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${priorityStyle(job.priority)}`}>{job.priority}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">{formatDate(job.scheduled_date)}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-gray-900">{formatCurrency(job.total_value)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <div className="relative group">
                          <button className="text-xs px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded flex items-center gap-1">
                            Move <ChevronDown size={10} />
                          </button>
                          <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 hidden group-hover:block min-w-32">
                            {STATUSES.filter(s => s.key !== job.status).map(s => (
                              <button
                                key={s.key}
                                onClick={() => handleMoveStatus(job, s.key)}
                                className="block w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 text-gray-700"
                              >
                                {s.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          onClick={() => openEditModal(job)}
                          className="text-xs px-2 py-1 bg-gray-100 hover:bg-blue-50 text-blue-600 rounded"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(job.id)}
                          className="text-xs px-2 py-1 bg-gray-100 hover:bg-red-50 text-red-600 rounded"
                        >
                          Del
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {jobs.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gray-400">No jobs found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">{editJob ? 'Edit Job' : 'Add New Job'}</h2>
              <button onClick={() => setShowModal(false)}>
                <X size={20} className="text-gray-400 hover:text-gray-600" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="label">Job Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="input-field"
                  placeholder="e.g. Composite Front Door Installation"
                />
              </div>
              <div>
                <label className="label">Customer</label>
                <select
                  value={form.contact_id}
                  onChange={e => setForm(f => ({ ...f, contact_id: e.target.value }))}
                  className="input-field"
                >
                  <option value="">Select customer...</option>
                  {contacts.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Description</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="input-field"
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Status</label>
                  <select
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    className="input-field"
                  >
                    {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Priority</label>
                  <select
                    value={form.priority}
                    onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
                    className="input-field"
                  >
                    {PRIORITIES.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Scheduled Date</label>
                  <input
                    type="date"
                    value={form.scheduled_date}
                    onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label">Job Value (£)</label>
                  <input
                    type="number"
                    value={form.total_value}
                    onChange={e => setForm(f => ({ ...f, total_value: e.target.value }))}
                    className="input-field"
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  className="input-field"
                  rows={2}
                  placeholder="Any special instructions..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : editJob ? 'Save Changes' : 'Add Job'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
