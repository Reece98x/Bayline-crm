import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Briefcase,
  FileText,
  List,
  MessageSquare,
  Settings,
  DoorOpen,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/leads', icon: Users, label: 'Leads' },
  { path: '/contacts', icon: UserCheck, label: 'Contacts' },
  { path: '/jobs', icon: Briefcase, label: 'Jobs' },
  { path: '/quotes', icon: FileText, label: 'Quotes' },
  { path: '/price-list', icon: List, label: 'Price List' },
  { path: '/communications', icon: MessageSquare, label: 'Communications' },
  { path: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const location = useLocation()

  return (
    <aside
      className={`flex flex-col h-full transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
      style={{ backgroundColor: '#1a2332' }}
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#2563eb' }}>
            <DoorOpen size={18} className="text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-white font-bold text-sm leading-tight truncate">Bayline</p>
              <p className="text-blue-300 text-xs leading-tight truncate">Carpentry CRM</p>
            </div>
          )}
        </div>
        <button
          onClick={onToggle}
          className="ml-auto flex-shrink-0 text-gray-400 hover:text-white transition-colors p-1 rounded"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ path, icon: Icon, label }) => {
          const isActive = location.pathname === path || location.pathname.startsWith(path + '/')
          return (
            <NavLink
              key={path}
              to={path}
              title={collapsed ? label : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 group ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon
                size={18}
                className={`flex-shrink-0 ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-white'}`}
              />
              {!collapsed && (
                <span className="text-sm font-medium truncate">{label}</span>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="px-4 py-3 border-t border-white/10">
          <p className="text-xs text-gray-500">Bayline Carpentry</p>
          <p className="text-xs text-gray-600">v1.0.0</p>
        </div>
      )}
    </aside>
  )
}
