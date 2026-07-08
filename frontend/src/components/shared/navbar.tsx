'use client';

import React from 'react';
import { Sun, Moon, Bell, Search, Layers } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export function Navbar({ 
  profile = { name: 'John Doe', email: 'john.doe@leadflow.io', role: 'Sales Director' } 
}: { 
  profile?: { name: string; email: string; role: string } 
}) {
  const { theme, toggleTheme } = useTheme();

  const initials = profile.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-card/95 backdrop-blur-xs">
      <div className="flex h-14 items-center justify-between px-6">
        
        {/* Left Side: Brand */}
        <div className="flex items-center space-x-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Layers className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sm leading-none text-foreground tracking-tight">LeadFlow</span>
            <span className="text-[10px] font-medium text-primary uppercase tracking-wider">AI CRM Importer</span>
          </div>
        </div>

        {/* Right Side: Actions */}
        <div className="flex items-center space-x-4">
          {/* Search bar */}
          <div className="relative w-64 hidden sm:block">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              placeholder="Search leads, jobs, logs..."
              className="w-full h-9 rounded-md bg-secondary pl-9 pr-4 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring border border-transparent focus:border-transparent transition-all"
            />
          </div>

          {/* Dark Mode Toggle */}
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors cursor-pointer"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {/* Notifications */}
          <button className="relative p-2 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors cursor-pointer">
            <Bell className="h-4 w-4" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary" />
          </button>

          {/* User Avatar */}
          <div className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-semibold text-foreground overflow-hidden border border-border">
            <span className="text-gray-700 dark:text-gray-300">{initials}</span>
          </div>
        </div>

      </div>
    </header>
  );
}

export default Navbar;
