// Is this a school student address (01-auth.md → POST /api/auth/google), and does it show the student ID?
//   parseSchoolEmail('24127000@student.hcmus.edu.vn') → { studentId: '24127000' }
//   parseSchoolEmail('nvan24@clc.fitus.edu.vn')       → { studentId: null }  (the student types it)
//   any other address                                 → null
// Until the check is written every address is refused.
export function parseSchoolEmail(_email) {
  return null;
}
