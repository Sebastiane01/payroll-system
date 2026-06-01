import express from 'express';
import path from 'path';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { initDatabase, executeQuery, isLocalStorageFallback } from './server/db.js';

dotenv.config();

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secure-jwt-secret-key-12345';

app.use(express.json());

// Auth token validator
function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Authorization token required' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Access restricted to system administrators' });
    }
    next();
  });
}

// ----------------------------------------------------
// Auth Endpoints
// ----------------------------------------------------
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const users = await executeQuery('SELECT * FROM users WHERE username = ?', [username]);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const user = users[0];
    const passwordMatch = bcrypt.compareSync(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    // Sign digital token
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
      },
      fallback_db: isLocalStorageFallback,
    });
  } catch (error) {
    res.status(500).json({ error: 'Authentication internal server error' });
  }
});

// Endpoint to check environment/DB status
app.get('/api/db-status', (req, res) => {
  res.json({
    fallback_db: isLocalStorageFallback,
    mysql_host: process.env.DB_HOST || 'localhost',
    database_name: process.env.DB_NAME || 'manpower_payroll',
  });
});

// ----------------------------------------------------
// Clients Endpoints
// ----------------------------------------------------
app.get('/api/clients', authenticateToken, async (req, res) => {
  try {
    const clients = await executeQuery('SELECT * FROM clients ORDER BY id DESC');
    res.json(clients);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve clients' });
  }
});

app.post('/api/clients', authenticateToken, async (req, res) => {
  const { name, industry, billing_cycle } = req.body;
  if (!name || !industry) {
    return res.status(400).json({ error: 'Client name and industry are required' });
  }

  try {
    const result = await executeQuery(
      'INSERT INTO clients (name, industry, billing_cycle) VALUES (?, ?, ?)',
      [name, industry, billing_cycle || 'Semi-monthly']
    );
    res.status(201).json({ id: result.insertId, name, industry, billing_cycle });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create client' });
  }
});

app.put('/api/clients/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { name, industry, billing_cycle } = req.body;

  try {
    await executeQuery(
      'UPDATE clients SET name = ?, industry = ?, billing_cycle = ? WHERE id = ?',
      [name, industry, billing_cycle, Number(id)]
    );
    res.json({ id: Number(id), name, industry, billing_cycle });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update client' });
  }
});

app.delete('/api/clients/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    await executeQuery('DELETE FROM clients WHERE id = ?', [Number(id)]);
    res.json({ success: true, message: 'Client deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete client' });
  }
});

// ----------------------------------------------------
// Employees Endpoints
// ----------------------------------------------------
app.get('/api/employees', authenticateToken, async (req, res) => {
  const { client_id } = req.query;
  try {
    let queryStr = 'SELECT * FROM employees';
    const params: any[] = [];

    if (client_id) {
      queryStr += ' WHERE client_id = ?';
      params.push(Number(client_id));
    }
    queryStr += ' ORDER BY first_name ASC';

    const employees = await executeQuery(queryStr, params);
    res.json(employees);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve employees' });
  }
});

app.post('/api/employees', authenticateToken, async (req, res) => {
  const { client_id, first_name, last_name, job_title, hourly_rate, status } = req.body;
  if (!client_id || !first_name || !last_name || !job_title || !hourly_rate) {
    return res.status(400).json({ error: 'Missing required employee fields' });
  }

  try {
    const result = await executeQuery(
      'INSERT INTO employees (client_id, first_name, last_name, job_title, hourly_rate, status) VALUES (?, ?, ?, ?, ?, ?)',
      [Number(client_id), first_name, last_name, job_title, Number(hourly_rate), status || 'Active']
    );
    res.status(201).json({
      id: result.insertId,
      client_id: Number(client_id),
      first_name,
      last_name,
      job_title,
      hourly_rate: Number(hourly_rate),
      status: status || 'Active',
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create employee' });
  }
});

app.put('/api/employees/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { first_name, last_name, job_title, hourly_rate, status } = req.body;

  try {
    await executeQuery(
      'UPDATE employees SET first_name = ?, last_name = ?, job_title = ?, hourly_rate = ?, status = ? WHERE id = ?',
      [first_name, last_name, job_title, Number(hourly_rate), status, Number(id)]
    );
    res.json({
      id: Number(id),
      first_name,
      last_name,
      job_title,
      hourly_rate: Number(hourly_rate),
      status,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update employee' });
  }
});

app.delete('/api/employees/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    await executeQuery('DELETE FROM employees WHERE id = ?', [Number(id)]);
    res.json({ success: true, message: 'Employee removed successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove employee' });
  }
});

// ----------------------------------------------------
// Timesheets Endpoints
// ----------------------------------------------------
app.get('/api/timesheet', authenticateToken, async (req, res) => {
  const { client_id, start_date, end_date } = req.query;
  if (!client_id || !start_date || !end_date) {
    return res.status(400).json({ error: 'client_id, start_date, and end_date are required' });
  }

  try {
    // 1. Fetch client's active employees
    const employees = await executeQuery('SELECT * FROM employees WHERE client_id = ? ORDER BY first_name ASC', [Number(client_id)]);
    
    if (employees.length === 0) {
      return res.json([]);
    }

    const employeeIds = employees.map((emp: any) => emp.id);

    // 2. Fetch timesheet records
    const placeHolders = employeeIds.map(() => '?').join(',');
    const timesheets = await executeQuery(
      `SELECT * FROM timesheets WHERE employee_id IN (${placeHolders}) AND date BETWEEN ? AND ?`,
      [...employeeIds, start_date, end_date]
    );

    // 3. Format into Employee Grid Row elements
    const structuredRows = employees.map((emp: any) => {
      const empEntries = timesheets.filter((t: any) => t.employee_id === emp.id);
      const entriesMap: { [key: string]: any } = {};
      empEntries.forEach((entry: any) => {
        // Handle JS Date or SQL Date representation convert
        const dStr = typeof entry.date === 'string' 
          ? entry.date.split('T')[0] 
          : new Date(entry.date).toISOString().split('T')[0];
        
        entriesMap[dStr] = {
          id: entry.id,
          employee_id: entry.employee_id,
          date: dStr,
          regular_hours: Number(entry.regular_hours),
          overtime_hours: Number(entry.overtime_hours),
          night_differential_hours: Number(entry.night_differential_hours),
          paid_leave_type: entry.paid_leave_type || '',
        };
      });

      return {
        employee: emp,
        entries: entriesMap,
      };
    });

    res.json(structuredRows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch timesheet records' });
  }
});

app.post('/api/timesheet', authenticateToken, async (req, res) => {
  const { entries } = req.body;
  if (!entries || !Array.isArray(entries)) {
    return res.status(400).json({ error: 'Invalid database payload: "entries" array is required' });
  }

  try {
    for (const entry of entries) {
      const { employee_id, date, regular_hours, overtime_hours, night_differential_hours, paid_leave_type } = entry;
      
      await executeQuery(
        `INSERT INTO timesheets (employee_id, date, regular_hours, overtime_hours, night_differential_hours, paid_leave_type)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           regular_hours = VALUES(regular_hours),
           overtime_hours = VALUES(overtime_hours),
           night_differential_hours = VALUES(night_differential_hours),
           paid_leave_type = VALUES(paid_leave_type);`,
        [
          Number(employee_id),
          date,
          Number(regular_hours),
          Number(overtime_hours),
          Number(night_differential_hours),
          paid_leave_type || '',
        ]
      );
    }
    res.json({ success: true, message: 'Timesheet records saved successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save timesheet details' });
  }
});

// ----------------------------------------------------
// Deductions Configuration Endpoints
// ----------------------------------------------------
app.get('/api/deductions', authenticateToken, async (req, res) => {
  try {
    const deductions = await executeQuery('SELECT * FROM deductions ORDER BY id LIMIT 1');
    res.json(deductions[0] || { id: 1, sss_rate: 0.045, philhealth_rate: 0.025, pagibig_rate: 0.02, tax_rate: 0.1 });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch statutory rates' });
  }
});

app.post('/api/deductions', authenticateToken, async (req, res) => {
  const { id, sss_rate, philhealth_rate, pagibig_rate, tax_rate } = req.body;
  try {
    await executeQuery(
      'UPDATE deductions SET sss_rate = ?, philhealth_rate = ?, pagibig_rate = ?, tax_rate = ? WHERE id = ?',
      [Number(sss_rate), Number(philhealth_rate), Number(pagibig_rate), Number(tax_rate), id || 1]
    );
    res.json({ success: true, message: 'Deductions rate configurations modified' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update configurations' });
  }
});

// ----------------------------------------------------
// Payroll Computation Engine Endpoints
// ----------------------------------------------------
app.get('/api/payroll/calculate', authenticateToken, async (req, res) => {
  const { client_id, start_date, end_date } = req.query;
  if (!client_id || !start_date || !end_date) {
    return res.status(400).json({ error: 'client_id, start_date, and end_date are required' });
  }

  try {
    // 1. Get employees
    const employees = await executeQuery('SELECT * FROM employees WHERE client_id = ? ORDER BY first_name ASC', [Number(client_id)]);
    if (employees.length === 0) {
      return res.json([]);
    }

    const employeeIds = employees.map((emp: any) => emp.id);

    // 2. Clear out timesheet lookup
    const placeHolders = employeeIds.map(() => '?').join(',');
    const timesheets = await executeQuery(
      `SELECT * FROM timesheets WHERE employee_id IN (${placeHolders}) AND date BETWEEN ? AND ?`,
      [...employeeIds, start_date, end_date]
    );

    // 3. Fetch current statutory rate settings
    const deductionRatesRows = await executeQuery('SELECT * FROM deductions LIMIT 1');
    const dRates = deductionRatesRows[0] || { sss_rate: 0.045, philhealth_rate: 0.025, pagibig_rate: 0.02, tax_rate: 0.1 };

    // 4. Calculate for each employee
    const calculations = employees.map((emp: any) => {
      const empTimesheets = timesheets.filter((t: any) => t.employee_id === emp.id);
      
      let regularHours = 0;
      let overtimeHours = 0;
      let nightDiffHours = 0;
      let leaveHours = 0;

      empTimesheets.forEach((t: any) => {
        // VL/SL count as paid leave
        if (t.paid_leave_type && t.paid_leave_type !== '') {
          leaveHours += 8;
        } else {
          regularHours += Number(t.regular_hours || 0);
          overtimeHours += Number(t.overtime_hours || 0);
          nightDiffHours += Number(t.night_differential_hours || 0);
        }
      });

      // Philippine standards metrics:
      const regularPay = regularHours * emp.hourly_rate;
      const overtimePay = overtimeHours * (emp.hourly_rate * 1.25);
      const nightDiffPay = nightDiffHours * (emp.hourly_rate * 0.15); // Night shift diff is typically 15%
      const leavePay = leaveHours * emp.hourly_rate;

      const grossPay = regularPay + overtimePay + nightDiffPay + leavePay;

      // Deductions formulas
      const sss = Number((grossPay * dRates.sss_rate).toFixed(2));
      const philhealth = Number((grossPay * dRates.philhealth_rate).toFixed(2));
      const pagibig = Number((grossPay * dRates.pagibig_rate).toFixed(2));
      
      // Withholding Tax: typically calculated of gross after statutory deductions
      const taxableIncome = Math.max(0, grossPay - (sss + philhealth + pagibig));
      const withholding_tax = Number((taxableIncome * dRates.tax_rate).toFixed(2));

      const total_deductions = Number((sss + philhealth + pagibig + withholding_tax).toFixed(2));
      const net_pay = Number((grossPay - total_deductions).toFixed(2));

      return {
        employee_id: emp.id,
        employee_name: `${emp.first_name} ${emp.last_name}`,
        job_title: emp.job_title,
        hourly_rate: emp.hourly_rate,
        regular_hours: regularHours,
        overtime_hours: overtimeHours,
        night_diff_hours: nightDiffHours,
        leave_hours: leaveHours,
        regular_pay: Number(regularPay.toFixed(2)),
        overtime_pay: Number(overtimePay.toFixed(2)),
        night_diff_pay: Number(nightDiffPay.toFixed(2)),
        leave_pay: Number(leavePay.toFixed(2)),
        gross_pay: Number(grossPay.toFixed(2)),
        sss,
        philhealth,
        pagibig,
        withholding_tax,
        total_deductions,
        net_pay,
      };
    });

    res.json(calculations);
  } catch (error) {
    res.status(500).json({ error: 'Failed to calculate payroll preview' });
  }
});

// Helper calculation used when inserting details in DB
app.post('/api/payroll/generate', authenticateToken, async (req, res) => {
  const { client_id, start_date, end_date, records } = req.body;
  if (!client_id || !start_date || !end_date || !records || !Array.isArray(records)) {
    return res.status(400).json({ error: 'Missing required generate variables' });
  }

  try {
    let totalAgencyManpowerCost = 0;
    const clientBreakdownDetails: any[] = [];

    for (const record of records) {
      await executeQuery(
        `INSERT INTO payroll (
          employee_id, period_start, period_end, regular_hours, overtime_hours, night_diff_hours, leave_hours,
          regular_pay, overtime_pay, night_diff_pay, leave_pay, gross_pay, sss, philhealth, pagibig,
          withholding_tax, total_deductions, net_pay
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.employee_id,
          start_date,
          end_date,
          record.regular_hours,
          record.overtime_hours,
          record.night_diff_hours,
          record.leave_hours,
          record.regular_pay,
          record.overtime_pay,
          record.night_diff_pay,
          record.leave_pay,
          record.gross_pay,
          record.sss,
          record.philhealth,
          record.pagibig,
          record.withholding_tax,
          record.total_deductions,
          record.net_pay,
        ]
      );

      totalAgencyManpowerCost += Number(record.gross_pay);
      clientBreakdownDetails.push({
        employee_id: record.employee_id,
        name: record.employee_name,
        regular_hours: record.regular_hours,
        overtime_hours: record.overtime_hours,
        night_diff_hours: record.night_diff_hours,
        leave_hours: record.leave_hours,
        regular_pay: record.regular_pay,
        overtime_pay: record.overtime_pay,
        night_diff_pay: record.night_diff_pay,
        leave_pay: record.leave_pay,
        gross_pay: record.gross_pay,
      });
    }

    // Generate Client Billing
    // Compute administrator service fee of e.g. 10% on top of employee cost
    const serviceChargeRate = 0.10;
    const serviceFee = Number((totalAgencyManpowerCost * serviceChargeRate).toFixed(2));
    const finalInvoiceAmount = totalAgencyManpowerCost + serviceFee;

    const breakdownObject = {
      manpower_cost: totalAgencyManpowerCost,
      service_fee_rate: serviceChargeRate,
      service_fee: serviceFee,
      deployed_employees_count: records.length,
      employees: clientBreakdownDetails,
    };

    await executeQuery(
      `INSERT INTO client_billing (client_id, period_start, period_end, total_amount, breakdown_json)
       VALUES (?, ?, ?, ?, ?)`,
      [
        Number(client_id),
        start_date,
        end_date,
        finalInvoiceAmount,
        JSON.stringify(breakdownObject),
      ]
    );

    res.json({ success: true, message: 'Payroll files and client invoicing calculated and generated successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate payroll database entries' });
  }
});

// ----------------------------------------------------
// Payslip Retrieve Endpoints
// ----------------------------------------------------
app.get('/api/payslip/employee/:id', authenticateToken, async (req, res) => {
  const { id } = req.params; // Employee ID
  
  try {
    // Get newest generated payroll calculation records for this employee
    const records = await executeQuery(
      `SELECT p.*, e.first_name, e.last_name, e.job_title, e.hourly_rate 
       FROM payroll p
       JOIN employees e ON p.employee_id = e.id
       WHERE e.id = ?
       ORDER BY p.id DESC`,
      [Number(id)]
    );

    if (records.length === 0) {
      return res.status(404).json({ error: 'No payroll records compiled for this employee. Generate payroll first.' });
    }

    res.json(records); // Return arrays of past and present calculations
  } catch (error) {
    res.status(500).json({ error: 'Failed to load employee payslips' });
  }
});

app.get('/api/payslip/client/:client_id', authenticateToken, async (req, res) => {
  const { client_id } = req.params;
  
  try {
    const records = await executeQuery(
      `SELECT b.*, c.name as client_name, c.industry
       FROM client_billing b
       JOIN clients c ON b.client_id = c.id
       WHERE b.client_id = ?
       ORDER BY b.id DESC`,
      [Number(client_id)]
    );

    res.json(records);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve client billing statements' });
  }
});

// ----------------------------------------------------
// Main Client Serving Routing
// ----------------------------------------------------
async function startServer() {
  // Initialize Database on startup (Real MySQL OR In-Memory Emulator fallback)
  await initDatabase();

  // Vite Integration for UI Dev vs Production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Manpower Payroll API server running at http://localhost:${PORT}`);
  });
}

startServer();
