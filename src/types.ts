/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: number;
  username: string;
  role: 'admin';
  created_at: string;
}

export interface Client {
  id: number;
  name: string;
  industry: string;
  billing_cycle: string; // 'Weekly' | 'Semi-Monthly' | 'Monthly'
}

export interface Employee {
  id: number;
  client_id: number;
  first_name: string;
  last_name: string;
  job_title: string;
  hourly_rate: number;
  status: 'Active' | 'Inactive';
}

export interface TimesheetEntry {
  id?: number;
  employee_id: number;
  date: string; // 'YYYY-MM-DD'
  regular_hours: number;
  overtime_hours: number;
  night_differential_hours: number;
  paid_leave_type: '' | 'VL' | 'SL' | 'Holiday' | 'Special Leave';
}

export interface Payroll {
  id: number;
  employee_id: number;
  period_start: string;
  period_end: string;
  regular_hours: number;
  overtime_hours: number;
  night_diff_hours: number;
  leave_hours: number;
  regular_pay: number;
  overtime_pay: number;
  night_diff_pay: number;
  leave_pay: number;
  gross_pay: number;
  sss: number;
  philhealth: number;
  pagibig: number;
  withholding_tax: number;
  total_deductions: number;
  net_pay: number;
  calculated_at: string;
}

export interface DeductionRates {
  id: number;
  sss_rate: number;          // Default e.g. 0.045 (4.5%)
  philhealth_rate: number;   // Default e.g. 0.025 (2.5%)
  pagibig_rate: number;      // Default e.g. 0.02 (2.0%)
  tax_rate: number;          // Default e.g. 0.10 (10.0%)
}

export interface ClientBilling {
  id: number;
  client_id: number;
  period_start: string;
  period_end: string;
  total_amount: number;
  breakdown_json: string; // JSON with breakdown metrics
}

// Combined employee timesheet row for grid UI
export interface EmployeeTimesheetRow {
  employee: Employee;
  entries: { [date: string]: TimesheetEntry };
}
