#!/usr/bin/env node
'use strict';
/* ============================================================================
 * prove.js — runs a lane's gate and leaves a trace nobody types.
 *
 * WHY IT EXISTS: `validate` looked at whether the proof was WRITTEN in the receipt,
 * not at whether it had run: a made-up "`npm test` → 42 OK" went through. Here the
 * command is launched by this program, which notes the code it exited with and what
 * the folder contained. `validate --receipt` compares that with what is there when the
 * receipt arrives.
 *
 * USAGE, from the lane's folder and with the code exactly as it is handed over:
 *   node scripts/prove.js --lane T<n> --command "<the gate, as in the console>"
 *
 * It is run by the shell it is launched from (`SHELL`); without one, `cmd` on Windows and `sh` elsewhere.
 * FALSE GREENS it refuses to run: a shell exits with the code of the LAST thing, so a gate with
 * something behind it (`npm test | tail`, `npm test; echo EXIT=$?`, `|| true`, another line) gives 0 with
 * the suite red: commands may only be joined with `&&`, also inside the quotes of a nested shell
 * (`sh -c "npm test; true"`). And `cmd` does not understand single quotes (`node -e 'process.exit(3)'`
 * exits with 0 there). It is there for slips, not for whoever wants to get round it: what a script the gate
 * calls does inside (`npm test`, `bash x.sh`), or another machine (`ssh`), is not looked at. In doubt it does
 * not run it: `x sh -c "a; b"` counts as a nested shell even if `x` only reads that text.
 *
 * IT LEAVES in `<common .git>/orchestrator-proofs/` (nothing in the lane's folder):
 *   T<n>.json                    command, exit code, commit, branch, folder and time
 *   T<n>-<date>.log              the whole output of the command
 *   T<n>-<date>.files.json       the sha of every file AT THE START, committed or not
 * Every run overwrites the `.json` (the last one counts) and keeps the earlier `.log` files.
 *
 * EXIT CODE: the command's. 2 if it could not launch it or note it down.
 *
 * LIMIT: it is not a signature. Whoever wants to forge the trace can; what no longer
 * happens is taking a proof that did not run as run, or changing the code afterwards
 * without it showing.
 * ========================================================================== */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { git, workRoot, proofsFolder, folderContents } = require('./orchestrator-control.js');

/* A NESTED SHELL: what its quotes hold is run, it is not text. One line per family:
 *   sh -c "…" · bash -lc '…' · bash -o pipefail -cx "…" · $SHELL -c "…"
 *   cmd /c "…" · cmd /d/s/c "…" · cmd //c "…" (the way it is written from Git Bash)
 *   powershell "…" · pwsh -NoProfile -Command "…" (with -File it is a script, and what follows are its arguments)
 * What is captured is the rest of ITS command, up to what joins it to the next one: ALL its quotes are opened, because
 * bash -c "cd "$DIR" && npm test; true" is one single text for the shell. */
const NESTED_SHELL = new RegExp(String.raw`(^|[\s;&|(])(?:"[^"\n]*[\\/]|'[^'\n]*[\\/]|[^\s"';&|]*[\\/]|["'])?(?:` +
  String.raw`(?:(?:ba|z|k|da|a)?sh(?:\.exe)?|\$\{?SHELL\}?)["']?\s+(?:[-+][\w-]+\s+(?:(?:"[^"\n]*"|'[^'\n]*'|[^\s"'+-]\S*)\s+)?){0,8}?-\w*c\w*(?=\s)|` +
  String.raw`(?:cmd(?:\.exe)?|%comspec%)["']?\s*(?:/{1,2}[a-z](?::\w+)?(?!\w)\s*)+|` +
  String.raw`(?:powershell|pwsh)(?:\.exe)?["']?(?=\s)(?![^"'\n]*\s-f(?:ile)?\s)` +
  String.raw`)((?:"(?:\\.|[^"\\])*"|'[^']*'|\\[\s\S]|[^"'\\;&|\n])*)`, 'i');
const openQuotes = (t) => t.replace(/"((?:\\.|[^"\\])*)"|'([^']*)'|\\([\s\S])/g, (_all, double, single, escaped) =>
  (double !== undefined ? double.replace(/\\(["\\$`])/g, '$1') : single !== undefined ? single : escaped))
  .replace(/^((?:\s+-\w+)*\s*)&/, '$1');   // PowerShell calls a program with a `&` in front: it joins nothing

const couldNot = (text) => { process.stderr.write(`prove.js: ${text}\n`); return 2; };

function main(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i += 2) {
    const m = /^--(lane|command)$/.exec(argv[i]);
    if (!m || argv[i + 1] === undefined) { o.lane = null; break; }
    o[m[1]] = argv[i + 1];
  }
  if (!/^T\d+[\w-]*$/.test(o.lane || '') || !(o.command || '').trim()) {
    return couldNot('I do not understand the order.\nusage: node scripts/prove.js --lane T<n> --command "<the gate, as in the console>"');
  }
  // The quotes of a nested shell are opened, one level at a time. `m[1]` is the `;` or line break in front: it stays.
  let opened = o.command.trim();
  for (let m = NESTED_SHELL.exec(opened); m; m = NESTED_SHELL.exec(opened)) {
    opened = `${opened.slice(0, m.index)}${m[1]} ${openQuotes(m[2])}${opened.slice(m.index + m[0].length)}`;
  }
  // Outside quotes, only `&&` can join commands (`2>&1` and `&>` join nothing).
  const loose = opened.replace(/"(?:\\.|[^"\\])*"|'[^']*'|\\./g, '').replace(/&&|\d*>&\d?|&>/g, ' ');
  const joins = /[|;&]+|\n/.exec(loose);
  if (joins) {
    return couldNot(`the command carries something besides the gate (${joins[0] === '\n' ? 'another line' : `\`${joins[0]}\``}): it would exit with the code of the last thing, not with your gate's. ` +
      'Write it bare, without `| tail` or `; echo`: I note the output and the code myself. If it is several commands, join them with `&&`. I have run nothing.');
  }
  // `SHELL` can point at `cmd`: then `true`, which is how node launches it properly.
  const { SHELL } = process.env;
  const shell = SHELL && fs.existsSync(SHELL) && !/(^|[\\/])cmd(\.exe)?$/i.test(SHELL) ? SHELL : true;
  if (shell === true && process.platform === 'win32' && o.command.replace(/"(?:\\.|[^"\\])*"/g, '').includes("'")) {
    return couldNot('here it would be run by `cmd`, which does not understand single quotes and can give a false 0. Launch it from Git Bash, or use double quotes. I have run nothing.');
  }
  const cwd = process.cwd();
  const root = workRoot(cwd), dir = proofsFolder(cwd);
  if (root === null || dir === null) return couldNot(`${cwd} is not in a git repository: there is nowhere to note the proof.`);
  // The contents are looked at BEFORE running: that is what gets proved, not whatever the command leaves behind.
  const files = folderContents(root);
  if (files === null) return couldNot(`git does not tell me what is in ${root}: without that the proof would not say WHICH code it is about. I have run nothing.`);
  const commit = git(['rev-parse', 'HEAD'], root, { noBudget: true });
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'], root, { noBudget: true });

  const start = new Date();
  const base = `${o.lane}-${start.toISOString().replace(/[-:]/g, '').replace('T', '-').replace('.', '-').slice(0, 19)}`;
  let fd;
  try {
    fs.mkdirSync(dir, { recursive: true });
    fd = fs.openSync(path.join(dir, `${base}.log`), 'wx');
  } catch (e) { return couldNot(`I cannot write in ${dir} (${e.message}). I have run nothing.`); }
  let r;
  try { r = spawnSync(o.command, { cwd, shell, windowsHide: true, stdio: ['ignore', fd, fd] }); }
  finally { fs.closeSync(fd); }
  if (r.error) return couldNot(`I could not launch the command (${r.error.message}). I note nothing.`);

  const trace = {
    lane: o.lane, command: o.command, exit: r.status, signal: r.signal, commit, branch, folder: root,
    start: start.toISOString(), end: new Date().toISOString(), output: `${base}.log`, files: `${base}.files.json`,
  };
  const target = path.join(dir, `${o.lane}.json`);
  try {
    fs.writeFileSync(path.join(dir, trace.files), JSON.stringify([...files]));
    fs.writeFileSync(`${target}.${process.pid}`, JSON.stringify(trace, null, 2) + '\n');
    fs.renameSync(`${target}.${process.pid}`, target);
  } catch (e) { return couldNot(`the command exited with ${r.status}, but I could not note it in ${dir} (${e.message}).`); }

  const tail = fs.readFileSync(path.join(dir, trace.output), 'utf8').trimEnd().split('\n').slice(-15).join('\n');
  process.stdout.write(`${tail}\n\nPROVED ${o.lane} · exited with ${r.status === null ? r.signal : r.status} · ` +
    `${Math.round((Date.now() - start.getTime()) / 1000)} s · commit ${String(commit || 'none').slice(0, 7)} (${branch || 'no branch'})\n` +
    `whole output: ${path.join(dir, trace.output)}\n` +
    'If you touch the code after this, run it again: `validate` compares it.\n');
  return r.status === null ? 1 : r.status;
}

process.exitCode = main(process.argv.slice(2));
