import { APP } from '../config';
import { money, fmtDate } from './format';
import { classify } from './gpa';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const shell = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
 body{font-family:Helvetica,Arial,sans-serif;color:#1F2328;padding:28px;font-size:12px}
 .head{border-bottom:4px solid #8B0D3A;padding-bottom:10px;margin-bottom:16px}
 .head h1{margin:0;color:#8B0D3A;font-size:18px} .head p{margin:2px 0;color:#555}
 h2{font-size:14px;margin:18px 0 6px} table{width:100%;border-collapse:collapse;margin-top:6px}
 th{background:#8B0D3A;color:#fff;text-align:left;padding:6px;font-size:11px} td{padding:6px;border-bottom:1px solid #ddd}
 .kv td{border:none;padding:3px 0} .kv td:first-child{color:#666;width:34%}
 .tot{font-weight:bold;background:#f4f4f4}.foot{margin-top:28px;color:#777;font-size:10px;border-top:1px solid #ddd;padding-top:8px}
</style></head><body>
<div class="head"><h1>${esc(APP.fullName)}</h1><p>${esc(APP.campus)} · ${esc(APP.motto)}</p><p><b>${esc(title)}</b></p></div>
${body}
<div class="foot">Generated ${esc(new Date().toLocaleString('en-GB'))} from the ${esc(APP.shortName)} Student Portal. This printout is not valid without the registry stamp.</div>
</body></html>`;

const studentBlock = (s) => `<table class="kv">
<tr><td>Name</td><td><b>${esc(s.last_name)} ${esc(s.middle_name)} ${esc(s.first_name)}</b></td></tr>
<tr><td>Index Number</td><td>${esc(s.index_number)}</td></tr>
<tr><td>Programme</td><td>${esc(s.programme)}</td></tr>
<tr><td>Level</td><td>${esc(s.level)}</td></tr></table>`;

export const transcriptHTML = (student, summary) => {
  const sections = summary.terms.map((t) => `<h2>${esc(t.term)} — GPA ${t.gpa.toFixed(2)} · CGPA ${t.cgpa.toFixed(2)}</h2>
  <table><tr><th>Code</th><th>Course</th><th>Credits</th><th>Score</th><th>Grade</th><th>GP</th></tr>
  ${t.rows.map((r) => `<tr><td>${esc(r.course_code)}</td><td>${esc(r.course_title)}</td><td>${r.credits}</td><td>${r.total}</td><td>${esc(r.grade)}</td><td>${Number(r.grade_point).toFixed(2)}</td></tr>`).join('')}</table>`).join('');
  return shell('Academic Transcript', `${studentBlock(student)}${sections}
  <h2>Summary</h2><table class="kv"><tr><td>Credits earned</td><td>${summary.credits}</td></tr>
  <tr><td>Cumulative GPA</td><td><b>${summary.cgpa.toFixed(2)}</b></td></tr><tr><td>Classification</td><td>${esc(classify(summary.cgpa))}</td></tr></table>`);
};

export const receiptHTML = (student, pay, invoice) => shell(`Payment Receipt ${pay.receipt_number}`, `${studentBlock(student)}
<h2>Payment details</h2><table class="kv">
<tr><td>Receipt No.</td><td>${esc(pay.receipt_number)}</td></tr><tr><td>Invoice</td><td>${esc(pay.invoice_number)} (${esc(invoice?.term || '')})</td></tr>
<tr><td>Amount paid</td><td><b>${money(pay.amount)}</b></td></tr><tr><td>Method</td><td>${esc(pay.method)}</td></tr>
<tr><td>Reference</td><td>${esc(pay.reference)}</td></tr><tr><td>Date</td><td>${esc(fmtDate(pay.paid_at))}</td></tr></table>`);

export const registrationSlipHTML = (student, term, courses) => {
  const credits = courses.reduce((a, c) => a + c.credits, 0);
  return shell(`Course Registration Slip — ${term}`, `${studentBlock(student)}
  <table><tr><th>Code</th><th>Course</th><th>Type</th><th>Credits</th><th>Lecturer</th></tr>
  ${courses.map((c) => `<tr><td>${esc(c.code)}</td><td>${esc(c.title)}</td><td>${esc(c.type)}</td><td>${c.credits}</td><td>${esc(c.lecturer)}</td></tr>`).join('')}
  <tr class="tot"><td colspan="3">Total credits</td><td colspan="2">${credits}</td></tr></table>`);
};
