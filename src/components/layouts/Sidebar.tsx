/**
 * MaaCare Sidebar Navigation
 * Used in the ASHA worker dashboard layout.
 */
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Heart,
  LayoutDashboard,
  Users,
  Bell,
  MessageSquare,
  LogOut,
  Activity,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
  { label: 'Mothers', path: '/mothers', icon: <Users size={18} /> },
  { label: 'Alerts', path: '/alerts', icon: <Bell size={18} /> },
  { label: 'Chat Demo', path: '/chat', icon: <MessageSquare size={18} /> },
];

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps) {
  const { worker, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
    onClose?.();
  };

  return (
    <div className="flex flex-col h-full bg-sidebar w-64">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-sidebar-border">
        <div className="w-9 h-9 rounded-lg bg-sidebar-primary flex items-center justify-center shrink-0">
          <Heart size={18} className="text-white" fill="white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-sidebar-foreground font-bold text-lg leading-tight">MaaCare</h1>
          <p className="text-sidebar-foreground/60 text-xs">Maternal Health</p>
        </div>
      </div>

      {/* Worker info */}
      {worker && (
        <div className="px-6 py-4 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-sidebar-accent flex items-center justify-center shrink-0">
              <span className="text-sidebar-foreground font-semibold text-sm">
                {worker.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sidebar-foreground font-medium text-sm truncate">{worker.name}</p>
              <p className="text-sidebar-foreground/60 text-xs truncate">{worker.village}, {worker.district}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-2">
            <Activity size={12} className="text-sidebar-primary shrink-0" />
            <span className="text-sidebar-foreground/60 text-xs">ASHA Worker</span>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150',
                isActive
                  ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              )
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 py-4 border-t border-sidebar-border">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={handleLogout}
        >
          <LogOut size={18} />
          Sign Out
        </Button>
      </div>
    </div>
  );
}
