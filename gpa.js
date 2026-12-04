import { GRADE_SCALE, CLASSIFICATION, PASS_POINT } from '../config';

export const gradeFromScore = (score) => {
  const s = Math.round(Number(score) || 0);
  return GRADE_SCALE.find((g) => s >= g.min) || GRADE_SCALE[GRADE_SCALE.length - 1];
};

// rows: [{credits, grade_point}]
export const calcGPA = (rows) => {
  const credits = rows.reduce((a, r) => a + Number(r.credits), 0);
  if (!credits) return 0;
  const pts = rows.reduce((a, r) => a + Number(r.credits) * Number(r.grade_point), 0);
  return Math.round((pts / credits) * 100) / 100;
};

export const classify = (cgpa) => (CLASSIFICATION.find((c) => cgpa >= c.min) || CLASSIFICATION[CLASSIFICATION.length - 1]).label;

export const isFail = (r) => Number(r.grade_point) < PASS_POINT;

// Group result rows by term and compute semester + cumulative GPA.
export const summarise = (results) => {
  const terms = [...new Set(results.map((r) => r.term))].sort();
  const out = [];
  let acc = [];
  terms.forEach((t) => {
    const rows = results.filter((r) => r.term === t);
    acc = acc.concat(rows);
    out.push({
      term: t,
      rows,
      credits: rows.reduce((a, r) => a + r.credits, 0),
      gpa: calcGPA(rows),
      cgpa: calcGPA(acc),
    });
  });
  return { terms: out, cgpa: calcGPA(results), credits: results.reduce((a, r) => a + r.credits, 0) };
};
