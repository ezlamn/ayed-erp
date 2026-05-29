/* global process */
import bcrypt from 'bcryptjs';
import { getDb, persist, resetDb, initSchema } from './store.js';
import { RAW_ITAM_DATA } from './data/itam.js';

const DEFAULT_PASSWORD = 'Ayed123!';
const SUPERADMIN_EMAIL    = 'superadmin@ayed.academy';
const SUPERADMIN_PASSWORD = 'AyedSuperAdmin2026!';

// ── Role assignment rules ──────────────────────────────────────────────────────
// superadmin: reserved for the superadmin account created below
// admin:      ceo01, ceo02, ceo03, ceo04, it
// dept_head:  first employee of each department (acc01, anl01, des01, hr01, ...)
// employee:   everyone else

const ADMIN_USERNAMES = new Set(['ceo01', 'ceo02', 'ceo03', 'ceo04', 'it']);

const REAL_TASKS_POOL = [
  'محاضرة English Instructor', 'مدرس مساعد لدكتور عايد', 'تعديل وتحديث الملفات',
  'تصحيح واجبات الايلتس', 'قروب التليجرام كويزات', 'الرد علي اسئلة الطلبة privately',
  'سماع محاضرات الدكتور', 'متابعة طلاب الباقة البرايفت', 'عمل التقرير الاسبوعي',
  'مساهمة في ملفات اون تراك', 'تحضير منهج 3 ابتدائي',
];

const SPACES = ['دورة الآيلتس', 'الكورسات البرايفت', 'التليجرام والردود', 'تحديث المناهج'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const COLUMNS = ['todo', 'inwork', 'done'];

export function seedDatabase({ force = false } = {}) {
  initSchema();
  const db = getDb();

  if (db.employees.length > 0 && !force) {
    console.log('Database already seeded, skipping.');
    // Still migrate existing users to add system_role if missing
    migrateExistingUsers(db);
    return;
  }

  if (force) resetDb();

  const fresh = getDb();
  const passwordHash       = bcrypt.hashSync(DEFAULT_PASSWORD, 10);
  const superadminHash     = bcrypt.hashSync(SUPERADMIN_PASSWORD, 10);
  const deptsSet           = new Set();
  const deptFirstEmployee  = {};   // dept name → first employee username (for dept_head)
  const employees          = [];

  // ── Parse ITAM data ─────────────────────────────────────────────────────────
  const lines = RAW_ITAM_DATA.split('\n');
  lines.slice(1).forEach((line, idx) => {
    if (!line.trim()) return;
    const cols = line.split('\t');
    const [username, fullName, dept, compName, macEth, macWifi, devModel, proc, ram, serial, loc] = cols;
    deptsSet.add(dept);
    const deptId = `dept_${dept.replace(/\s+/g, '').toLowerCase()}`;
    const empId  = `e${idx + 1}`;

    // Track first employee per department (becomes dept_head)
    if (!deptFirstEmployee[dept]) deptFirstEmployee[dept] = username;

    employees.push({ id: empId, username, name: fullName || username, deptId, dept, loc, idx, compName, macEth, macWifi, devModel, proc, ram, serial });
  });

  // ── Departments ─────────────────────────────────────────────────────────────
  Array.from(deptsSet).forEach((d) => {
    fresh.departments.push({ id: `dept_${d.replace(/\s+/g, '').toLowerCase()}`, name: d });
  });

  // ── Super Admin employee record ─────────────────────────────────────────────
  const superAdminEmpId = 'e_superadmin';
  fresh.employees.push({
    id: superAdminEmpId,
    username: 'superadmin',
    name: 'Super Administrator',
    avatar: '',
    status: 'online',
    department_id: null,
    role: 'Super Admin',
    location: 'System',
    attendance: 'مسجل حضور',
    shift: '00:00 - 23:59',
    job_description: 'Full system administration and user management.',
    socials: '{}',
  });
  fresh.users.push({
    id: 'u_superadmin',
    employee_id: superAdminEmpId,
    email: SUPERADMIN_EMAIL,
    password_hash: superadminHash,
    system_role: 'superadmin',
    department_id: null,
    is_active: 1,
  });

  // ── Regular employees & users ────────────────────────────────────────────────
  employees.forEach((e) => {
    // Assign system role
    let systemRole = 'employee';
    if (ADMIN_USERNAMES.has(e.username)) {
      systemRole = 'admin';
    } else if (deptFirstEmployee[e.dept] === e.username) {
      systemRole = 'dept_head';
    }

    fresh.employees.push({
      id: e.id, username: e.username, name: e.name,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(e.name)}&background=random&color=fff&size=150`,
      status: e.id === 'e3' ? 'online' : (e.id === 'e5' ? 'busy' : 'offline'),
      department_id: e.deptId, role: e.dept, location: e.loc || 'Office',
      attendance: 'مسجل حضور (09:00 AM)', shift: '09:00 AM - 05:00 PM',
      job_description: `Responsible for tasks related to ${e.dept} department.`,
      socials: '{}',
    });
    fresh.users.push({
      id: `u_${e.id}`,
      employee_id: e.id,
      email: `${e.username}@ayed.academy`,
      password_hash: passwordHash,
      system_role: systemRole,
      department_id: e.deptId,
      is_active: 1,
    });
    fresh.assets.push({
      id: `a${e.idx + 1}`, type: 'Laptop',
      name: e.devModel || (e.dept === 'Design' ? 'MacBook Pro 16"' : 'Dell Vostro 3500'),
      computer_name: e.compName || `${e.username}-PC`,
      processor: e.proc || 'Intel Core i5 / M1',
      ram: e.ram || '16GB',
      mac_eth: e.macEth || `00:1A:2B:3C:4D:${String(e.idx).padStart(2, '0')}`,
      mac_wifi: e.macWifi || `00:1A:2B:3C:4E:${String(e.idx).padStart(2, '0')}`,
      serial_num: e.serial || `SN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      specs: `${e.ram || '16GB'} RAM, ${e.proc || 'i5'}`,
      accessories: JSON.stringify(['Mouse', 'Bag']),
      assignee_id: e.id, maintenance: 0, scrapped: 0, expired: 0,
    });
  });

  // ── Tasks ────────────────────────────────────────────────────────────────────
  for (let i = 1; i <= 50; i++) {
    const isDone = Math.random() > 0.6;
    const col    = isDone ? 'done' : COLUMNS[Math.floor(Math.random() * 2)];
    const m      = MONTHS[Math.floor(Math.random() * 12)];
    const assignees = [`e${Math.floor(Math.random() * Math.min(6, employees.length)) + 1}`];
    const title  = REAL_TASKS_POOL[Math.floor(Math.random() * REAL_TASKS_POOL.length)];

    fresh.tasks.push({
      id: `t${i}`, title, space: SPACES[Math.floor(Math.random() * SPACES.length)], column_id: col,
      assignees: JSON.stringify(assignees), priority: Math.random() > 0.8 ? 1 : 0,
      start_date: new Date(2026, 4, Math.floor(Math.random() * 28) + 1).toISOString(),
      due_date:   new Date(2026, 5, Math.floor(Math.random() * 28) + 1).toISOString(),
      time_label: `24 ${m}, 2026`, time_color: col === 'done' ? 'var(--success)' : 'var(--text-3)',
      month: m, year: '2026', value: Math.floor(Math.random() * 20) + 5,
      subtasks: JSON.stringify([
        { id: `st1_${i}`, text: 'التجهيز المبدئي', isDone: isDone || Math.random() > 0.5 },
        { id: `st2_${i}`, text: 'المراجعة النهائية', isDone: isDone },
      ]),
      attachments: Math.random() > 0.7 ? JSON.stringify([{ id: 'f1', name: 'file.pdf', type: 'pdf' }]) : '[]',
      comments: '[]',
    });
  }

  // ── Chats ────────────────────────────────────────────────────────────────────
  const nowTime = new Date().getTime();
  for (let i = 1; i < Math.min(8, employees.length); i++) {
    const chatId = `c${i}`;
    fresh.chats.push({
      id: chatId,
      type: 'direct',
      participants: JSON.stringify([employees[0].id, employees[i].id]),
      created_at: new Date(nowTime - 86400000).toISOString(),
      updated_at: new Date(nowTime - 10000).toISOString(),
      last_message: 'نعم، تم الإنهاء بالكامل.',
    });
    fresh.messages.push(
      { id: `m${i}_1`, chat_id: chatId, sender_id: employees[i].id, text: 'مرحبا، كيف حالك؟', created_at: new Date(nowTime - 86400000).toISOString(), is_read: 1 },
      { id: `m${i}_2`, chat_id: chatId, sender_id: employees[0].id, text: 'بخير شكرًا، هل أنهيت المهمة؟', created_at: new Date(nowTime - 86000000).toISOString(), is_read: 1 },
      { id: `m${i}_3`, chat_id: chatId, sender_id: employees[i].id, text: 'نعم، تم الإنهاء بالكامل.', created_at: new Date(nowTime - 10000).toISOString(), is_read: 0 },
    );
  }

  // ── Files ────────────────────────────────────────────────────────────────────
  const files = [
    ['f1', 'IELTS_Course_Plan_2026.pdf', 'pdf', '2.4 MB', 'May 20, 2026'],
    ['f2', 'Lesson_Recording_Week3.mp4', 'video', '84 MB', 'May 18, 2026'],
    ['f3', 'Student_Progress_Report.docx', 'doc', '1.1 MB', 'May 15, 2026'],
    ['f4', 'Curriculum_Design_v3.figma', 'figma', '5.8 MB', 'May 14, 2026'],
  ];
  files.forEach(([id, name, type, size, date], i) => {
    fresh.files.push({ id, name, type, size, date_label: date, uploader_id: employees[i]?.id || employees[0].id });
  });

  // ── Notifications ─────────────────────────────────────────────────────────────
  fresh.notifications.push(
    { id: 'n1', user_id: employees[0].id, title: 'New Task Assigned', message: 'You have been assigned to "تصحيح واجبات الايلتس"', time_label: '10 mins ago', read: 0 },
    { id: 'n2', user_id: employees[0].id, title: 'Mention', message: 'Eslam mentioned you in "تحديث المناهج"', time_label: '1 hour ago', read: 0 },
  );

  // ── Tickets ────────────────────────────────────────────────────────────────────
  const now     = new Date();
  const daysAgo = (n) => new Date(now - n * 86400000).toISOString();

  const SEED_TICKETS = [
    { id: 'tk1', asset_id: 'a1', assignee_id: employees[1]?.id || null, title: 'Screen flickering on Dell laptop', description: 'The screen blinks randomly when running high-resolution apps or connected to external monitor. Happens every 10-15 minutes.', category: 'Hardware', status: 'Open', priority: 'High', date_created: daysAgo(1), resolved_at: null, comments: JSON.stringify([{ id: 'c1', authorId: employees[0].id, text: 'Checked the display cable — seems loose. Will replace.', createdAt: daysAgo(0.5) }]) },
    { id: 'tk2', asset_id: 'a2', assignee_id: employees[2]?.id || null, title: 'Keyboard right-side keys not working', description: 'Enter, backspace, and numpad keys are stuck or unresponsive. Started after a coffee spill.', category: 'Hardware', status: 'Closed', priority: 'Medium', date_created: daysAgo(7), resolved_at: daysAgo(5), comments: JSON.stringify([{ id: 'c2', authorId: employees[1].id, text: 'Keyboard replaced. Issue resolved.', createdAt: daysAgo(5) }]) },
    { id: 'tk3', asset_id: null, assignee_id: employees[0]?.id || null, title: 'VPN disconnects every 30 minutes', description: 'Remote workers are reporting that the VPN client drops connection frequently. This is blocking access to internal tools.', category: 'Network', status: 'In Progress', priority: 'Critical', date_created: daysAgo(2), resolved_at: null, comments: JSON.stringify([{ id: 'c3', authorId: employees[0].id, text: 'Investigating server-side timeout settings.', createdAt: daysAgo(1) }]) },
    { id: 'tk4', asset_id: 'a4', assignee_id: employees[1]?.id || null, title: 'Laptop overheating during Zoom calls', description: 'CPU temperature reaches 95°C during video calls. Fan is running at max speed constantly.', category: 'Hardware', status: 'Open', priority: 'High', date_created: daysAgo(3), resolved_at: null, comments: JSON.stringify([]) },
    { id: 'tk5', asset_id: null, assignee_id: null, title: 'Unable to access Google Workspace', description: 'User cannot log in to Gmail or Google Drive since password reset. Error: "Account not found".', category: 'Access', status: 'Open', priority: 'High', date_created: daysAgo(0.5), resolved_at: null, comments: JSON.stringify([]) },
    { id: 'tk6', asset_id: 'a6', assignee_id: employees[2]?.id || null, title: 'MS Office activation expired', description: 'Word and Excel showing "unlicensed product" warning. Cannot save or print documents.', category: 'Software', status: 'Closed', priority: 'Medium', date_created: daysAgo(10), resolved_at: daysAgo(9), comments: JSON.stringify([{ id: 'c5', authorId: employees[0].id, text: 'License renewed via admin portal.', createdAt: daysAgo(9) }]) },
    { id: 'tk7', asset_id: null, assignee_id: employees[0]?.id || null, title: 'Printer offline — IT Lab', description: 'HP LaserJet Pro in IT lab not showing on network. Other printers work fine.', category: 'Network', status: 'In Progress', priority: 'Low', date_created: daysAgo(4), resolved_at: null, comments: JSON.stringify([]) },
    { id: 'tk8', asset_id: 'a8', assignee_id: null, title: 'SSD making clicking noise', description: 'The hard drive makes a clicking noise on startup. Data may be at risk.', category: 'Hardware', status: 'Open', priority: 'Critical', date_created: daysAgo(0.2), resolved_at: null, comments: JSON.stringify([]) },
    { id: 'tk9', asset_id: null, assignee_id: employees[1]?.id || null, title: 'Slow internet in Design room', description: 'Design team reporting download speeds under 2 Mbps since Monday. Other floors are normal.', category: 'Network', status: 'In Progress', priority: 'High', date_created: daysAgo(5), resolved_at: null, comments: JSON.stringify([]) },
    { id: 'tk10', asset_id: 'a10', assignee_id: null, title: 'Camera not detected in Zoom', description: 'Internal webcam not appearing in Zoom or Teams. Works fine in Camera app.', category: 'Software', status: 'Open', priority: 'Medium', date_created: daysAgo(1.5), resolved_at: null, comments: JSON.stringify([]) },
    { id: 'tk11', asset_id: null, assignee_id: employees[2]?.id || null, title: 'New employee laptop setup', description: 'Setup required for new hire joining Monday. Needs: Windows 11, Office 365, VPN, and domain join.', category: 'Technical', status: 'In Progress', priority: 'High', date_created: daysAgo(3), resolved_at: null, comments: JSON.stringify([]) },
    { id: 'tk12', asset_id: 'a12', assignee_id: employees[0]?.id || null, title: 'BitLocker recovery key needed', description: 'User forgot BitLocker PIN after returning from vacation. Cannot boot laptop.', category: 'Access', status: 'Closed', priority: 'High', date_created: daysAgo(14), resolved_at: daysAgo(13), comments: JSON.stringify([]) },
  ];

  const existingIds = new Set(fresh.tickets.map((t) => t.id));
  SEED_TICKETS.forEach((t) => {
    if (!existingIds.has(t.id)) fresh.tickets.push(t);
  });

  persist();
  console.log(`✅ Seeded ${employees.length} employees + 1 superadmin.`);
  console.log(`🔑 SuperAdmin:  ${SUPERADMIN_EMAIL} / ${SUPERADMIN_PASSWORD}`);
  console.log(`👥 All others:  {username}@ayed.academy / ${DEFAULT_PASSWORD}`);
  console.log('');
  console.log('Roles assigned:');
  console.log('  superadmin → superadmin@ayed.academy');
  console.log(`  admin      → ${[...ADMIN_USERNAMES].map(u => u + '@ayed.academy').join(', ')}`);
  console.log('  dept_head  → first employee of each department');
  console.log('  employee   → everyone else');
}

// ── Migrate existing DB: add system_role / is_active to existing users ────────
function migrateExistingUsers(db) {
  const lines = RAW_ITAM_DATA.split('\n');
  const deptFirstEmployee = {};
  lines.slice(1).forEach((line) => {
    if (!line.trim()) return;
    const [username, , dept] = line.split('\t');
    if (username && dept && !deptFirstEmployee[dept]) deptFirstEmployee[dept] = username;
  });

  let migrated = 0;
  db.users.forEach((u) => {
    if (u.system_role) return; // already has role

    const username = u.email?.split('@')[0] || '';
    let role = 'employee';
    if (username === 'superadmin') role = 'superadmin';
    else if (ADMIN_USERNAMES.has(username)) role = 'admin';
    else {
      // find the employee and check if they are dept_head
      const emp = db.employees.find((e) => e.id === u.employee_id);
      if (emp) {
        const dept = db.departments.find((d) => d.id === emp.department_id);
        if (dept && deptFirstEmployee[dept.name] === username) role = 'dept_head';
      }
    }
    u.system_role = role;
    if (u.is_active === undefined) u.is_active = 1;
    migrated++;
  });

  // Ensure superadmin user exists
  if (!db.users.find((u) => u.system_role === 'superadmin')) {
    const superadminHash = bcrypt.hashSync(SUPERADMIN_PASSWORD, 10);
    const empId = 'e_superadmin';
    if (!db.employees.find((e) => e.id === empId)) {
      db.employees.push({
        id: empId, username: 'superadmin', name: 'Super Administrator', avatar: '',
        status: 'online', department_id: null, role: 'Super Admin', location: 'System',
        attendance: 'مسجل حضور', shift: '00:00 - 23:59', job_description: 'Full system administration.', socials: '{}',
      });
    }
    db.users.push({
      id: 'u_superadmin', employee_id: empId, email: SUPERADMIN_EMAIL,
      password_hash: superadminHash, system_role: 'superadmin', department_id: null, is_active: 1,
    });
    migrated++;
    console.log(`✅ Created superadmin user: ${SUPERADMIN_EMAIL}`);
  }

  if (migrated > 0) {
    persist();
    console.log(`✅ Migrated ${migrated} users: added system_role and is_active.`);
  }
}

if (process.argv[1]?.includes('seed.js')) {
  seedDatabase({ force: process.argv.includes('--force') });
}
