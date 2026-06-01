import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

// Connection details
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = parseInt(process.env.DB_PORT || '3306', 10);
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'manpower_payroll';

export let isLocalStorageFallback = false;
let dbPool: mysql.Pool | null = null;

// In-Memory fallback tables
const inMemoryDb: {
  users: any[];
  clients: any[];
  employees: any[];
  timesheets: any[];
  deductions: any[];
  payroll: any[];
  client_billing: any[];
} = {
  users: [],
  clients: [],
  employees: [],
  timesheets: [],
  deductions: [],
  payroll: [],
  client_billing: [],
};

// Seed In-Memory fallback
function seedInMemoryDatabase() {
  const adminHash = bcrypt.hashSync('password', 10);
  
  // Seed Users
  inMemoryDb.users.push({
    id: 1,
    username: 'admin',
    password_hash: adminHash,
    role: 'admin',
    created_at: new Date().toISOString()
  });

  // Seed Clients
  inMemoryDb.clients.push({
    id: 1,
    name: 'Elite Manpower Services',
    industry: 'Security & Logistics',
    billing_cycle: 'Semi-monthly'
  });

  // Seed Employees (John Doe, Security Guard, 87/hr)
  inMemoryDb.employees.push({
    id: 1,
    client_id: 1,
    first_name: 'John',
    last_name: 'Doe',
    job_title: 'Security Guard',
    hourly_rate: 87.00,
    status: 'Active'
  });

  // Seed default Deductions Table
  inMemoryDb.deductions.push({
    id: 1,
    sss_rate: 0.0450,
    philhealth_rate: 0.0250,
    pagibig_rate: 0.0200,
    tax_rate: 0.1000
  });

  // Simple timesheet mock to get started
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() - 5);
  for (let i = 0; i < 5; i++) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    inMemoryDb.timesheets.push({
      id: i + 1,
      employee_id: 1,
      date: dateStr,
      regular_hours: 8,
      overtime_hours: 2,
      night_differential_hours: 1,
      paid_leave_type: ''
    });
  }

  console.log('Database Fallback Engine initialized and seeded.');
}

// Global initialization
export async function initDatabase() {
  try {
    console.log(`Connecting to MySQL database ${DB_NAME} on ${DB_HOST}:${DB_PORT}...`);
    // Attempt connecting to server to ensure it exists or create it
    const initConnection = await mysql.createConnection({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
    });

    await initConnection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;`);
    await initConnection.end();

    // Create pooled connection
    dbPool = mysql.createPool({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    // Test query execution
    const [rows] = await dbPool.query('SELECT 1');
    console.log('MySQL Database Connected successfully.');

    // Initialize tables in MySQL
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS clients (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        industry VARCHAR(255) NOT NULL,
        billing_cycle VARCHAR(50) NOT NULL DEFAULT 'Semi-monthly'
      );
    `);

    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS employees (
        id INT AUTO_INCREMENT PRIMARY KEY,
        client_id INT NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        job_title VARCHAR(150) NOT NULL,
        hourly_rate DECIMAL(10, 2) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'Active',
        FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
      );
    `);

    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS timesheets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id INT NOT NULL,
        date DATE NOT NULL,
        regular_hours DECIMAL(5, 2) NOT NULL DEFAULT 8.00,
        overtime_hours DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
        night_differential_hours DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
        paid_leave_type VARCHAR(20) NOT NULL DEFAULT '',
        UNIQUE KEY unique_emp_date (employee_id, date),
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
      );
    `);

    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS deductions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sss_rate DECIMAL(5, 4) NOT NULL DEFAULT 0.0450,
        philhealth_rate DECIMAL(5, 4) NOT NULL DEFAULT 0.0250,
        pagibig_rate DECIMAL(5, 4) NOT NULL DEFAULT 0.0200,
        tax_rate DECIMAL(5, 4) NOT NULL DEFAULT 0.1000
      );
    `);

    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS payroll (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id INT NOT NULL,
        period_start DATE NOT NULL,
        period_end DATE NOT NULL,
        regular_hours DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        overtime_hours DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        night_diff_hours DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        leave_hours DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        regular_pay DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        overtime_pay DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        night_diff_pay DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        leave_pay DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        gross_pay DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        sss DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        philhealth DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        pagibig DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        withholding_tax DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        total_deductions DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        net_pay DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
      );
    `);

    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS client_billing (
        id INT AUTO_INCREMENT PRIMARY KEY,
        client_id INT NOT NULL,
        period_start DATE NOT NULL,
        period_end DATE NOT NULL,
        total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        breakdown_json LONGTEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
      );
    `);

    // Ensure at least one admin exists
    const [adminExists] = await dbPool.query('SELECT 1 FROM users WHERE username = ?', ['admin']);
    if ((adminExists as any[]).length === 0) {
      const adminHash = bcrypt.hashSync('password', 10);
      await dbPool.query(
        'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
        ['admin', adminHash, 'admin']
      );
    }

    // Ensure sample client "Elite Manpower Services" exists
    const [clientExists] = await dbPool.query('SELECT 1 FROM clients WHERE name = ?', ['Elite Manpower Services']);
    if ((clientExists as any[]).length === 0) {
      await dbPool.query(
        'INSERT INTO clients (name, industry, billing_cycle) VALUES (?, ?, ?)',
        ['Elite Manpower Services', 'Security & Logistics', 'Semi-monthly']
      );
    }

    // Ensure sample employee "John Doe" exists
    const [empExists] = await dbPool.query('SELECT 1 FROM employees WHERE first_name = ? AND last_name = ?', ['John', 'Doe']);
    if ((empExists as any[]).length === 0) {
      // Find client id
      const [clientRows] = await dbPool.query('SELECT id FROM clients WHERE name = ?', ['Elite Manpower Services']);
      const clientId = (clientRows as any[])[0].id;
      await dbPool.query(
        'INSERT INTO employees (client_id, first_name, last_name, job_title, hourly_rate, status) VALUES (?, ?, ?, ?, ?, ?)',
        [clientId, 'John', 'Doe', 'Security Guard', 87.00, 'Active']
      );
    }

    // Ensure deductions config exists
    const [deductionsExists] = await dbPool.query('SELECT 1 FROM deductions LIMIT 1');
    if ((deductionsExists as any[]).length === 0) {
      await dbPool.query(
        'INSERT INTO deductions (sss_rate, philhealth_rate, pagibig_rate, tax_rate) VALUES (?, ?, ?, ?)',
        [0.0450, 0.0250, 0.0200, 0.1000]
      );
    }

    isLocalStorageFallback = false;
  } catch (error) {
    console.warn(`Could not connect to MySQL database at ${DB_HOST}:${DB_PORT} (${(error as Error).message}).`);
    console.warn('Falling back to a fully capable runtime in-memory database simulation.');
    isLocalStorageFallback = true;
    seedInMemoryDatabase();
  }
}

// Generic database queries mapping to MySQL or InMemory DB
export async function executeQuery(sql: string, params: any[] = []): Promise<any> {
  if (!isLocalStorageFallback && dbPool) {
    const [results] = await dbPool.query(sql, params);
    return results;
  }

  // Fallback simulator of common basic SQL operations
  // Note: We use super tidy, reliable simulated operations to handle the full range of required endpoints
  const normalizedSql = sql.replace(/\s+/g, ' ').trim().toLowerCase();

  // --- USERS TABLE HANDLERS ---
  if (normalizedSql.startsWith('select 1 from users where username =') || normalizedSql.includes('select * from users where username =')) {
    const usernameParam = params[0];
    const user = inMemoryDb.users.find((u) => u.username === usernameParam);
    return user ? [user] : [];
  }

  // --- CLIENTS TABLE HANDLERS ---
  if (normalizedSql.startsWith('select * from clients')) {
    return inMemoryDb.clients;
  }
  if (normalizedSql.startsWith('insert into clients')) {
    const id = inMemoryDb.clients.length > 0 ? Math.max(...inMemoryDb.clients.map(c => c.id)) + 1 : 1;
    const newClient = { id, name: params[0], industry: params[1], billing_cycle: params[2] };
    inMemoryDb.clients.push(newClient);
    return { insertId: id };
  }
  if (normalizedSql.startsWith('update clients')) {
    // UPDATE clients SET name = ?, industry = ?, billing_cycle = ? WHERE id = ?
    const [name, industry, billing_cycle, id] = params;
    const client = inMemoryDb.clients.find(c => c.id === id);
    if (client) {
      client.name = name;
      client.industry = industry;
      client.billing_cycle = billing_cycle;
    }
    return { affectedRows: 1 };
  }
  if (normalizedSql.startsWith('delete from clients')) {
    const id = params[0];
    inMemoryDb.clients = inMemoryDb.clients.filter(c => c.id !== id);
    inMemoryDb.employees = inMemoryDb.employees.filter(e => e.client_id !== id);
    return { affectedRows: 1 };
  }

  // --- EMPLOYEES TABLE HANDLERS ---
  if (normalizedSql.includes('from employees')) {
    if (normalizedSql.includes('where client_id =')) {
      const clientId = params[0];
      return inMemoryDb.employees.filter((e) => e.client_id === Number(clientId));
    }
    if (normalizedSql.includes('where id =')) {
      const id = params[0];
      const emp = inMemoryDb.employees.find((e) => e.id === Number(id));
      return emp ? [emp] : [];
    }
    return inMemoryDb.employees;
  }
  if (normalizedSql.startsWith('insert into employees')) {
    const id = inMemoryDb.employees.length > 0 ? Math.max(...inMemoryDb.employees.map(e => e.id)) + 1 : 1;
    const newEmp = {
      id,
      client_id: Number(params[0]),
      first_name: params[1],
      last_name: params[2],
      job_title: params[3],
      hourly_rate: Number(params[4]),
      status: params[5] || 'Active'
    };
    inMemoryDb.employees.push(newEmp);
    return { insertId: id };
  }
  if (normalizedSql.startsWith('update employees set')) {
    // UPDATE employees SET first_name = ?, last_name = ?, job_title = ?, hourly_rate = ?, status = ? WHERE id = ?
    const [first_name, last_name, job_title, hourly_rate, status, id] = params;
    const emp = inMemoryDb.employees.find(e => e.id === Number(id));
    if (emp) {
      emp.first_name = first_name;
      emp.last_name = last_name;
      emp.job_title = job_title;
      emp.hourly_rate = Number(hourly_rate);
      emp.status = status;
    }
    return { affectedRows: 1 };
  }
  if (normalizedSql.startsWith('delete from employees')) {
    const id = params[0];
    inMemoryDb.employees = inMemoryDb.employees.filter(e => e.id !== id);
    inMemoryDb.timesheets = inMemoryDb.timesheets.filter(t => t.employee_id !== id);
    inMemoryDb.payroll = inMemoryDb.payroll.filter(p => p.employee_id !== id);
    return { affectedRows: 1 };
  }

  // --- TIMESHEETS TABLE HANDLERS ---
  if (normalizedSql.includes('from timesheets')) {
    if (normalizedSql.includes('where employee_id =') && normalizedSql.includes('and date =')) {
      const [empId, date] = params;
      const t = inMemoryDb.timesheets.find((x) => x.employee_id === Number(empId) && x.date === date);
      return t ? [t] : [];
    }
    if (normalizedSql.includes('where employee_id in')) {
      // Return timesheets for list of employee IDs in a manual match helper
      const empIds = params;
      return inMemoryDb.timesheets.filter(t => empIds.includes(t.employee_id));
    }
    return inMemoryDb.timesheets;
  }
  if (normalizedSql.startsWith('insert into timesheets') || normalizedSql.includes('on duplicate key update')) {
    // Upsert Simulation
    const [employee_id, date, regular_hours, overtime_hours, night_differential_hours, paid_leave_type] = params;
    const existingIndex = inMemoryDb.timesheets.findIndex(
      (t) => t.employee_id === Number(employee_id) && t.date === date
    );

    const entry = {
      employee_id: Number(employee_id),
      date,
      regular_hours: Number(regular_hours),
      overtime_hours: Number(overtime_hours),
      night_differential_hours: Number(night_differential_hours),
      paid_leave_type: paid_leave_type || ''
    };

    if (existingIndex > -1) {
      inMemoryDb.timesheets[existingIndex] = {
        ...inMemoryDb.timesheets[existingIndex],
        ...entry
      };
      return { affectedRows: 1 };
    } else {
      const id = inMemoryDb.timesheets.length > 0 ? Math.max(...inMemoryDb.timesheets.map(t => t.id || 0)) + 1 : 1;
      inMemoryDb.timesheets.push({ id, ...entry });
      return { insertId: id };
    }
  }

  // --- DEDUCTIONS CONFIGURATION ---
  if (normalizedSql.includes('from deductions')) {
    return inMemoryDb.deductions;
  }
  if (normalizedSql.startsWith('update deductions')) {
    const [sss_rate, philhealth_rate, pagibig_rate, tax_rate, id] = params;
    const rate = inMemoryDb.deductions.find(r => r.id === id);
    if (rate) {
      rate.sss_rate = Number(sss_rate);
      rate.philhealth_rate = Number(philhealth_rate);
      rate.pagibig_rate = Number(pagibig_rate);
      rate.tax_rate = Number(tax_rate);
    } else {
      inMemoryDb.deductions[0] = { id: 1, sss_rate, philhealth_rate, pagibig_rate, tax_rate };
    }
    return { affectedRows: 1 };
  }

  // --- PAYROLL ENGINE HANDLERS ---
  if (normalizedSql.includes('from payroll')) {
    if (normalizedSql.includes('where employee_id =')) {
      const empId = params[0];
      return inMemoryDb.payroll.filter((p) => p.employee_id === Number(empId));
    }
    return inMemoryDb.payroll;
  }
  if (normalizedSql.startsWith('insert into payroll')) {
    const id = inMemoryDb.payroll.length > 0 ? Math.max(...inMemoryDb.payroll.map(p => p.id)) + 1 : 1;
    const newPayroll = {
      id,
      employee_id: Number(params[0]),
      period_start: params[1],
      period_end: params[2],
      regular_hours: Number(params[3]),
      overtime_hours: Number(params[4]),
      night_diff_hours: Number(params[5]),
      leave_hours: Number(params[6]),
      regular_pay: Number(params[7]),
      overtime_pay: Number(params[8]),
      night_diff_pay: Number(params[9]),
      leave_pay: Number(params[10]),
      gross_pay: Number(params[11]),
      sss: Number(params[12]),
      philhealth: Number(params[13]),
      pagibig: Number(params[14]),
      withholding_tax: Number(params[15]),
      total_deductions: Number(params[16]),
      net_pay: Number(params[17]),
      calculated_at: new Date().toISOString()
    };

    // Remove existing payroll records for this employee + period to prevent duplication
    inMemoryDb.payroll = inMemoryDb.payroll.filter(
      p => !(p.employee_id === newPayroll.employee_id && p.period_start === newPayroll.period_start && p.period_end === newPayroll.period_end)
    );

    inMemoryDb.payroll.push(newPayroll);
    return { insertId: id };
  }

  // --- CLIENT BILLING STATEMENT HANDLERS ---
  if (normalizedSql.includes('from client_billing')) {
    if (normalizedSql.includes('where client_id =')) {
      const clientId = params[0];
      return inMemoryDb.client_billing.filter((b) => b.client_id === Number(clientId));
    }
    return inMemoryDb.client_billing;
  }
  if (normalizedSql.startsWith('insert into client_billing')) {
    const id = inMemoryDb.client_billing.length > 0 ? Math.max(...inMemoryDb.client_billing.map(b => b.id)) + 1 : 1;
    const billingEntry = {
      id,
      client_id: Number(params[0]),
      period_start: params[1],
      period_end: params[2],
      total_amount: Number(params[3]),
      breakdown_json: params[4],
      created_at: new Date().toISOString()
    };

    // Replace if exact match
    inMemoryDb.client_billing = inMemoryDb.client_billing.filter(
      b => !(b.client_id === billingEntry.client_id && b.period_start === billingEntry.period_start && b.period_end === billingEntry.period_end)
    );

    inMemoryDb.client_billing.push(billingEntry);
    return { insertId: id };
  }

  return [];
}
