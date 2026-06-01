/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { DollarSign, Settings, RefreshCw, Layers, ShieldCheck, ChevronDown, Check, Sliders, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { Client } from '../types';

interface PayrollEngineProps {
  activeClient: Client | null;
}

export default function PayrollEngine({ activeClient }: PayrollEngineProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Period Range
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Deduction Rates
  const [ratesId, setRatesId] = useState(1);
  const [sssRate, setSssRate] = useState('0.0450');
  const [philhealthRate, setPhilhealthRate] = useState('0.0250');
  const [pagibigRate, setPagibigRate] = useState('0.0200');
  const [taxRate, setTaxRate] = useState('0.1000');

  // Preview List
  const [records, setRecords] = useState<any[]>([]);

  // Period Date Range Setup
  useEffect(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    
    if (today.getDate() <= 15) {
      setStartDate(`${year}-${month}-01`);
      setEndDate(`${year}-${month}-15`);
    } else {
      const lastDay = new Date(year, today.getMonth() + 1, 0).getDate();
      setStartDate(`${year}-${month}-16`);
      setEndDate(`${year}-${month}-${lastDay}`);
    }
  }, []);

  // Fetch current database configuration rates
  const fetchRates = async () => {
    try {
      const data = await apiRequest('GET', '/api/deductions');
      setRatesId(data.id || 1);
      setSssRate(String(data.sss_rate));
      setPhilhealthRate(String(data.philhealth_rate));
      setPagibigRate(String(data.pagibig_rate));
      setTaxRate(String(data.tax_rate));
    } catch (err) {
      console.warn('Statutory rates table not fully ready, utilizing defaults.');
    }
  };

  useEffect(() => {
    fetchRates();
  }, []);

  const handleSaveRates = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      await apiRequest('POST', '/api/deductions', {
        id: ratesId,
        sss_rate: Number(sssRate),
        philhealth_rate: Number(philhealthRate),
        pagibig_rate: Number(pagibigRate),
        tax_rate: Number(taxRate),
      });
      setSuccessMsg('Statutory deduction rates updated in database configuration.');
      setShowSettings(false);
    } catch (err: any) {
      setError(err.message || 'Failed to modify deduction rates.');
    }
  };

  const handleCalculatePreview = async () => {
    if (!activeClient || !startDate || !endDate) return;
    setLoading(true);
    setError('');
    setSuccessMsg('');
    setRecords([]);

    try {
      const data = await apiRequest(
        'GET',
        `/api/payroll/calculate?client_id=${activeClient.id}&start_date=${startDate}&end_date=${endDate}`
      );
      setRecords(data);
    } catch (err: any) {
      setError(err.message || 'Error executing calculation algorithms.');
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePayroll = async () => {
    if (records.length === 0) return;
    if (!confirm(`Are you ready to finalize and commit payroll for ${records.length} employees? This will store records and issue the Client Billing Invoice.`)) {
      return;
    }

    setSaving(true);
    setError('');
    setSuccessMsg('');

    try {
      await apiRequest('POST', '/api/payroll/generate', {
        client_id: activeClient?.id,
        start_date: startDate,
        end_date: endDate,
        records,
      });

      setSuccessMsg('Payroll listings compiled and client invoice created successfully!');
      setRecords([]); // clear active calculation previews
    } catch (err: any) {
      setError(err.message || 'Error occurred while saving payroll database items.');
    } finally {
      setSaving(false);
    }
  };

  // Metrics Accumulators
  const totalGross = records.reduce((total: number, r: any) => total + Number(r.gross_pay), 0);
  const totalSSS = records.reduce((total: number, r: any) => total + Number(r.sss), 0);
  const totalPhilhealth = records.reduce((total: number, r: any) => total + Number(r.philhealth), 0);
  const totalPagibig = records.reduce((total: number, r: any) => total + Number(r.pagibig), 0);
  const totalTax = records.reduce((total: number, r: any) => total + Number(r.withholding_tax), 0);
  const totalDeductions = totalSSS + totalPhilhealth + totalPagibig + totalTax;
  const totalNet = totalGross - totalDeductions;

  if (!activeClient) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-slate-100 shadow-sm text-center">
        <DollarSign className="w-10 h-10 text-slate-400 mb-3" />
        <h3 className="font-display font-semibold text-slate-800">No Target Client Active</h3>
        <p className="text-slate-500 text-xs mt-1">Please configure client scopes in client management first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Upper header */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-indigo-600" />
            <h1 className="font-display text-xl font-bold text-slate-900">
              Payroll Engine Calculations &bull; <span className="text-indigo-600">{activeClient.name}</span>
            </h1>
          </div>
          <p className="text-slate-500 text-xs mt-1">Execute automated statutory deductions running against timesheet tallies & standard hour scales.</p>
        </div>

        {/* Date controllers split and settings toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
            <span className="text-slate-500 text-[10px] font-semibold uppercase mr-1">Period</span>
            <input
              type="date"
              value={startDate}
              onChange={(e: any) => setStartDate(e.target.value)}
              className="bg-transparent border-none text-slate-900 focus:outline-none focus:ring-0 font-mono text-xs cursor-pointer"
            />
            <span className="text-slate-400 mx-1">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e: any) => setEndDate(e.target.value)}
              className="bg-transparent border-none text-slate-900 focus:outline-none focus:ring-0 font-mono text-xs cursor-pointer"
            />
          </div>

          <button
            onClick={() => setShowSettings(!showSettings)}
            className="border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5"
          >
            <Settings className="w-3.5 h-3.5 text-slate-400" /> Statutory Rates settings
          </button>

          <button
            onClick={handleCalculatePreview}
            disabled={loading}
            className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-4 py-2 rounded-xl transition flex items-center gap-1.5"
          >
            {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
            Calculate Runs
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-100 text-rose-800 text-sm px-4 py-3 rounded-xl flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-500 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Database Driven rates configuration panel drawer drawer */}
      {showSettings && (
        <div className="bg-slate-50 border border-indigo-100 rounded-2xl p-6 shadow-inner max-w-3xl">
          <div className="flex items-center gap-2 mb-3">
            <Sliders className="w-4.5 h-4.5 text-indigo-600" />
            <h3 className="text-sm font-semibold text-indigo-950 uppercase tracking-wide">Statutory Deduction Scale Parameters (Formula Settings)</h3>
          </div>
          <form onSubmit={handleSaveRates} className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider">SSS Rate (e.g. 0.045 = 4.5%)</label>
              <input
                type="number"
                step="0.0001"
                required
                value={sssRate}
                onChange={(e: any) => setSssRate(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3 py-1.5 focus:outline-none text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider">PhilHealth Rate (e.g. 0.025 = 2.5%)</label>
              <input
                type="number"
                step="0.0001"
                required
                value={philhealthRate}
                onChange={(e: any) => setPhilhealthRate(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3 py-1.5 focus:outline-none text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Pag-IBIG Rate (e.g. 0.02 = 2.0%)</label>
              <input
                type="number"
                step="0.0001"
                required
                value={pagibigRate}
                onChange={(e: any) => setPagibigRate(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3 py-1.5 focus:outline-none text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Withholding Tax (e.g. 0.10 = 10.0%)</label>
              <input
                type="number"
                step="0.0001"
                required
                value={taxRate}
                onChange={(e: any) => setTaxRate(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3 py-1.5 focus:outline-none text-xs font-mono"
              />
            </div>
            <div className="col-span-2 md:col-span-4 flex justify-end gap-2 pt-2 border-t border-slate-200/50 mt-1">
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="px-3.5 py-1.5 border border-slate-200 text-slate-700 font-semibold text-xs rounded-lg hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition"
              >
                Apply Rates to DB
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Aggregate metric cards */}
      {records.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <h3 className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Total Gross Earnings</h3>
            <p className="font-display font-bold text-lg md:text-xl text-slate-950 mt-1">₱{totalGross.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <h3 className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Statutory Sells (SSS+Phil+Pag)</h3>
            <p className="font-display font-black text-lg md:text-xl text-slate-950 mt-1">₱{(totalSSS + totalPhilhealth + totalPagibig).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <h3 className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Withholding Tax Collector</h3>
            <p className="font-display font-bold text-lg md:text-xl text-slate-950 mt-1">₱{totalTax.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-indigo-100 bg-indigo-50/15 shadow-sm">
            <h3 className="text-indigo-600 text-[10px] uppercase font-bold tracking-wider">Consolidated Net Pay</h3>
            <p className="font-display font-extrabold text-lg md:text-xl text-indigo-700 mt-1">₱{totalNet.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
        </div>
      )}

      {/* Computed preview list */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {records.length === 0 ? (
          <div className="py-24 text-center text-slate-400">
            <p className="text-sm font-semibold">No Payroll Previews Loaded</p>
            <p className="text-xs text-slate-400 mt-1">Select period range parameters and press "Calculate Runs" above.</p>
          </div>
        ) : (
          <div>
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-center gap-3">
              <span className="text-xs text-slate-500 font-mono font-medium">Prepared listings count: <b className="text-slate-950">{records.length} computed</b></span>
              <button
                onClick={handleGeneratePayroll}
                disabled={saving}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs px-4.5 py-2 rounded-xl transition shadow flex items-center gap-1.5"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                Commit and Generate Payroll Master Records
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse table-fixed min-w-[1200px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/20 text-slate-500 text-[9px] uppercase font-extrabold tracking-wider">
                    <th className="px-4 py-3.5 w-[200px] sticky left-0 z-10 bg-slate-50/60">Worker profile</th>
                    <th className="px-3 py-3.5 text-right w-[80px]">Hourly Rate</th>
                    <th className="px-3 py-3.5 text-right w-[90px]">Hours (Reg/OT/ND)</th>
                    <th className="px-3 py-3.5 text-right">Gross Pay</th>
                    <th className="px-2 py-3.5 text-right">SSS</th>
                    <th className="px-2 py-3.5 text-right">PhilHealth</th>
                    <th className="px-2 py-3.5 text-right">Pag-IBIG</th>
                    <th className="px-2 py-3.5 text-right">Withholding Tax</th>
                    <th className="px-3 py-3.5 text-right">Deductions</th>
                    <th className="px-4 py-3.5 text-right bg-indigo-50/30 font-bold text-indigo-900">Net Pay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11px] text-slate-800">
                  {records.map((r: any) => (
                    <tr key={r.employee_id} className="hover:bg-slate-50/50 transition">
                      <td className="px-4 py-3.5 sticky left-0 z-10 bg-white font-semibold text-slate-900 flex flex-col justify-center h-[58px]">
                        <span>{r.employee_name}</span>
                        <span className="text-[9px] text-slate-400 font-mono font-medium truncate mt-0.5">{r.job_title}</span>
                      </td>
                      <td className="px-3 py-4 text-right font-mono text-slate-600">₱{Number(r.hourly_rate).toFixed(2)}</td>
                      <td className="px-3 py-4 text-right font-mono">
                        <div>
                          Reg: <span className="font-semibold">{r.regular_hours}h</span>
                        </div>
                        {r.overtime_hours > 0 && <div className="text-[9px] text-amber-600">OT: {r.overtime_hours}h</div>}
                      </td>
                      <td className="px-3 py-4 text-right font-mono font-bold text-slate-950">₱{Number(r.gross_pay).toFixed(2)}</td>
                      <td className="px-2 py-4 text-right font-mono text-rose-700">-₱{Number(r.sss).toFixed(2)}</td>
                      <td className="px-2 py-4 text-right font-mono text-rose-700">-₱{Number(r.philhealth).toFixed(2)}</td>
                      <td className="px-2 py-4 text-right font-mono text-rose-700">-₱{Number(r.pagibig).toFixed(2)}</td>
                      <td className="px-2 py-4 text-right font-mono text-rose-700">-₱{Number(r.withholding_tax).toFixed(2)}</td>
                      <td className="px-3 py-4 text-right font-mono text-rose-900 font-semibold">-₱{Number(r.total_deductions).toFixed(2)}</td>
                      <td className="px-4 py-4 text-right font-mono font-black text-indigo-700 bg-indigo-50/20 text-sm">₱{Number(r.net_pay).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
