'use client';

import React from 'react';
import { LayoutDashboard, Users, FileSpreadsheet, History, Settings, HelpCircle, HardDriveDownload } from 'lucide-react';
import { cn } from '../../utils/cn';

interface SidebarItemProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  isActive?: boolean;
  onClick?: () => void;
}

function SidebarItem({ icon: Icon, label, isActive, onClick }: SidebarItemProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center space-x-3 rounded-md px-3 py-2 text-xs font-medium transition-all cursor-pointer",
        isActive
          ? "bg-orange-50 text-primary dark:bg-orange-950/15"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
      )}
    >
      <Icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-muted-foreground")} />
      <span>{label}</span>
      {isActive && <div className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
    </button>
  );
}

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  return (
    <aside className="w-60 border-r border-border bg-card flex flex-col h-[calc(105vh-3.5rem)] py-5 px-3 space-y-6 select-none shrink-0">
      
      <div className="space-y-1">
        <span className="px-3 text-[10px] font-bold text-muted-foreground/70 uppercase tracking-wider block mb-2">
          CRM Menu
        </span>
        <SidebarItem
          icon={LayoutDashboard}
          label="Dashboard"
          isActive={activeTab === 'dashboard'}
          onClick={() => onTabChange('dashboard')}
        />
        <SidebarItem
          icon={Users}
          label="Lead Sources"
          isActive={activeTab === 'sources'}
          onClick={() => onTabChange('sources')}
        />
        <SidebarItem
          icon={FileSpreadsheet}
          label="Import CSV"
          isActive={activeTab === 'import'}
          onClick={() => onTabChange('import')}
        />
        <SidebarItem
          icon={HardDriveDownload}
          label="Imported Leads"
          isActive={activeTab === 'leads'}
          onClick={() => onTabChange('leads')}
        />
      </div>

      <div className="space-y-1">
        <span className="px-3 text-[10px] font-bold text-muted-foreground/70 uppercase tracking-wider block mb-2">
          System
        </span>
        <SidebarItem
          icon={History}
          label="History"
          isActive={activeTab === 'history'}
          onClick={() => onTabChange('history')}
        />
        <SidebarItem
          icon={Settings}
          label="Settings"
          isActive={activeTab === 'settings'}
          onClick={() => onTabChange('settings')}
        />
        <SidebarItem
          icon={HelpCircle}
          label="Help & Documentation"
          isActive={activeTab === 'help'}
          onClick={() => onTabChange('help')}
        />
      </div>

    </aside>
  );
}

export default Sidebar;
