// Maakt de toegangsregels voor de eigen database van deze site.
// node make-rules.mjs <groepscode> <uitvoerbestand buiten deze repo>
// De groepscode hoort NIET in deze openbare repo: wie hem heeft, ziet de locaties en lijsten.
import fs from 'node:fs';
const num = (a, b) => ({ '.validate': `newData.isNumber() && newData.val() >= ${a} && newData.val() <= ${b}` });
const str = (a, b) => ({ '.validate': `newData.isString() && newData.val().length >= ${a} && newData.val().length <= ${b}` });
const bool = { '.validate': 'newData.isBoolean()' }, time = { '.validate': 'newData.isNumber() && newData.val() > 0 && newData.val() <= now + 300000' };
export function groupRules(code) {
  if (!/^[A-Za-z0-9]{16,32}$/.test(code)) throw new Error('Groepscode: 16 tot 32 letters en cijfers');
  const In = `$code === '${code}'`;
  return { '.read': false, '.write': false, $code: {
    '.read': In,
    depart: { '.write': In, '.validate': 'newData.isString() && newData.val().matches(/^[0-9][0-9]:[0-9][0-9]$/)' },
    items: { $id: { '.write': In, '.validate': "$id.matches(/^[-A-Za-z0-9]{1,40}$/) && newData.hasChildren(['list', 'text', 'order'])",
      list: { '.validate': 'newData.isString() && newData.val().matches(/^(shop|pack|todo)$/)' }, text: str(1, 120), note: str(0, 200), order: num(0, 1e14), done: bool, gone: bool, $other: { '.validate': false } } },
    cars: { $uid: {
      '.write': In, '.validate': "$uid.matches(/^[-A-Za-z0-9]{1,40}$/) && newData.hasChildren(['name', 'joinedAt'])",
      name: str(1, 24), joinedAt: time, at: time, routedAt: time, lat: num(-90, 90), lng: num(-180, 180), left: num(0, 200000), meters: num(0, 5000000), guess: bool, $other: { '.validate': false } } },
    $other: { '.validate': false } } };
}
const [, me, code, out] = process.argv;
if (out && me.endsWith('make-rules.mjs')) fs.writeFileSync(out, JSON.stringify({ rules: { '.read': false, '.write': false, groups: groupRules(code) } }, null, 2) + '\n');
