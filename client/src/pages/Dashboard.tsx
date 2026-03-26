import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  Users,
  Briefcase,
  PoundSterling,
  TrendingUp,
  Plus,
  MessageSquare,
  FileText,
  Calendar,
  Clock,
  ArrowRight,
  Smartphone,
  Mail,
  Phone,
  Facebook,
} from 'lucide-react'
import StatCard from '../components/StatCard'
import { DashboardData, Lead, Job } from '../types'

const statusColors: Record<string, string> = {
  new: 'badge-blue',
  contacted: 'badge-yellow',
  quote_sent: 'badge-purple',
  won: 'badge-green',
  lost: 'badge-red',
}

const statusLabels: Record<string, string> = {
  new: 'New',
  contacted: 'Contacted',
  quote_sent: 'Quote Sent',
  won: 'Won',
  lost: 'Lost',
}

const jobStatusColors: Record<string, string> = {
  scheduled: 'badge-blue',
  in_progress: 'badge-yellow',
  completed: 'badge-green',
  invoiced: 'badge-purple',
}

const priorityColors: Record<string, string> = {
  low: 'text-gray-500',
  medium: 'text-yellow-600',
  high: 'text-orange-600',
  urgent: 'text-red-600',
}

const channelIcons: Record<string, JSX.Element> = {
  whatsapp: <Smartphone size={14} className="text-green-600" />,
  email: <Mail size={14} className="text-blue-600" />,
  messenger: <Facebook size={14} className="text-blue-800" />,
  sms: <Smartphone size={14} className="text-gray-600" />,
  phone: <Phone size={14} className="text-gray-600" />,
}

function formatDate(dateStr: string): string {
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

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(amount)
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    axios.get<DashboardData>('/api/dashboard')
      .then(res => setData(res.data))
      .catch(err => console.error('Dashboard error:', err))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-gray-500 text-sm">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="p-6">
        <p className="text-red-600">Failed to load dashboard data. Make sure the server is running.</p>
      </div>
    )
  }

  const { stats, recentLeads, upcomingJobs, leadsBySource, leadsByChannel } = data

  return (
    <div className="p-6 space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Leads"
          value={stats.totalLeads}
          subtitle={`${stats.newLeads} new this week`}
          icon={Users}
          iconColor="text-blue-600"
          iconBg="bg-blue-50"
        />
        <StatCard
          title="Jobs This Week"
          value={stats.jobsThisWeek}
          subtitle={`${stats.totalJobs} total jobs`}
          icon={Briefcase}
          iconColor="text-amber-600"
          iconBg="bg-amber-50"
        />
        <StatCard
          title="Quoted Value"
          value={formatCurrency(stats.quotedValue)}
          subtitle="Active quotes"
          icon={PoundSterling}
          iconColor="text-green-600"
          iconBg="bg-green-50"
        />
        <StatCard
          title="Conversion Rate"
          value={`${stats.conversionRate}%`}
          subtitle={`${stats.wonLeads} leads won`}
          icon={TrendingUp}
          iconColor="text-purple-600"
          iconBg="bg-purple-50"
        />
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Leads */}
        <div className="lg:col-span-2 card">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent Leads</h2>
            <button
              onClick={() => navigate('/leads')}
              className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              View all <ArrowRight size={14} />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Source</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Channel</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentLeads.map((lead: Lead) => (
                  <tr
                    key={lead.id}
                    className="hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => navigate('/leads')}
                  >
                    <td className="px-5 py-3">
                      <div>
                        <p className="font-medium text-gray-900">{lead.name}</p>
                        {lead.phone && <p className="text-xs text-gray-500">{lead.phone}</p>}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-gray-600 capitalize">
                        {lead.source === 'facebook_ad' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium">
                            <Facebook size={11} /> FB Ad
                          </span>
                        ) : (
                          <span className="text-xs capitalize">{lead.source}</span>
                        )}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1">
                        {channelIcons[lead.channel]}
                        <span className="text-xs text-gray-600 capitalize">{lead.channel}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={statusColors[lead.status]}>
                        {statusLabels[lead.status]}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Clock size={12} />
                        {formatDate(lead.created_at)}
                      </div>
                    </td>
                  </tr>
                ))}
                {recentLeads.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-gray-400 text-sm">
                      No leads yet. <button onClick={() => navigate('/leads')} className="text-blue-600 hover:underline">Add your first lead</button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Quick Actions */}
          <div className="card p-5">
            <h2 className="font-semibold text-gray-900 mb-3">Quick Actions</h2>
            <div className="space-y-2">
              <button
                onClick={() => navigate('/leads')}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition-colors text-sm font-medium"
              >
                <Plus size={16} />
                Add New Lead
              </button>
              <button
                onClick={() => navigate('/jobs')}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition-colors text-sm font-medium"
              >
                <Briefcase size={16} />
                Create New Job
              </button>
              <button
                onClick={() => navigate('/quotes')}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-700 transition-colors text-sm font-medium"
              >
                <FileText size={16} />
                Build a Quote
              </button>
              <button
                onClick={() => navigate('/communications')}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 transition-colors text-sm font-medium"
              >
                <MessageSquare size={16} />
                Send Outreach
              </button>
            </div>
          </div>

          {/* Lead Sources */}
          <div className="card p-5">
            <h2 className="font-semibold text-gray-900 mb-3">Lead Sources</h2>
            <div className="space-y-2">
              {leadsBySource.length === 0 && <p className="text-sm text-gray-400">No data yet</p>}
              {leadsBySource.map(item => {
                const total = leadsBySource.reduce((sum, i) => sum + i.count, 0)
                const pct = total > 0 ? Math.round((item.count / total) * 100) : 0
                return (
                  <div key={item.source}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-600 capitalize">{item.source === 'facebook_ad' ? 'Facebook Ad' : item.source}</span>
                      <span className="text-gray-900 font-medium">{item.count} ({pct}%)</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full">
                      <div
                        className="h-1.5 bg-blue-600 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Channel Breakdown */}
          <div className="card p-5">
            <h2 className="font-semibold text-gray-900 mb-3">Channels</h2>
            <div className="space-y-2">
              {leadsByChannel.map(item => (
                <div key={item.channel} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {channelIcons[item.channel] || <MessageSquare size={14} className="text-gray-400" />}
                    <span className="text-sm text-gray-600 capitalize">{item.channel}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{item.count}</span>
                </div>
              ))}
              {leadsByChannel.length === 0 && <p className="text-sm text-gray-400">No data yet</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming Jobs */}
      <div className="card">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Upcoming Jobs</h2>
          <button
            onClick={() => navigate('/jobs')}
            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            View all <ArrowRight size={14} />
          </button>
        </div>
        <div className="p-5">
          {upcomingJobs.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No upcoming jobs scheduled</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {upcomingJobs.map((job: Job) => (
                <div
                  key={job.id}
                  className="border border-gray-100 rounded-lg p-3 hover:border-blue-200 hover:bg-blue-50/30 cursor-pointer transition-all"
                  onClick={() => navigate('/jobs')}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-medium text-gray-900 text-sm leading-tight">{job.title}</h3>
                    <span className={`ml-2 ${jobStatusColors[job.status] || 'badge-gray'} flex-shrink-0`}>
                      {job.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mb-1">{job.contact_name || 'No customer'}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Calendar size={12} />
                      {job.scheduled_date ? new Date(job.scheduled_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'TBC'}
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`text-xs font-medium ${priorityColors[job.priority]}`}>
                        {job.priority}
                      </span>
                      {job.total_value > 0 && (
                        <span className="text-xs font-semibold text-gray-900 ml-2">
                          {formatCurrency(job.total_value)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Revenue summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5 md:col-span-1">
          <p className="text-sm text-gray-500">Revenue Completed</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(stats.revenueCompleted)}</p>
          <p className="text-xs text-gray-400 mt-1">From completed & invoiced jobs</p>
        </div>
        <div className="card p-5 md:col-span-1">
          <p className="text-sm text-gray-500">Total Contacts</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{stats.totalContacts}</p>
          <p className="text-xs text-gray-400 mt-1">Customers in database</p>
        </div>
        <div className="card p-5 md:col-span-1">
          <p className="text-sm text-gray-500">Leads Lost</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{stats.lostLeads}</p>
          <p className="text-xs text-gray-400 mt-1">Closed without conversion</p>
        </div>
      </div>
    </div>
  )
}
