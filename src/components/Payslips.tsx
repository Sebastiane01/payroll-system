/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Printer, Search, RefreshCw, AlertCircle, FileText, Calendar, ShieldCheck, Mail } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { Client, Employee } from '../types';

interface PayslipsProps {
  activeClient: Client | null;
}

export default function Payslips({ activeClient }: PayslipsProps) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [payrollHistory, setPayrollHistory] = useState<any[]>([]);
  const [selectedPayroll, setSelectedPayroll] = useState<any | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState('');

  // Fetch employees on component load
  useEffect(() => {
    const fetchEmps = async () => {
      if (!activeClient) return;
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('GET', `/api/employees?client_id=${activeClient.id}`);
        setEmployees(data);
        if (data.length > 0) {
          setSelectedEmp(data[0]);
        } else {
          setSelectedEmp(null);
          setPayrollHistory([]);
          setSelectedPayroll(null);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to list client deploys.');
      } finally {
        setLoading(false);
      }
    };
    fetchEmps();
  }, [activeClient]);

  // Fetch selected employee's payroll history
  useEffect(() => {
    const fetchHistory = async () => {
      if (!selectedEmp) {
        setPayrollHistory([]);
        setSelectedPayroll(null);
        return;
      }
      setLoadingHistory(true);
      setError('');
      try {
        // GET /api/payslip/employee/:id
        const history = await apiRequest('GET', `/api/payslip/employee/${selectedEmp.id}`);
        setPayrollHistory(history);
        if (history.length > 0) {
          setSelectedPayroll(history[0]); // Default to latest period
        } else {
          setSelectedPayroll(null);
        }
      } catch (err: any) {
        setPayrollHistory([]);
        setSelectedPayroll(null);
        setError(err.message || 'No payroll runs detected in archive for this employee.');
      } finally {
        setLoadingHistory(false);
      }
    };
    fetchHistory();
  }, [selectedEmp]);

  // Handle standard window print action
  const handlePrint = () => {
    window.print();
  };

  if (!activeClient) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-slate-100 shadow-sm text-center">
        <FileText className="w-10 h-10 text-slate-400 mb-3" />
        <h3 className="font-display font-semibold text-slate-800">No Client selected</h3>
        <p className="text-slate-500 text-xs mt-1">Please select an active client to configure payslips.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Selection Control Panel (Hidden during Printing) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4 no-print">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <h1 className="font-display text-xl font-bold text-slate-900">Employee Payslip Portal</h1>
          </div>
          <p className="text-slate-500 text-xs mt-1">Generate and print high-fidelity individual deployee compensation receipts.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-50 pt-4">
          
          {/* Employee Selector */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 tracking-wide uppercase">Select Deployed Worker</label>
            <select
              value={selectedEmp?.id || ''}
              onChange={(e) => {
                const emp = employees.find((x) => x.id === Number(e.target.value));
                setSelectedEmp(emp || null);
              }}
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3 py-2 text-xs focus:outline-none focus:bg-white transition-colors h-[38px]"
            >
              {employees.length === 0 ? (
                <option value="">No employees deployed</option>
              ) : (
                employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.first_name} {emp.last_name} ({emp.job_title})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Historical Period Selector */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 tracking-wide uppercase">Select Payroll Period</label>
            <select
              value={selectedPayroll ? selectedPayroll.id : ''}
              onChange={(e) => {
                const payroll = payrollHistory.find((p) => p.id === Number(e.target.value));
                setSelectedPayroll(payroll || null);
              }}
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3 py-2 text-xs focus:outline-none focus:bg-white transition-colors h-[38px]"
              disabled={payrollHistory.length === 0}
            >
              {payrollHistory.length === 0 ? (
                <option value="">No computed payroll records found</option>
              ) : (
                payrollHistory.map((p) => {
                  const startStr = new Date(p.period_start).toLocaleDateString();
                  const endStr = new Date(p.period_end).toLocaleDateString();
                  return (
                    <option key={p.id} value={p.id}>
                      {startStr} to {endStr} (₱{Number(p.net_pay).toFixed(2)})
                    </option>
                  );
                })
              )}
            </select>
          </div>

          {/* Print Trigger Action */}
          <div className="flex items-end">
            <button
              onClick={handlePrint}
              disabled={!selectedPayroll}
              className="w-full bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-indigo-400 text-white font-bold text-xs py-2.5 rounded-xl transition shadow flex items-center justify-center gap-2 h-[38px]"
            >
              <Printer className="w-4 h-4" /> Trigger Official Print (A4 Layout)
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-100 text-rose-800 text-sm px-4 py-3 rounded-xl flex items-start gap-2.5 no-print">
          <AlertCircle className="w-5 h-5 text-rose-500 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* A4 Payslip Print Render Area */}
      {selectedPayroll ? (
        <div className="flex justify-center py-4 bg-slate-50 border border-slate-200/50 rounded-2xl p-6 no-print-bg">
          <div className="print-area bg-white text-slate-950 p-8 border border-slate-300 w-[210mm] shadow-lg font-sans text-xs">
            
            {/* Header company labels */}
            <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
              <div>
                <h2 className="font-display text-lg font-black tracking-tight text-slate-900 uppercase">Elite Manpower Services, Inc.</h2>
                <p className="text-slate-500 font-mono text-[10px] mt-0.5">Corporate Manpower Agency & Contractor Services</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Securities, Maintenance & Logistics Deployment</p>
              </div>
              <div className="text-right">
                <span className="bg-slate-900 text-white font-bold py-1.5 px-3.5 tracking-wider uppercase rounded-md text-[10px] select-none">
                  Compensation Payslip
                </span>
                <p className="font-mono mt-2 pr-1 text-[10px] text-slate-500">Record ID: <b className="text-slate-800">PAY-R00{selectedPayroll.id}</b></p>
              </div>
            </div>

            {/* Profile Meta Cards */}
            <div className="grid grid-cols-2 gap-4 border-b border-dashed border-slate-300 py-3.5 my-1 bg-slate-50/50 p-3.5 rounded">
              <div className="space-y-1">
                <p className="text-slate-400 uppercase text-[9px] font-extrabold tracking-wide">Deployed Employee Parameters</p>
                <p className="font-bold text-sm text-slate-900">{selectedEmp?.first_name} {selectedEmp?.last_name}</p>
                <p className="text-slate-600 font-mono text-[10px]">{selectedEmp?.job_title}</p>
                <p className="text-slate-400 text-[9px]">Rate Scale: ₱{selectedEmp ? Number(selectedEmp.hourly_rate).toFixed(2) : '0.00'}/hour</p>
              </div>
              <div className="space-y-1 text-right">
                <p className="text-slate-400 uppercase text-[9px] font-extrabold tracking-wide">Assigned Scope / Coverage</p>
                <p className="font-semibold text-slate-800">{activeClient.name}</p>
                <p className="text-slate-500 text-[10px] font-mono">
                  {new Date(selectedPayroll.period_start).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })} to{' '}
                  {new Date(selectedPayroll.period_end).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
                </p>
                <p className="text-slate-400 text-[9px]">Cycle Frequency: {activeClient.billing_cycle}</p>
              </div>
            </div>

            {/* Attendance Breakdowns tally */}
            <div className="py-2">
              <h3 className="font-display font-bold uppercase text-[9px] text-slate-500 tracking-wider mb-2">Cycle Attendance Record</h3>
              <div className="grid grid-cols-4 gap-2 text-center font-mono text-[10px] bg-slate-100/60 p-2.5 rounded border border-slate-200/50">
                <div>
                  <div className="text-slate-400 uppercase text-[8px] tracking-wide">Regular Hours</div>
                  <div className="font-bold mt-1 text-slate-900">{selectedPayroll.regular_hours} h</div>
                </div>
                <div>
                  <div className="text-slate-400 uppercase text-[8px] tracking-wide">Overtime scale</div>
                  <div className="font-bold mt-1 text-slate-900">{selectedPayroll.overtime_hours} h</div>
                </div>
                <div>
                  <div className="text-slate-400 uppercase text-[8px] tracking-wide">Night Differential</div>
                  <div className="font-bold mt-1 text-slate-900">{selectedPayroll.night_diff_hours} h</div>
                </div>
                <div>
                  <div className="text-slate-400 uppercase text-[8px] tracking-wide">Paid Leave</div>
                  <div className="font-bold mt-1 text-slate-900">{selectedPayroll.leave_hours} h</div>
                </div>
              </div>
            </div>

            {/* Split breakdown of Earnings vs Deductions */}
            <div className="grid grid-cols-2 gap-8 my-5 border-t border-slate-200 pt-4">
              
              {/* Earnings column */}
              <div>
                <h3 className="font-display font-bold uppercase text-[9px] text-slate-600 tracking-wider bg-slate-50 p-1 px-2 border-l border-indigo-600 mb-3">Gross Earnings</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Regular Pay Duty</span>
                    <span className="font-mono text-slate-900">₱{Number(selectedPayroll.regular_pay).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Overtime Premium (1.25x)</span>
                    <span className="font-mono text-slate-900">₱{Number(selectedPayroll.overtime_pay).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Night Differential (15%)</span>
                    <span className="font-mono text-slate-900">₱{Number(selectedPayroll.night_diff_pay).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Paid Scheduled Leaves</span>
                    <span className="font-mono text-slate-900">₱{Number(selectedPayroll.leave_pay).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900 pt-1">
                    <span>Total Gross Earnings</span>
                    <span className="font-mono">₱{Number(selectedPayroll.gross_pay).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Deductions column */}
              <div>
                <h3 className="font-display font-bold uppercase text-[9px] text-slate-600 tracking-wider bg-slate-50 p-1 px-2 border-l border-rose-600 mb-3">Statutory Deductions</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">SSS Contribution</span>
                    <span className="font-mono text-slate-900">₱{Number(selectedPayroll.sss).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">PhilHealth Contribution</span>
                    <span className="font-mono text-slate-900">₱{Number(selectedPayroll.philhealth).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Pag-IBIG Contribution</span>
                    <span className="font-mono text-slate-900">₱{Number(selectedPayroll.pagibig).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Withholding Income Tax</span>
                    <span className="font-mono text-slate-900">₱{Number(selectedPayroll.withholding_tax).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-rose-700 pt-1">
                    <span>Total Tax & Statutory</span>
                    <span className="font-mono">-₱{Number(selectedPayroll.total_deductions).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Total Block row */}
            <div className="border-t-2 border-slate-900 pt-4 mt-6 flex justify-between items-center">
              <div>
                <p className="text-slate-400 text-[8px] uppercase font-bold tracking-wide">Recipient acknowledgement signature</p>
                <div className="border-b border-dashed border-slate-450 w-52 h-8 mt-1" />
                <p className="text-[9px] text-slate-400 font-mono mt-1">Acknowledged: {selectedEmp?.first_name} {selectedEmp?.last_name}</p>
              </div>
              <div className="text-right bg-indigo-50 border border-indigo-100 p-3.5 px-6 rounded-xl flex flex-col justify-center">
                <span className="text-indigo-650 text-[9px] uppercase font-extrabold tracking-wider leading-none">Net Bank Payout</span>
                <span className="font-display font-black text-slate-950 text-lg md:text-xl font-mono mt-1 leading-none">
                  ₱{Number(selectedPayroll.net_pay).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Sub certification message */}
            <div className="text-[8px] text-slate-400 text-center font-mono mt-12 pt-4 border-t border-slate-100">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-500" /> System calculated & verified under Bureau of Internal Revenue requirements. Confirmed via Admin.
              </span>
            </div>

          </div>
        </div>
      ) : (
        <div className="text-center py-24 bg-white rounded-2xl border border-slate-100 shadow-sm">
          <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display font-bold text-slate-800 text-sm">No Period Calculated for Employee</h3>
          <p className="text-slate-400 text-xs mt-1">Please calculate active ranges and generate payroll database entries first.</p>
        </div>
      )}
    </div>
  );
}
