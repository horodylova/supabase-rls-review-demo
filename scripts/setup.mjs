import { loadEnv, PASSWORD, USERS } from './env.mjs';

const { url, serviceKey } = loadEnv();

const headers = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  'Content-Type': 'application/json',
};

async function call(method, path, body, extra = {}) {
  const res = await fetch(`${url}${path}`, {
    method,
    headers: { ...headers, ...extra },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

const rest = (table, rows) => call('POST', `/rest/v1/${table}`, rows, { Prefer: 'return=representation' });

const ids = {};
for (const [key, user] of Object.entries(USERS)) {
  const created = await call('POST', '/auth/v1/admin/users', {
    email: user.email,
    password: PASSWORD,
    email_confirm: true,
    app_metadata: user.app_metadata,
  });
  ids[key] = created.id;
}

const [rivera, okafor] = await rest('families', [{ name: 'Rivera' }, { name: 'Okafor' }]);

await rest('guardians', [
  { user_id: ids.rivera, family_id: rivera.id },
  { user_id: ids.okafor, family_id: okafor.id },
]);

const students = await rest('students', [
  { family_id: rivera.id, first_name: 'Mia', last_name: 'Rivera', grade: 3, staff_notes: null },
  { family_id: rivera.id, first_name: 'Leo', last_name: 'Rivera', grade: 6, staff_notes: null },
  { family_id: okafor.id, first_name: 'Ada', last_name: 'Okafor', grade: 4, staff_notes: 'Invented note: allergy plan on file' },
]);

for (const s of students) {
  const path = `${s.family_id}/${s.id}/immunisation-record.txt`;
  const res = await fetch(`${url}/storage/v1/object/health-docs/${path}`, {
    method: 'POST',
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'text/plain' },
    body: `Invented test document. Immunisation record for ${s.first_name} ${s.last_name}.`,
  });
  if (!res.ok) throw new Error(`upload ${path} ${res.status} ${await res.text()}`);
}

console.log('Users:');
for (const [key, user] of Object.entries(USERS)) console.log(`  ${key.padEnd(7)} ${user.email}  role=${user.app_metadata.role ?? 'parent'}`);
console.log(`Password for all: ${PASSWORD}`);
console.log(`Families: Rivera ${rivera.id}, Okafor ${okafor.id}`);
console.log(`Students: ${students.length}, health documents: ${students.length}`);
