/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Home, Users, Landmark, FileText, Calendar, ArrowRight, ShieldCheck, DollarSign } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { Client } from '../types';

interface DashboardProps {
  activeClient: Client | null;
  onNavigate: (tab: string) => void;
}

export default function Dashboard({ activeClient, onNavigate }: DashboardProps) {
  const [employeeCount, setEmployeeCount] = useState(0);
  const [billingTotal, setBillingTotal] = useState(0);
  const [billingCount, setBillingCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadDashboardStats = async () => {
      if (!activeClient) return;
      setLoading(true);
      try {
        const employees = await apiRequest('GET', `/api/employees?client_id=${activeClient.id}`);
        setEmployeeCount(employees.length);

        const bills = await apiRequest('GET', `/api/payslip/client/${activeClient.id}`);
        setBillingCount(bills.length);
        const sum = bills.reduce((total: number, b: any) => total + Number(b.total_amount), 0);
        setBillingTotal(sum);
      } catch (err) {
        console.warn('Stats lookup failed for active client.');
      } finally {
        setLoading(false);
      }
    };
    loadDashboardStats();
  }, [activeClient]);

  if (!activeClient) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-slate-100 shadow-sm text-center">
        <Home className="w-10 h-10 text-slate-400 mb-3" />
        <h3 className="font-display font-semibold text-slate-800">Welcome to Manpower Systems</h3>
        <p className="text-slate-500 text-xs mt-1">Please configure and select a client first to view operational logs.</p>
        <button
          onClick={() => onNavigate('clients')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 mt-4 rounded-xl transition"
        >
          Create / Manage Clients
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner */}
      <div className="bg-indigo-900 rounded-3xl p-6 md:p-8 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden shadow-md">
        <div className="space-y-2 relative z-10">
          <span className="bg-indigo-800/60 text-indigo-200 border border-indigo-750 font-mono text-[10px] px-3 py-1 rounded-full uppercase font-bold tracking-wider">
            Operational Dashboard
          </span>
          <h1 className="font-display text-2xl md:text-3xl font-black tracking-tight mt-1">
            Welcome Back, System Administrator
          </h1>
          <p className="text-indigo-200 text-xs md:text-sm">
            Currently monitoring manpower operations and compensation audits for <b className="text-white underline">{activeClient.name}</b>.
          </p>
        </div>
        <div className="w-28 h-28 bg-white/5 border border-white/10 rounded-full absolute -right-4 -bottom-4 shrink-0 pointer-events-none select-none blur-sm" />
      </div>

      {/* Main stats layout */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        
        {/* Card 1: employees */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wider leading-none">Deployed Personnel</p>
              <h3 className="font-display font-black text-2xl md:text-3xl text-slate-900 mt-2">{employeeCount}</h3>
            </div>
            <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <button
            onClick={() => onNavigate('employees')}
            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 mt-5 inline-flex items-center gap-1 group"
          >
            Manage Roster <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        {/* Card 2: Generated Bills count */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wider leading-none">Billing Invoices</p>
              <h3 className="font-display font-black text-2xl md:text-3xl text-slate-900 mt-2">{billingCount}</h3>
            </div>
            <div className="p-2 rounded-xl bg-violet-50 border border-violet-100 text-violet-600 shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
          </div>
          <button
            onClick={() => onNavigate('client-billing')}
            className="text-[11px] font-bold text-violet-600 hover:text-violet-700 mt-5 inline-flex items-center gap-1 group"
          >
            Review Billings <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        {/* Card 3: Sum total of invoices */}
        <div className="bg-white rounded-2xl p-6 border border-slate-150 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wider leading-none">Consolidated Billing Amount</p>
              <h3 className="font-display font-black text-xl md:text-2xl text-slate-950 mt-3 truncate max-w-[180px]">
                ₱{billingTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
            </div>
            <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <span className="text-[10px] text-slate-400 font-mono mt-5 block">Cumulative payments due</span>
        </div>

      </div>

      {/* Shortcuts layout */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <h3 className="font-display font-bold text-slate-900 text-sm mb-4">Quick Workflows Routing</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div
            onClick={() => onNavigate('timesheets')}
            className="border border-slate-100 hover:border-indigo-200 rounded-xl p-4 cursor-pointer hover:bg-slate-50/50 transition-all duration-300 group"
          >
            <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors text-xs flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400 group-hover:text-indigo-500" /> Attendance Ledger
            </h4>
            <p className="text-slate-500 text-[11px] mt-1">Open regular and overtime hour spreadsheet cell matrices.</p>
          </div>
          <div
            onClick={() => onNavigate('payroll')}
            className="border border-slate-100 hover:border-indigo-200 rounded-xl p-4 cursor-pointer hover:bg-slate-50/50 transition-all duration-300 group"
          >
            <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors text-xs flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 font-bold" /> Payroll Pipeline
            </h4>
            <p className="text-slate-500 text-[11px] mt-1">Execute statutory deduction checks and generate billing sums.</p>
          </div>
          <div
            onClick={() => onNavigate('payslips')}
            className="border border-slate-100 hover:border-indigo-200 rounded-xl p-4 cursor-pointer hover:bg-slate-50/50 transition-all duration-300 group"
          >
            <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors text-xs flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-slate-400 group-hover:text-indigo-500" /> Worker Payslips
            </h4>
            <p className="text-slate-500 text-[11px] mt-1">Review deployee itemizations and print receipts.</p>
          </div>
        </div>
      </div>

    </div>
  );
}
