/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, UserPlus, Search, RefreshCw, AlertCircle, ShieldCheck, DollarSign } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { Client, Employee } from '../types';

interface EmployeesProps {
  activeClient: Client | null;
}

export default function Employees({ activeClient }: EmployeesProps) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Form State
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [first_name, setFirstName] = useState('');
  const [last_name, setLastName] = useState('');
  const [job_title, setJobTitle] = useState('');
  const [hourly_rate, setHourlyRate] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');

  const fetchEmployees = async () => {
    if (!activeClient) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('GET', `/api/employees?client_id=${activeClient.id}`);
      setEmployees(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch associated employee registers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [activeClient]);

  const openAddForm = () => {
    setEditId(null);
    setFirstName('');
    setLastName('');
    setJobTitle('');
    setHourlyRate('');
    setStatus('Active');
    setShowForm(true);
  };

  const openEditForm = (emp: Employee) => {
    setEditId(emp.id);
    setFirstName(emp.first_name);
    setLastName(emp.last_name);
    setJobTitle(emp.job_title);
    setHourlyRate(String(emp.hourly_rate));
    setStatus(emp.status);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient) return;
    
    if (!first_name || !last_name || !job_title || !hourly_rate) {
      setError('Please fill in all employee input slots.');
      return;
    }

    const rateNum = Number(hourly_rate);
    if (isNaN(rateNum) || rateNum <= 0) {
      setError('Hourly rate must be a positive decimal number.');
      return;
    }

    try {
      if (editId) {
        const updated = await apiRequest('PUT', `/api/employees/${editId}`, {
          first_name,
          last_name,
          job_title,
          hourly_rate: rateNum,
          status,
        });
        setEmployees(employees.map((e) => (e.id === editId ? { ...e, ...updated } : e)));
      } else {
        const created = await apiRequest('POST', '/api/employees', {
          client_id: activeClient.id,
          first_name,
          last_name,
          job_title,
          hourly_rate: rateNum,
          status,
        });
        setEmployees([created, ...employees]);
      }
      setShowForm(false);
    } catch (err: any) {
      setError(err.message || 'Failed to preserve employee record.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to remove this employee from the payroll register? This will delete all historic timesheet listings and generated payslips!')) {
      return;
    }

    try {
      await apiRequest('DELETE', `/api/employees/${id}`);
      setEmployees(employees.filter((e) => e.id !== id));
    } catch (err: any) {
      setError(err.message || 'Failed to remove employee.');
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const fullName = `${emp.first_name} ${emp.last_name}`.toLowerCase();
    const query = searchQuery.toLowerCase();
    return fullName.includes(query) || emp.job_title.toLowerCase().includes(query);
  });

  if (!activeClient) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-slate-100 shadow-sm text-center">
        <AlertCircle className="w-10 h-10 text-slate-400 mb-3" />
        <h3 className="font-display font-semibold text-slate-800">No Client Selected</h3>
        <p className="text-slate-500 text-xs mt-1">Please select or configure a client first in Client Management.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Upper bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-indigo-600" />
            <h1 className="font-display text-xl font-bold text-slate-900">
              Employees &bull; <span className="text-indigo-600">{activeClient.name}</span>
            </h1>
          </div>
          <p className="text-slate-500 text-xs mt-1">Manage personnel registry roster, job classifications, and standard rates for active accounts.</p>
        </div>
        <button
          onClick={openAddForm}
          className="bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-medium px-4 py-2 rounded-xl transition shadow hover:shadow-md flex items-center gap-2 text-sm shrink-0"
        >
          <Plus className="w-4 h-4" /> Deploy New Employee
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-100 text-rose-800 text-sm px-4 py-3 rounded-xl flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-500 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Editor/Creator Modal Form */}
      {showForm && (
        <div className="bg-slate-50 border border-indigo-100 rounded-2xl p-6 shadow-inner max-w-4xl">
          <h2 className="text-sm font-semibold text-indigo-950 uppercase tracking-wide mb-4">
            {editId ? 'Edit Deployee Profile' : `Deploy New Employee to ${activeClient.name}`}
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">First Name</label>
              <input
                type="text"
                required
                placeholder="John"
                value={first_name}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3.5 py-1.5 focus:outline-none text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Last Name</label>
              <input
                type="text"
                required
                placeholder="Doe"
                value={last_name}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3.5 py-1.5 focus:outline-none text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Job Title / Designation</label>
              <input
                type="text"
                required
                placeholder="Security Guard Level II"
                value={job_title}
                onChange={(e) => setJobTitle(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3.5 py-1.5 focus:outline-none text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Hourly Billable Rate (₱)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-medium text-xs">₱</span>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="87.00"
                  value={hourly_rate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl pl-7 pr-3.5 py-1.5 focus:outline-none text-sm"
                />
              </div>
            </div>
            <div className="space-y-1 col-span-1">
              <label className="text-xs font-medium text-slate-700">Deployment Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3 focus:outline-none text-sm h-[38px]"
              >
                <option value="Active">Active / Engaged</option>
                <option value="Inactive">Inactive / Suspended</option>
              </select>
            </div>
            <div className="md:col-span-5 flex justify-end gap-2 pt-2 border-t border-slate-200/50 mt-1">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-1.5 border border-slate-200 text-slate-700 font-medium text-xs rounded-lg hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-lg transition"
              >
                {editId ? 'Modify Details' : 'Deploy Employee'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Roster list & search */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        
        {/* Search header bar */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="relative w-full sm:max-w-xs">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search by name or designation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 bg-white border border-slate-200 focus:border-indigo-500 text-slate-950 rounded-xl text-xs focus:outline-none transition-colors"
            />
          </div>
          <span className="text-slate-400 text-xs font-mono">
            Count: <span className="font-semibold text-slate-800">{filteredEmployees.length} registered</span>
          </span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-600" />
            <p className="text-sm">Accessing manpower profiles roster...</p>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="py-20 text-center text-slate-400">
            <p className="text-sm">No employees match this query or client deployment.</p>
            <p className="text-[11px] text-slate-400 mt-1">Deploy an employee first by clicking "Deploy New Employee" above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/45 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                  <th className="px-6 py-3.5">Deployment ID</th>
                  <th className="px-6 py-3.5">Employee Name</th>
                  <th className="px-6 py-3.5">Job Designation</th>
                  <th className="px-6 py-3.5 text-right">Standard Hourly Rate</th>
                  <th className="px-6 py-3.5 text-center">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
                {filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/50 transition">
                    <td className="px-6 py-4 font-mono text-slate-500">EMP-00{emp.id}</td>
                    <td className="px-6 py-4 font-semibold text-slate-900">{emp.first_name} {emp.last_name}</td>
                    <td className="px-6 py-4 text-slate-700 font-mono-none">{emp.job_title}</td>
                    <td className="px-6 py-4 text-right font-mono font-medium text-slate-900">₱{Number(emp.hourly_rate).toFixed(2)}/hr</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                        emp.status === 'Active' 
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' 
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${emp.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        {emp.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditForm(emp)}
                          className="p-1 rounded bg-slate-100 text-slate-600 hover:text-indigo-600 hover:bg-slate-200 transition"
                          title="Modify personnel parameters"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(emp.id)}
                          className="p-1 rounded bg-slate-100 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Remove from organization"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
