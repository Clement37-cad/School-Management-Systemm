// Member 3 - registration, results, evaluation, timetable and attendance
import { all, run, transaction, audit, notify } from '../database';
import { RULES, PASS_POINT } from '../../config';
import { nowISO } from '../../utils/format';
import { currentTerm } from './students';
import { getInvoices } from './finance';

export const getResults = (sid) => all('SELECT * FROM results WHERE student_id = ? ORDER BY term, course_code', [sid]);

export async function failedCourses(sid) {
  const rows = await all(
    `SELECT r.* FROM results r WHERE r.student_id = ? AND r.grade_point < ?
       AND NOT EXISTS (SELECT 1 FROM results r2 WHERE r2.student_id = r.student_id AND r2.course_code = r.course_code AND r2.grade_point >= ?)
       AND NOT EXISTS (SELECT 1 FROM requests q WHERE q.student_id = r.student_id AND q.type = 'resit' AND q.extra = r.course_code AND q.status IN ('Pending','In Review','Approved'))`,
    [sid, PASS_POINT, PASS_POINT]
  );
  return rows;
}

export async function registrationEligibility(student) {
  const term = await currentTerm();
  const invoices = await getInvoices(student.student_id);
  const inv = invoices.find((i) => i.term === term.code);
  const pct = inv && inv.total ? Math.round((inv.paid / inv.total) * 100) : 0;
  if (!term.registration_open) return { ok: false, reason: 'Registration is closed for this semester.', pct, term };
  if (student.registration_hold) return { ok: false, reason: 'A registration hold has been placed on your account. Contact the registry.', pct, term };
  if (!inv) return { ok: false, reason: 'No invoice has been generated for this semester.', pct, term };
  if (pct < RULES.minPaymentPercent) return { ok: false, reason: `You must pay at least ${RULES.minPaymentPercent}% of your fees (paid ${pct}%).`, pct, term };
  return { ok: true, pct, term };
}

export async function getOfferedCourses(student, term) {
  const sem = term.code.endsWith('-1') ? 1 : 2;
  return all('SELECT * FROM courses WHERE programme_code = ? AND level = ? AND semester_no = ? ORDER BY code', [student.programme_code, student.level, sem]);
}

export const getRegistered = (sid, term) =>
  all(`SELECT c.*, r.status, r.created_at AS registered_at FROM registrations r JOIN courses c ON c.code = r.course_code
       WHERE r.student_id = ? AND r.term = ? ORDER BY c.code`, [sid, term]);

export async function saveRegistration(student, userId, codes, termCode) {
  const placeholders = codes.map(() => '?').join(',');
  const courses = codes.length ? await all(`SELECT * FROM courses WHERE code IN (${placeholders})`, codes) : [];
  const credits = courses.reduce((a, c) => a + c.credits, 0);
  if (credits < RULES.minCredits) return { ok: false, error: `Minimum credit load is ${RULES.minCredits} (you selected ${credits}).` };
  if (credits > RULES.maxCredits) return { ok: false, error: `Maximum credit load is ${RULES.maxCredits} (you selected ${credits}).` };
  await transaction(async () => {
    await run('DELETE FROM registrations WHERE student_id = ? AND term = ?', [student.student_id, termCode]);
    for (const c of codes) await run('INSERT INTO registrations (student_id,course_code,term,created_at) VALUES (?,?,?,?)', [student.student_id, c, termCode, nowISO()]);
  });
  await notify(userId, 'Registration saved', `${codes.length} courses (${credits} credits) registered for ${termCode}.`);
  await audit(userId, 'REGISTRATION', `${termCode}: ${codes.join(',')}`);
  return { ok: true, credits };
}

export const listEvaluations = (sid, term) => all('SELECT * FROM evaluations WHERE student_id = ? AND term = ?', [sid, term]);

export async function saveEvaluation(sid, userId, courseCode, term, ratings, comment) {
  await run('INSERT INTO evaluations (student_id,course_code,term,ratings,comment,created_at) VALUES (?,?,?,?,?,?)',
    [sid, courseCode, term, JSON.stringify(ratings), comment || '', nowISO()]);
  await audit(userId, 'EVALUATION', courseCode);
}

export async function studentTimetable(student, term) {
  const registered = await getRegistered(student.student_id, term.code);
  const courses = registered.length ? registered : await getOfferedCourses(student, term);
  if (!courses.length) return { rows: [], registered: registered.length > 0 };
  const ph = courses.map(() => '?').join(',');
  const rows = await all(
    `SELECT t.*, c.title, c.lecturer FROM timetable t JOIN courses c ON c.code = t.course_code
     WHERE t.course_code IN (${ph}) ORDER BY t.day, t.start_time`, courses.map((c) => c.code));
  return { rows, registered: registered.length > 0 };
}

export const attendanceSummary = (sid) =>
  all(`SELECT course_code, COUNT(*) AS total, SUM(CASE WHEN status IN ('Present','Late') THEN 1 ELSE 0 END) AS attended
       FROM attendance WHERE student_id = ? GROUP BY course_code`, [sid]);

export const listAllCourses = () => all('SELECT * FROM courses ORDER BY code');

export const courseRoster = (courseCode, term) =>
  all(`SELECT s.student_id, s.index_number, s.first_name, s.last_name FROM registrations r
       JOIN students s ON s.student_id = r.student_id WHERE r.course_code = ? AND r.term = ? ORDER BY s.last_name`, [courseCode, term]);

export const attendanceFor = (courseCode, date) =>
  all('SELECT student_id, status FROM attendance WHERE course_code = ? AND attendance_date = ?', [courseCode, date]);

export async function saveAttendance(courseCode, date, statusMap, markedBy) {
  await transaction(async () => {
    for (const [sid, status] of Object.entries(statusMap)) {
      await run(`INSERT INTO attendance (student_id,course_code,attendance_date,status,marked_by) VALUES (?,?,?,?,?)
                 ON CONFLICT(student_id,course_code,attendance_date) DO UPDATE SET status = excluded.status, marked_by = excluded.marked_by`,
        [sid, courseCode, date, status, markedBy]);
    }
  });
}

export const registeredCourses = (term) =>
  all(`SELECT DISTINCT c.code, c.title FROM registrations r JOIN courses c ON c.code = r.course_code WHERE r.term = ? ORDER BY c.code`, [term]);
