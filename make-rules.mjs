// Voegt de regels voor deze site toe aan de regels van De Michel (zelfde Firebase-project).
// node make-rules.mjs <database.rules.json van michel> <groepscode> <uitvoerbestand buiten deze repo>
// De groepscode hoort NIET in deze openbare repo: wie hem heeft, ziet de locaties en lijsten.
import fs from 'node:fs';
const num = (a, b) => ({ '.validate': `newData.isNumber() && newData.val() >= ${a} && newData.val() <= ${b}` });
const str = (a, b) => ({ '.validate': `newData.isString() && newData.val().length >= ${a} && newData.val().length <= ${b}` });
const bool = { '.validate': 'newData.isBoolean()' }, time = { '.validate': 'newData.isNumber() && newData.val() > 0 && newData.val() <= now + 300000' };
export function groupRules(code) {
  if (!/^[A-Za-z0-9]{16,32}$/.test(code)) throw new Error('Groepscode: 16 tot 32 letters en cijfers');
  const In = `auth != null && $code === '${code}'`;
  return { '.read': false, '.write': false, $code: {
    '.read': In,
    depart: { '.write': In, '.validate': 'newData.isString() && newData.val().matches(/^[0-9][0-9]:[0-9][0-9]$/)' },
    items: { $id: { '.write': In, '.validate': "$id.matches(/^[-A-Za-z0-9]{1,40}$/) && newData.hasChildren(['list', 'text', 'order'])",
      list: { '.validate': 'newData.isString() && newData.val().matches(/^(shop|pack|todo)$/)' }, text: str(1, 120), note: str(0, 200), order: num(0, 1e14), done: bool, gone: bool, $other: { '.validate': false } } },
    cars: { $uid: {
      // je eigen auto; en iedereen in de groep mag een locatie van meer dan 24 uur oud opruimen
      '.write': `${In} && (auth.uid === $uid || (!newData.exists() && data.child('at').val() < now - 86400000 && data.child('at').isNumber()))`,
      '.validate': "newData.hasChildren(['name', 'joinedAt'])",
      name: str(1, 24), joinedAt: time, at: time, routedAt: time, lat: num(-90, 90), lng: num(-180, 180), left: num(0, 200000), meters: num(0, 5000000), guess: bool, $other: { '.validate': false } } },
    $other: { '.validate': false } } };
}
const [, me, src, code, out] = process.argv;
if (src && out && me.endsWith('make-rules.mjs')) {
  const all = JSON.parse(fs.readFileSync(src, 'utf8'));
  all.rules.groups = groupRules(code);
  fs.writeFileSync(out, JSON.stringify(all, null, 2) + '\n');
}
