/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Landmark, Printer, RefreshCw, AlertCircle, ShoppingBag, Calendar, CheckSquare, ShieldCheck, Mail, Phone, Inbox } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { Client } from '../types';

interface ClientBillingProps {
  activeClient: Client | null;
}

export default function ClientBilling({ activeClient }: ClientBillingProps) {
  const [billings, setBillings] = useState<any[]>([]);
  const [selectedBilling, setSelectedBilling] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchInvoices = async () => {
    if (!activeClient) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('GET', `/api/payslip/client/${activeClient.id}`);
      setBillings(data);
      if (data.length > 0) {
        setSelectedBilling(data[0]); // Default to newest invoice
      } else {
        setSelectedBilling(null);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch billing statements archive.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, [activeClient]);

  const handlePrint = () => {
    window.print();
  };

  if (!activeClient) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-slate-100 shadow-sm text-center">
        <Landmark className="w-10 h-10 text-slate-400 mb-3" />
        <h3 className="font-display font-semibold text-slate-800">No Target Active Client</h3>
        <p className="text-slate-500 text-xs mt-1">Select a client scope to configure invoicing statements.</p>
      </div>
    );
  }

  // Parse breakdown JSON payload
  let breakdownData: any = null;
  if (selectedBilling && selectedBilling.breakdown_json) {
    try {
      breakdownData = typeof selectedBilling.breakdown_json === 'string'
        ? JSON.parse(selectedBilling.breakdown_json)
        : selectedBilling.breakdown_json;
    } catch (e) {
      console.error('Failed to parse billing details breakdown payload.', e);
    }
  }

  return (
    <div className="space-y-6">
      
      {/* Control Panel Section (Hidden when Printing) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4 no-print">
        <div>
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5 text-indigo-600" />
            <h1 className="font-display text-xl font-bold text-slate-900">Client Billing Statements</h1>
          </div>
          <p className="text-slate-500 text-xs mt-1">Review aggregated billing logs, service fees, and issue print-friendly invoices for deployment charges.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-50 pt-4">
          
          {/* Select invoice history dropdown */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 tracking-wide uppercase">Select Generated Billing Invoice</label>
            <select
              value={selectedBilling ? selectedBilling.id : ''}
              onChange={(e) => {
                const b = billings.find((x) => x.id === Number(e.target.value));
                setSelectedBilling(b || null);
              }}
              className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3 py-2 text-xs focus:outline-none focus:bg-white h-[38px] transition-colors"
              disabled={billings.length === 0}
            >
              {billings.length === 0 ? (
                <option value="">No invoices generated yet</option>
              ) : (
                billings.map((b) => {
                  const startStr = new Date(b.period_start).toLocaleDateString();
                  const endStr = new Date(b.period_end).toLocaleDateString();
                  return (
                    <option key={b.id} value={b.id}>
                      Period {startStr} - {endStr} (Total: ₱{b.total_amount.toLocaleString()})
                    </option>
                  );
                })
              )}
            </select>
          </div>

          {/* Trigger Print Button */}
          <div className="flex items-end">
            <button
              onClick={handlePrint}
              disabled={!selectedBilling}
              className="w-full bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-indigo-400 text-white font-bold text-xs py-2.5 rounded-xl transition shadow flex items-center justify-center gap-2 h-[38px]"
            >
              <Printer className="w-4 h-4" /> Trigger Official Billing Print (A4)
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

      {/* Printable Invoice Statement Container */}
      {selectedBilling && breakdownData ? (
        <div className="flex justify-center py-4 bg-slate-50 border border-slate-200/50 rounded-2xl p-6 no-print-bg">
          <div className="print-area bg-white text-slate-950 p-10 border border-slate-300 w-[210mm] shadow-lg font-sans text-xs">
            
            {/* Header Block branding */}
            <div className="flex justify-between items-start border-b-2 border-slate-950 pb-6 mb-6">
              <div>
                <h2 className="font-display text-lg font-black tracking-tight text-slate-900 uppercase">Elite Manpower Services, Inc.</h2>
                <div className="text-slate-500 font-mono text-[10px] space-y-0.5 mt-1.5 list-none">
                  <li>Manpower Contractor & Placement Services</li>
                  <li>Email: accounting@elitemanpower.ph | Tel: +63 (2) 8888-1234</li>
                  <li>Main Office: Ayala Avenue, Makati City, Metro Manila</li>
                </div>
              </div>
              <div className="text-right">
                <span className="bg-indigo-950 text-white font-bold py-1.5 px-3.5 tracking-wider uppercase rounded text-[10px] select-none">
                  Billing statement
                </span>
                <div className="font-mono mt-3 text-[10px] space-y-0.5 leading-tight text-slate-500">
                  <p>Invoice No: <b className="text-slate-900">EMS-INV-{selectedBilling.id}</b></p>
                  <p>Created Date: <span className="font-sans font-normal text-slate-800">{new Date(selectedBilling.created_at).toLocaleDateString()}</span></p>
                  <p>Due Date: <span className="font-sans font-normal text-slate-800">{new Date(new Date(selectedBilling.created_at).getTime() + 15*24*60*60*1000).toLocaleDateString()}</span></p>
                </div>
              </div>
            </div>

            {/* Billing addresses flow */}
            <div className="grid grid-cols-2 gap-8 my-6">
              <div>
                <p className="text-slate-400 uppercase text-[9px] font-extrabold tracking-wide mb-1 px-1">Manpower Agency Credentials</p>
                <div className="border border-slate-100 bg-slate-50/50 p-3.5 rounded-lg text-slate-700 leading-normal space-y-0.5">
                  <p className="font-bold text-slate-950">Elite Manpower Services, Inc.</p>
                  <p>Tax Identification: TIN-004-982-120-000</p>
                  <p>Authorized Broker Account: BPI Makati Main #0093-1122</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-slate-400 uppercase text-[9px] font-extrabold tracking-wide mb-1 px-1">Bill Invoice To</p>
                <div className="border border-slate-100 bg-slate-50/50 p-3.5 rounded-lg text-slate-700 leading-normal text-right space-y-0.5">
                  <p className="font-bold text-slate-950">{selectedBilling.client_name || activeClient.name}</p>
                  <p>Industry Segment: {selectedBilling.industry || activeClient.industry}</p>
                  <p className="font-mono text-[10px] text-indigo-700 font-semibold mt-0.5">Payment Frequency Scheme: {activeClient.billing_cycle}</p>
                </div>
              </div>
            </div>

            {/* Subject Details Banner */}
            <div className="bg-slate-900 text-indigo-50 font-medium px-4 py-2.5 rounded-lg flex justify-between tracking-wide uppercase text-[9px] font-bold">
              <span>Deployed Personnel Billing Period Cover</span>
              <span className="font-mono text-white text-right">
                {new Date(selectedBilling.period_start).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })} —{' '}
                {new Date(selectedBilling.period_end).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
              </span>
            </div>

            {/* Itemized Table of deployed workers */}
            <div className="my-6">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-900 text-slate-500 uppercase text-[9px] font-bold tracking-wider">
                    <th className="py-2.5">Deployed Employee Profile</th>
                    <th className="py-2.5 text-center">Service Hours</th>
                    <th className="py-2.5 text-center">Leave (Duty)</th>
                    <th className="py-2.5 text-right">Manpower Settle Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-slate-800 text-[10px]">
                  {breakdownData.employees.map((emp: any, idx: number) => {
                    const totalHours = emp.regular_hours + emp.overtime_hours;
                    return (
                      <tr key={idx} className="hover:bg-slate-50/20">
                        <td className="py-2.5 font-sans leading-snug">
                          <div className="font-bold text-slate-950">{emp.name}</div>
                          <div className="text-[9px] text-slate-400 font-mono mt-0.5">ID: EMP-00{emp.employee_id}</div>
                        </td>
                        <td className="py-2.5 text-center">
                          <div>
                            Regular: <span className="font-semibold">{emp.regular_hours}h</span>
                          </div>
                          {emp.overtime_hours > 0 && <div className="text-[9px] text-amber-700">OT Sched: {emp.overtime_hours}h</div>}
                        </td>
                        <td className="py-2.5 text-center text-slate-600">
                          {emp.leave_hours > 0 ? `${emp.leave_hours}h paid` : 'working'}
                        </td>
                        <td className="py-2.5 text-right font-semibold text-slate-950">₱{Number(emp.gross_pay).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Invoice Total calculation summary card */}
            <div className="border-t border-slate-200 pt-4 flex justify-between items-start my-6">
              <div className="w-[45%] text-slate-500 leading-normal">
                <p className="font-bold text-slate-700 uppercase text-[8px] tracking-wider mb-1">Invoicing Conditions</p>
                <div className="text-[10px] leading-relaxed list-inside list-disc space-y-0.5">
                  <p>&bull; Settlements in Peso are due strictly within 15 calendar days from billing generation.</p>
                  <p>&bull; Late balances are subject to a standard 2.0% monthly administration fine fee.</p>
                  <p>&bull; Inquiries should be sent directly to corporate accounts: invoice@elitemanpower.ph.</p>
                </div>
              </div>
              <div className="w-[45%] text-right font-mono text-xs space-y-2">
                <div className="flex justify-between border-b border-slate-100 pb-1 text-slate-600">
                  <span className="font-sans">Sum of Manpower Costs:</span>
                  <span>₱{breakdownData.manpower_cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1 text-slate-600">
                  <span className="font-sans">Admin Charge Agency Fee ({breakdownData.service_fee_rate * 100}%):</span>
                  <span>₱{breakdownData.service_fee.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-950 text-sm pt-1">
                  <span className="font-sans">TOTAL SYSTEM DUE:</span>
                  <span className="text-indigo-700">₱{selectedBilling.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            {/* Signatures audit trails */}
            <div className="grid grid-cols-2 gap-8 mt-12 border-t border-slate-200 pt-8 text-center text-[10px] leading-relaxed">
              <div className="space-y-4">
                <p className="text-slate-400 uppercase text-[8px] tracking-wider font-extrabold">Prepared & Audited By</p>
                <div className="border-b border-dashed border-slate-350 w-44 mx-auto" />
                <p className="font-medium text-slate-700 font-sans mt-1">Elite Accounts Comptroller Team</p>
              </div>
              <div className="space-y-4">
                <p className="text-slate-400 uppercase text-[8px] tracking-wider font-extrabold">Client Authorized Approval</p>
                <div className="border-b border-dashed border-slate-350 w-44 mx-auto" />
                <p className="font-medium text-slate-700 font-sans mt-0.5">{selectedBilling.client_name || activeClient.name}</p>
              </div>
            </div>

            {/* Sub certification logs */}
            <div className="text-[8px] text-slate-400 text-center font-mono mt-12 pt-4 border-t border-slate-100">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3" /> Electronic statement generated via verified system REST api portal on behalf of Elite manpower services, Inc.
              </span>
            </div>

          </div>
        </div>
      ) : (
        <div className="text-center py-24 bg-white rounded-2xl border border-slate-100 shadow-sm">
          <Inbox className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display font-medium text-slate-800 text-sm">No Client Invoices Found</h3>
          <p className="text-slate-400 text-xs mt-1">Please calculate coverage for this client and generate payroll parameters first.</p>
        </div>
      )}
    </div>
  );
}
