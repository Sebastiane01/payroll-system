/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, CheckCircle, Briefcase, Landmark, RefreshCw, Layers, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { Client } from '../types';

interface ClientsProps {
  activeClient: Client | null;
  onSelectClient: (client: Client) => void;
}

export default function Clients({ activeClient, onSelectClient }: ClientsProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Form State
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [billingCycle, setBillingCycle] = useState('Semi-monthly');

  const fetchClients = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('GET', '/api/clients');
      setClients(data);
      if (data.length > 0 && !activeClient) {
        // Automatically select the first client if none is selected
        onSelectClient(data[0]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch clients list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const openAddForm = () => {
    setEditId(null);
    setName('');
    setIndustry('');
    setBillingCycle('Semi-monthly');
    setShowForm(true);
  };

  const openEditForm = (client: Client) => {
    setEditId(client.id);
    setName(client.name);
    setIndustry(client.industry);
    setBillingCycle(client.billing_cycle);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !industry) {
      setError('Please provide a name and industry for the client.');
      return;
    }

    try {
      if (editId) {
        // Edit Mode
        const updated = await apiRequest('PUT', `/api/clients/${editId}`, {
          name,
          industry,
          billing_cycle: billingCycle,
        });
        setClients(clients.map((c) => (c.id === editId ? updated : c)));
        if (activeClient?.id === editId) {
          onSelectClient(updated);
        }
      } else {
        // Add Mode
        const created = await apiRequest('POST', '/api/clients', {
          name,
          industry,
          billing_cycle: billingCycle,
        });
        setClients([created, ...clients]);
        onSelectClient(created);
      }
      setShowForm(false);
      setName('');
      setIndustry('');
    } catch (err: any) {
      setError(err.message || 'Error saving client data.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you absolutely sure you want to delete this client? This will delete all referenced employees, timesheets, and invoicing records!')) {
      return;
    }

    try {
      await apiRequest('DELETE', `/api/clients/${id}`);
      const updatedClients = clients.filter((c) => c.id !== id);
      setClients(updatedClients);
      if (activeClient?.id === id) {
        if (updatedClients.length > 0) {
          onSelectClient(updatedClients[0]);
        } else {
          // No clients left
          window.location.reload();
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to delete client.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Upper Status Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            <h1 className="font-display text-xl font-bold text-slate-900">Manpower Client Management</h1>
          </div>
          <p className="text-slate-500 text-xs mt-1">Add, configure, or switch active client datasets to generate invoicing & payroll records.</p>
        </div>
        <button
          onClick={openAddForm}
          className="bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-medium px-4 py-2 rounded-xl transition shadow hover:shadow-md flex items-center gap-2 text-sm shrink-0"
        >
          <Plus className="w-4 h-4" /> Add New Client
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-100 text-rose-800 text-sm px-4 py-3 rounded-xl flex items-start gap-2.5">
          <ShieldAlert className="w-5 h-5 text-rose-500 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Editor/Creator Modal Drawer Form */}
      {showForm && (
        <div className="bg-slate-50 border border-indigo-100 rounded-2xl p-6 shadow-inner relative max-w-2xl">
          <h2 className="text-sm font-semibold text-indigo-950 uppercase tracking-wide mb-4">
            {editId ? 'Modify Client Configuration' : 'Create New Manpower Client'}
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Client Legal Name</label>
              <input
                type="text"
                required
                placeholder="Elite Security, Inc."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3.5 py-1.5 focus:outline-none text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Client Industry Sector</label>
              <input
                type="text"
                required
                placeholder="BPO / Logistics / Forestry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3.5 py-1.5 focus:outline-none text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Payroll Cycle Type</label>
              <select
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-xl px-3 px-1.5 focus:outline-none text-sm h-[38px]"
              >
                <option value="Weekly">Weekly</option>
                <option value="Semi-monthly">Semi-monthly (15-day periods)</option>
                <option value="Monthly">Monthly</option>
              </select>
            </div>
            <div className="md:col-span-3 flex justify-end gap-2.5 pt-3 border-t border-slate-200/50 mt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-1.5 border border-slate-200 text-slate-700 font-medium text-xs rounded-lg hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-medium text-xs rounded-lg transition"
              >
                {editId ? 'Update Client' : 'Save & Active'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grid of Deployed Clients */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
          <RefreshCw className="w-8 h-8 animate-spin text-indigo-600" />
          <p className="text-sm">Fetching associated client indices...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {clients.map((client) => {
            const isActive = activeClient?.id === client.id;
            return (
              <div
                key={client.id}
                className={`group border rounded-2xl p-5 bg-white shadow-sm transition-all duration-300 relative ${
                  isActive 
                    ? 'border-indigo-500 ring-4 ring-indigo-50' 
                    : 'border-slate-100 hover:border-slate-300 hover:shadow-md'
                }`}
              >
                {/* Selection badge */}
                {isActive && (
                  <div className="absolute top-4 right-4 bg-indigo-600 text-white font-mono text-[10px] px-2.5 py-1 rounded-full flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Managing Active
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-xl border ${isActive ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-slate-900 group-hover:text-indigo-600 transition-colors pr-20">{client.name}</h3>
                      <p className="text-slate-400 text-xs font-mono">{client.industry}</p>
                    </div>
                  </div>

                  <div className="border-t border-slate-50 pt-4 flex flex-col gap-2 font-sans">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Billing frequency</span>
                      <span className="font-semibold text-slate-800">{client.billing_cycle}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Client ID reference</span>
                      <span className="font-mono text-slate-600">ID #{client.id}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-50 flex items-center justify-between gap-2.5">
                    {!isActive ? (
                      <button
                        onClick={() => onSelectClient(client)}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3.5 py-1.5 rounded-lg transition"
                      >
                        Switch To Client
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                        <Landmark className="w-3.5 h-3.5 text-indigo-500" /> Active System Scope
                      </span>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditForm(client)}
                        title="Edit configurations"
                        className="p-1.5 rounded-lg border border-slate-100 text-slate-500 hover:text-indigo-600 hover:bg-slate-50 transition"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(client.id)}
                        title="Delete client database"
                        className="p-1.5 rounded-lg border border-slate-100 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
