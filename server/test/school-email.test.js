import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSchoolEmail } from '../src/school-email.js';

for (const [email, studentId] of [
  ['24127000@student.hcmus.edu.vn', '24127000'],
  ['24127000@Student.HCMUS.edu.vn', '24127000'],
  ['nvan2410@clc.fitus.edu.vn', null],
  ['NVAn2410@CLC.fitus.edu.vn', null],
]) {
  test(`${email} is a school address with student ID ${studentId}`, () => {
    assert.deepEqual(parseSchoolEmail(email), { studentId });
  });
}

for (const email of [
  '24127000@student.hcmus.edu.vn.evil.com', // the real domain is evil.com
  'nvan2410@clc.fitus.edu.vn.evil.com',
  'nvan2410@evil.com@clc.fitus.edu.vn',
  'x24127000@student.hcmus.edu.vn',
  '2412700@student.hcmus.edu.vn', // 7 digits
  '241270001@student.hcmus.edu.vn', // 9 digits
  '24127000@studentxhcmus.edu.vn', // an unescaped "." would accept this
  'nvan2410@clcxfitus.edu.vn',
  'nvan@clc.fitus.edu.vn', // no number
  'nvan241@clc.fitus.edu.vn', // 3 digits
  'nvan24101@clc.fitus.edu.vn', // 5 digits
  'nvan2410@student.hcmus.edu.vn', // each form belongs to its own domain
  '24127000@clc.fitus.edu.vn',
  '24127000@student.hcmus.edu.vn\n',
  '24127000@gmail.com',
  '',
  undefined,
]) {
  test(`${JSON.stringify(email)} is refused`, () => {
    assert.equal(parseSchoolEmail(email), null);
  });
}
