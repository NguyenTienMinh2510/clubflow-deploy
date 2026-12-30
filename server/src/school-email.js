// Is this a school student address (01-auth.md → POST /api/auth/google), and does it show the student ID?
//   parseSchoolEmail('24127000@student.hcmus.edu.vn') → { studentId: '24127000' }
//   parseSchoolEmail('nvan2410@clc.fitus.edu.vn')     → { studentId: null }  (the student types it)
//   any other address                                 → null
// ^ and $ matter: without them '…@student.hcmus.edu.vn.evil.com' would pass.
const STUDENT = /^(\d{8})@student\.hcmus\.edu\.vn$/i;
const CLC = /^[a-z]+\d{4}@clc\.fitus\.edu\.vn$/i;

export function parseSchoolEmail(email) {
  const student = STUDENT.exec(email);
  if (student) return { studentId: student[1] };
  return CLC.test(email) ? { studentId: null } : null;
}
