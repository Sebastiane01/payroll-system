/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, Key, User as UserIcon, Loader2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../utils/api';

interface LoginProps {
  onLoginSuccess: (user: any, token: string) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Please fully enter your username and password.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const data = await apiRequest('POST', '/api/login', { username, password });
      
      // Store in localStorage
      localStorage.setItem('manpower_admin_token', data.token);
      localStorage.setItem('manpower_admin_user', JSON.stringify(data.user));
      
      onLoginSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4 selection:bg-indigo-500 selection:text-white">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden transition-all duration-300">
        
        {/* Card Header */}
        <div className="bg-indigo-600 px-6 py-8 text-center text-white relative">
          <div className="absolute top-4 right-4 bg-indigo-500/30 text-indigo-100 text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5 font-mono">
            <Shield className="w-3.5 h-3.5 text-indigo-200" /> Admin Access
          </div>
          <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/20">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Manpower Portal</h1>
          <p className="text-indigo-100 text-xs mt-1">Multi-Client Unified Payroll & Invoicing System</p>
        </div>

        {/* Card Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="bg-rose-50 border border-rose-100 text-rose-800 text-sm px-4 py-3 rounded-lg flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 tracking-wide uppercase">Username</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <UserIcon className="w-5 h-5" />
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-slate-950 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 tracking-wide uppercase">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Key className="w-5 h-5" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-slate-950 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 font-medium text-white py-3 rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Authenticating Admin...</span>
              </>
            ) : (
              <span>Access System Portal</span>
            )}
          </button>

          {/* Quick info helper */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-center text-xs text-slate-500">
            <p className="font-semibold text-slate-700">Initial System Setup Credentials:</p>
            <p className="mt-1 font-mono text-indigo-600">username: <span className="underline">admin</span> | password: <span className="underline">password</span></p>
          </div>
        </form>
      </div>

      <p className="text-slate-500 text-xs mt-6 font-mono">Elite Manpower Payroll System &bull; Active Node JS &bull; V1.0</p>
    </div>
  );
}
