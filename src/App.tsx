/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Layers,
  Users,
  Calendar,
  DollarSign,
  FileText,
  Landmark,
  Home,
  LogOut,
  ChevronDown,
  Database,
  Info,
  Shield,
  Loader2,
  Lock,
  Menu,
  X,
  RefreshCw
} from 'lucide-react';
import { apiRequest } from './utils/api';
import { Client } from './types';

// Import Views
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Clients from './components/Clients';
import Employees from './components/Employees';
import TimesheetGrid from './components/TimesheetGrid';
import PayrollEngine from './components/PayrollEngine';
import Payslips from './components/Payslips';
import ClientBilling from './components/ClientBilling';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);

  // Core Data Scopes
  const [clients, setClients] = useState<Client[]>([]);
  const [activeClient, setActiveClient] = useState<Client | null>(null);
  const [dbStatus, setDbStatus] = useState<any>(null);

  // Mobile menu sidebar
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Authenticate and load configurations on launch
  const checkSessionAndBootstrap = async () => {
    setLoading(true);
    const storedToken = localStorage.getItem('manpower_admin_token');
    const storedUser = localStorage.getItem('manpower_admin_user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
      
      // Load Clients & DB Status in background
      try {
        const clientsList = await apiRequest('GET', '/api/clients');
        setClients(clientsList);
        if (clientsList.length > 0) {
          setActiveClient(clientsList[0]);
        }
        
        const status = await apiRequest('GET', '/api/db-status');
        setDbStatus(status);
      } catch (e) {
        console.warn('Backend server not fully online yet.');
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    checkSessionAndBootstrap();
  }, [token]);

  const handleLoginSuccess = (signedUser: any, signedToken: string) => {
    setToken(signedToken);
    setUser(signedUser);
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    if (confirm('Are you sure you want to log out of the administrator portal?')) {
      localStorage.removeItem('manpower_admin_token');
      localStorage.removeItem('manpower_admin_user');
      setToken(null);
      setUser(null);
      setActiveTab('dashboard');
      setClients([]);
      setActiveClient(null);
      setDbStatus(null);
    }
  };

  const handleSwitchClient = (client: Client) => {
    setActiveClient(client);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-indigo-400 gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
        <p className="text-sm font-mono tracking-wider">Accessing secure workspace credentials...</p>
      </div>
    );
  }

  // Not Authenticated -> Mounting Login screen
  if (!token) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Sidebar menus definitions
  const sidebarTabs = [
    { id: 'dashboard', label: 'Monitor Dashboard', icon: Home },
    { id: 'clients', label: 'Clients Roster', icon: Layers },
    { id: 'employees', label: 'Deployed Workers', icon: Users },
    { id: 'timesheets', label: 'Attendance matrix', icon: Calendar },
    { id: 'payroll', label: 'Payroll Engine', icon: DollarSign },
    { id: 'payslips', label: 'Printable Payslips', icon: FileText },
    { id: 'client-billing', label: 'Client Invoicing', icon: Landmark },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-800 font-sans selection:bg-indigo-300">
      
      {/* 1. LEFT SIDEBAR (Hidden during Printing or on Mobile) */}
      <aside className="w-64 bg-slate-900 text-white shrink-0 hidden md:flex flex-col border-r border-slate-850 justify-between select-none no-print">
        <div className="flex flex-col">
          
          {/* Brand header */}
          <div className="p-6 border-b border-slate-850 flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-display font-black tracking-tight text-sm uppercase leading-tight">Elite Manpower</h2>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">Control panel &bull; v1.0</p>
            </div>
          </div>

          {/* Connected User Profile Info */}
          <div className="p-4 bg-slate-950/20 m-3 rounded-xl border border-slate-850 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 flex items-center justify-center font-bold font-mono text-xs uppercase">
              {user?.username?.substring(0, 2)}
            </div>
            <div className="truncate">
              <p className="text-[10px] uppercase font-mono tracking-wider leading-none text-indigo-400">Signed In</p>
              <p className="text-xs font-bold text-slate-200 mt-0.5 capitalize truncate">{user?.username || 'Admin Server'}</p>
            </div>
          </div>

          {/* Navigation link elements */}
          <nav className="p-3.5 space-y-1">
            {sidebarTabs.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-left text-xs font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/10'
                      : 'text-slate-400 hover:text-white hover:bg-slate-850'
                  }`}
                >
                  <TabIcon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom logout control */}
        <div className="p-4 border-t border-slate-850">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2.5 hover:bg-rose-950/20 text-slate-400 hover:text-rose-400 rounded-xl text-left text-xs font-bold transition-all duration-200 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" /> Log Out Portal
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER SIDEBAR (No Print) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/90 z-40 md:hidden flex justify-start no-print">
          <div className="w-64 bg-slate-900 text-white flex flex-col justify-between border-r border-slate-800">
            <div className="flex flex-col">
              <div className="p-6 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-indigo-500" />
                  <span className="font-display font-bold">Elite Manpower</span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 bg-slate-950/30 m-3 rounded-lg border border-slate-800">
                <p className="text-[10px] uppercase font-mono tracking-wider leading-none text-indigo-400">Signed In</p>
                <p className="text-sm font-bold text-slate-200 mt-1 capitalize">{user?.username}</p>
              </div>

              <nav className="p-3.5 space-y-1">
                {sidebarTabs.map((tab) => {
                  const TabIcon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-left text-xs font-semibold ${
                        isActive ? 'bg-indigo-650 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-850'
                      }`}
                    >
                      <TabIcon className="w-4 h-4" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            
            <div className="p-4 border-t border-slate-800">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-2 hover:bg-rose-950/25 text-slate-400 hover:text-rose-450 rounded-lg text-xs font-bold transition-all"
              >
                <LogOut className="w-4 h-4" /> Log Out Portal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. MAIN WORKSPACE CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* UPPER NAVIGATION BAR (Hidden during printing) */}
        <header className="h-16 bg-white border-b border-slate-100 flex items-center justify-between px-6 shrink-0 z-35 shadow-sm no-print">
          
          <div className="flex items-center gap-3">
            {/* Mobile menu trigger button */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Quick switcher active client */}
            {clients.length > 0 && activeClient && (
              <div className="relative group/switcher">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-205 rounded-xl px-3 py-1 cursor-pointer hover:bg-slate-110 active:scale-98 transition">
                  <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400 hidden sm:inline">Active Scope</span>
                  <span className="text-xs font-bold text-slate-800 truncate max-w-[120px] sm:max-w-[200px]">
                    {activeClient.name}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 transition-transform group-hover/switcher:translate-y-0.5" />
                </div>
                
                {/* Switcher drop down pane */}
                <div className="absolute top-full left-0 mt-1.5 w-64 bg-white border border-slate-200 shadow-xl rounded-2xl p-2 hidden group-hover/switcher:block z-55 animate-fade-in divide-y divide-slate-50">
                  <div className="px-2.5 py-1.5">
                    <p className="text-[9px] uppercase font-black text-slate-400 tracking-wider">Switch Operational Client</p>
                  </div>
                  <div className="pt-1.5 space-y-0.5 max-h-60 overflow-y-auto">
                    {clients.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSwitchClient(c)}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          activeClient.id === c.id
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Database Engine Status Panel */}
            {dbStatus && (
              <div className={`hidden lg:flex items-center gap-1.5 px-3 py-1 font-mono text-[10px] rounded-full border ${
                dbStatus.fallback_db
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}>
                <Database className={`w-3.5 h-3.5 ${dbStatus.fallback_db ? 'text-amber-500' : 'text-emerald-500'}`} />
                <span>
                  {dbStatus.fallback_db ? (
                    'Memory Engine Fallback'
                  ) : (
                    `MySQL Dynamic: ${dbStatus.database_name}`
                  )}
                </span>
              </div>
            )}

            {/* Quick helper badge */}
            <div className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition cursor-help relative group/help" title="System parameters help">
              <Info className="w-4 h-4 text-slate-500" />
              <div className="absolute right-0 top-full mt-2 w-72 bg-slate-900 text-slate-200 rounded-2xl p-4 shadow-2xl space-y-2 hidden group-hover/help:block z-55 text-[11px] leading-relaxed cursor-default uppercase-none">
                <p className="font-bold text-white border-b border-slate-800 pb-1.5 mb-1 text-xs">Employee Attendance Multipliers</p>
                <p>&bull; **Overtime Premium**: 1.25x hourly standard rate</p>
                <p>&bull; **NightDifferential**: 1.15x hourly standard rate</p>
                <p>&bull; **Leaves Benefit**: VL/SL/Special/Holiday count as 8 paid working hours</p>
                <p>&bull; **Agency Charge**: 10.0% Administrative Service markup on gross client wages</p>
              </div>
            </div>
          </div>
        </header>

        {/* 3. ACTIVE ROUTE CONTENT PANEL */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto no-print-bg">
          
          {/* Dynamic Database status warning alert in applet margins */}
          {dbStatus && dbStatus.fallback_db && activeTab === 'dashboard' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-900 text-xs flex items-start gap-3 shadow-inner mb-6 max-w-4xl no-print">
              <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-amber-950">Running Fallback In-Memory Relational Engine</p>
                <p className="text-slate-600 leading-normal">
                  The Express application could not establish an active socket connection to a local MySQL server (at <code>{dbStatus.mysql_host}</code>). 
                  To protect your experience, the system has automatically activated its real-time RAM SQL emulation. 
                  <b> Any edits here are fully functional and ready!</b> To link to your live XAMPP MySQL database in local testing, configure environment parameters (<code>DB_HOST</code>, <code>DB_USER</code>, <code>DB_PASSWORD</code>) in your offline workspace environment.
                </p>
              </div>
            </div>
          )}

          {/* Render Active Tab Components */}
          {activeTab === 'dashboard' && <Dashboard activeClient={activeClient} onNavigate={setActiveTab} />}
          {activeTab === 'clients' && <Clients activeClient={activeClient} onSelectClient={handleSwitchClient} />}
          {activeTab === 'employees' && <Employees activeClient={activeClient} />}
          {activeTab === 'timesheets' && <TimesheetGrid activeClient={activeClient} />}
          {activeTab === 'payroll' && <PayrollEngine activeClient={activeClient} />}
          {activeTab === 'payslips' && <Payslips activeClient={activeClient} />}
          {activeTab === 'client-billing' && <ClientBilling activeClient={activeClient} />}

        </main>
      </div>

    </div>
  );
}
