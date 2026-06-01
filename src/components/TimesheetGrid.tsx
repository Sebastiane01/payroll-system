/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Calendar, Search, RefreshCw, Save, ChevronLeft, ChevronRight, Info, Plus, Check, Clock, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { Client, Employee, TimesheetEntry, EmployeeTimesheetRow } from '../types';

interface TimesheetGridProps {
  activeClient: Client | null;
}

export default function TimesheetGrid({ activeClient }: TimesheetGridProps) {
  const [rows, setRows] = useState<EmployeeTimesheetRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Period Date Range States - default to current Semi-Monthly period
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Active cell edit selector
  const [editingCell, setEditingCell] = useState<{
    employeeId: number;
    date: string;
    employeeName: string;
  } | null>(null);

  // Buffer fields for active editing cell
  const [editRegular, setEditRegular] = useState('8');
  const [editOvertime, setEditOvertime] = useState('0');
  const [editNightDiff, setEditNightDiff] = useState('0');
  const [editLeaveType, setEditLeaveType] = useState<'' | 'VL' | 'SL' | 'Holiday' | 'Special Leave'>('');

  // Generate date range of strings YYYY-MM-DD
  const getDatesInRange = (startStr: string, endStr: string): string[] => {
    if (!startStr || !endStr) return [];
    const start = new Date(startStr);
    const end = new Date(endStr);
    const dates: string[] = [];

    const current = new Date(start);
    while (current <= end) {
      dates.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }
    return dates;
  };

  const datesList = getDatesInRange(startDate, endDate);

  // Set default dates based on Philippine semi-monthly period (1-15 or 16-end)
  const initializeDefaultDates = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    
    if (today.getDate() <= 15) {
      setStartDate(`${year}-${month}-01`);
      setStartDate(`${year}-${month}-01`);
      setEndDate(`${year}-${month}-15`);
    } else {
      const lastDay = new Date(year, today.getMonth() + 1, 0).getDate();
      setStartDate(`${year}-${month}-16`);
      setEndDate(`${year}-${month}-${lastDay}`);
    }
  };

  useEffect(() => {
    initializeDefaultDates();
  }, []);

  const fetchTimesheets = async () => {
    if (!activeClient || !startDate || !endDate) return;
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const data = await apiRequest(
        'GET',
        `/api/timesheet?client_id=${activeClient.id}&start_date=${startDate}&end_date=${endDate}`
      );
      setRows(data);
    } catch (err: any) {
      setError(err.message || 'Failed to sync timesheet matrix.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimesheets();
  }, [activeClient, startDate, endDate]);

  // Handle cell selection to trigger edit panel model
  const selectCell = (empId: number, dateStr: string, empName: string, entry?: TimesheetEntry) => {
    setEditingCell({ employeeId: empId, date: dateStr, employeeName: empName });
    
    if (entry) {
      setEditRegular(String(entry.regular_hours));
      setEditOvertime(String(entry.overtime_hours));
      setEditNightDiff(String(entry.night_differential_hours));
      setEditLeaveType(entry.paid_leave_type);
    } else {
      // Defaults
      setEditRegular('8');
      setEditOvertime('0');
      setEditNightDiff('0');
      setEditLeaveType('');
    }
  };

  // Safe apply cell parameters to dynamic rows buffers
  const applyCellChanges = () => {
    if (!editingCell) return;
    const { employeeId, date } = editingCell;

    const reg = Math.max(0, Math.min(24, Number(editRegular) || 0));
    const ot = Math.max(0, Math.min(24, Number(editOvertime) || 0));
    const nd = Math.max(0, Math.min(24, Number(editNightDiff) || 0));

    setRows(prevRows => 
      prevRows.map(row => {
        if (row.employee.id === employeeId) {
          const updatedEntries = { ...row.entries };
          updatedEntries[date] = {
            employee_id: employeeId,
            date,
            regular_hours: reg,
            overtime_hours: ot,
            night_differential_hours: nd,
            paid_leave_type: editLeaveType,
          };
          return { ...row, entries: updatedEntries };
        }
        return row;
      })
    );

    setEditingCell(null);
  };

  // Convert entire grid state back and trigger batch upsert REST API
  const saveTimesheetGrid = async () => {
    setSaving(true);
    setError('');
    setMessage('');

    const recordsToSave: TimesheetEntry[] = [];
    rows.forEach(row => {
      datesList.forEach(date => {
        const entry = row.entries[date];
        if (entry) {
          recordsToSave.push(entry);
        } else {
          // If no entry exists during cycle, push standard 8 hours zero-fill defaults
          recordsToSave.push({
            employee_id: row.employee.id,
            date,
            regular_hours: 8,
            overtime_hours: 0,
            night_differential_hours: 0,
            paid_leave_type: '',
          });
        }
      });
    });

    try {
      await apiRequest('POST', '/api/timesheet', { entries: recordsToSave });
      setMessage('Bulk timesheet modifications committed successfully.');
      fetchTimesheets(); // Reload fresh from Database
    } catch (err: any) {
      setError(err.message || 'Failed to persist timesheet registers.');
    } finally {
      setSaving(false);
    }
  };

  // Fast auto fill default schedule (8 hr / 0 OT per day) to speed up operations!
  const autoFillStandardSchedules = () => {
    if (!confirm('This will populate all dates in this period with standard 8-hour regular shifts for empty entries. Proceeed?')) {
      return;
    }

    setRows(prevRows => 
      prevRows.map(row => {
        const filledEntries = { ...row.entries };
        datesList.forEach(date => {
          if (!filledEntries[date]) {
            filledEntries[date] = {
              employee_id: row.employee.id,
              date,
              regular_hours: 8,
              overtime_hours: 0,
              night_differential_hours: 0,
              paid_leave_type: '',
            };
          }
        });
        return { ...row, entries: filledEntries };
      })
    );
  };

  const filteredRows = rows.filter(row => {
    const fullName = `${row.employee.first_name} ${row.employee.last_name}`.toLowerCase();
    return fullName.includes(searchQuery.toLowerCase()) || row.employee.job_title.toLowerCase().includes(searchQuery.toLowerCase());
  });

  if (!activeClient) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-slate-100 shadow-sm text-center">
        <Calendar className="w-10 h-10 text-slate-400 mb-3" />
        <h3 className="font-display font-semibold text-slate-800">No Active Client Scope</h3>
        <p className="text-slate-500 text-xs mt-1">Configure clients to manage timesheets.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Title block */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600" />
            <h1 className="font-display text-xl font-bold text-slate-900">
              Interactive Timesheet spreadsheet &bull; <span className="text-indigo-600">{activeClient.name}</span>
            </h1>
          </div>
          <p className="text-slate-500 text-xs mt-1">Manage personnel attendance, select cells to update regular/OT/differential hours or assign leaves.</p>
        </div>

        {/* Date parameters controllers */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
            <span className="text-slate-500 text-[10px] font-semibold uppercase mr-1">Period</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent border-none text-slate-900 focus:outline-none focus:ring-0 font-mono text-xs cursor-pointer"
            />
            <span className="text-slate-400 mx-1">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent border-none text-slate-900 focus:outline-none focus:ring-0 font-mono text-xs cursor-pointer"
            />
          </div>

          <button
            onClick={autoFillStandardSchedules}
            disabled={rows.length === 0}
            className="border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-slate-700 font-semibold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5"
            title="Auto-fills empty cells"
          >
            <Clock className="w-3.5 h-3.5 text-slate-400" /> Auto-Fill Standard
          </button>

          <button
            onClick={saveTimesheetGrid}
            disabled={saving || rows.length === 0}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold text-xs px-4 py-2 rounded-xl transition shadow flex items-center gap-1.5"
          >
            {saving ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            Committed Saves
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-100 text-rose-800 text-sm px-4 py-3 rounded-xl flex items-start gap-2.5">
          <ShieldAlert className="w-5 h-5 text-rose-500 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{message}</span>
        </div>
      )}

      {/* Pop up Cell modification manager sheet */}
      {editingCell && (
        <div className="bg-slate-50 border border-indigo-200 rounded-2xl p-5 shadow-inner">
          <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-indigo-100/50">
            <div>
              <h4 className="text-xs font-bold text-slate-900">
                Updating Hours &bull; <span className="text-indigo-600">{editingCell.employeeName}</span>
              </h4>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">Allocating parameters for calendar date: <span className="font-semibold">{editingCell.date}</span></p>
            </div>
            <button
              onClick={() => setEditingCell(null)}
              className="text-xs text-slate-400 hover:text-slate-700 font-medium px-2 py-1 rounded"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Regular Hours</label>
              <input
                type="number"
                min="0"
                max="24"
                value={editRegular}
                disabled={editLeaveType !== ''}
                onChange={(e) => setEditRegular(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-lg px-2.5 py-1.5 focus:outline-none text-xs disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Overtime Hours</label>
              <input
                type="number"
                min="0"
                max="24"
                value={editOvertime}
                disabled={editLeaveType !== ''}
                onChange={(e) => setEditOvertime(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-lg px-2.5 py-1.5 focus:outline-none text-xs disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Night Differential</label>
              <input
                type="number"
                min="0"
                max="24"
                value={editNightDiff}
                disabled={editLeaveType !== ''}
                onChange={(e) => setEditNightDiff(e.target.value)}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-lg px-2.5 py-1.5 focus:outline-none text-xs disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
            <div className="space-y-1 col-span-2 sm:col-span-1">
              <label className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Paid Leave</label>
              <select
                value={editLeaveType}
                onChange={(e) => {
                  const val = e.target.value as any;
                  setEditLeaveType(val);
                  if (val !== '') {
                    setEditRegular('0');
                    setEditOvertime('0');
                    setEditNightDiff('0');
                  } else {
                    setEditRegular('8');
                  }
                }}
                className="w-full bg-white border border-slate-200 focus:border-indigo-500 text-slate-900 rounded-lg px-2 py-1.5 focus:outline-none text-xs h-[34px]"
              >
                <option value="">None / Working Duty</option>
                <option value="VL">VL (Vacation Leave)</option>
                <option value="SL">SL (Sick Leave)</option>
                <option value="Holiday">Holiday</option>
                <option value="Special Leave">Special Leave</option>
              </select>
            </div>
            <div className="col-span-2 sm:col-span-1 flex items-end">
              <button
                type="button"
                onClick={applyCellChanges}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2 rounded-lg transition"
              >
                Apply Buffer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main spreadsheets matrix container */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        
        {/* Search header info */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="relative w-full sm:max-w-xs shrink-0">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Filter manpower sheet roster..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 bg-white border border-slate-200 focus:border-indigo-500 text-slate-950 rounded-xl text-xs focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 text-slate-400 text-xs font-mono">
            <Info className="w-4 h-4 text-indigo-500" />
            <span>Click any calendar date cell to assign hours. Press <b className="text-slate-800">Committed Saves</b> above when done.</span>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-600" />
            <p className="text-sm">Synthesizing attendance matrices...</p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-20 text-center text-slate-400 text-xs">
            {rows.length === 0 ? (
              <>
                <p className="text-sm font-semibold">No Deployees Linked to {activeClient.name}</p>
                <p className="mt-1">Deploy workers in Employee Management first to track their hours.</p>
              </>
            ) : (
              <p className="text-sm">No employees match your search filter.</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse table-fixed min-w-[1200px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/45 text-slate-600 text-[10px] uppercase font-bold tracking-wider">
                  <th className="px-4 py-3.5 w-[200px] sticky left-0 z-10 bg-slate-50 border-r border-slate-100">Personnel</th>
                  {datesList.map(date => {
                    const d = new Date(date);
                    const formattedDay = d.getDate();
                    const formattedMonth = d.toLocaleDateString('en-US', { month: 'short' });
                    return (
                      <th key={date} className="px-2 py-3 text-center text-[10px] border-r border-slate-100 font-mono">
                        <div>{formattedMonth}</div>
                        <div className="text-sm text-slate-950 font-bold">{formattedDay}</div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px] text-slate-800">
                {filteredRows.map(row => (
                  <tr key={row.employee.id} className="hover:bg-slate-50/50 transition">
                    <td className="px-4 py-3 sticky left-0 z-10 bg-white font-semibold text-slate-900 border-r border-slate-100 flex flex-col justify-center h-[56px]">
                      <span className="truncate max-w-[180px]">{row.employee.first_name} {row.employee.last_name}</span>
                      <span className="text-[9px] text-slate-400 font-mono font-medium truncate max-w-[180px] mt-0.5">{row.employee.job_title}</span>
                    </td>
                    {datesList.map(date => {
                      const entry = row.entries[date];
                      const isLeave = entry && entry.paid_leave_type !== '';
                      
                      let cellText = '—';
                      let cellStyle = 'bg-slate-50/40 text-slate-400 hover:bg-slate-100';

                      if (isLeave) {
                        cellText = entry.paid_leave_type;
                        cellStyle = 'bg-amber-50 text-amber-800 font-bold border border-amber-100 hover:bg-amber-100';
                      } else if (entry) {
                        const total = entry.regular_hours + entry.overtime_hours + entry.night_differential_hours;
                        if (total > 0) {
                          cellText = `${entry.regular_hours}/${entry.overtime_hours}/${entry.night_differential_hours}`;
                          cellStyle = 'bg-indigo-50 border border-indigo-100 text-indigo-950 hover:bg-indigo-100 font-mono';
                        }
                      }

                      return (
                        <td
                          key={date}
                          onClick={() => selectCell(row.employee.id, date, `${row.employee.first_name} ${row.employee.last_name}`, entry)}
                          className={`px-1 text-center cursor-pointer border-r border-slate-100 transition-colors ${cellStyle} h-[56px] select-none`}
                        >
                          <div className="font-semibold text-[10px] leading-tight">{cellText}</div>
                          {entry && !isLeave && (entry.overtime_hours > 0 || entry.night_differential_hours > 0) && (
                            <div className="text-[8px] text-indigo-500 font-normal font-mono leading-none mt-0.5">
                              OT: {entry.overtime_hours}h
                            </div>
                          )}
                        </td>
                      );
                    })}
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
