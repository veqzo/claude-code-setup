import assert from "node:assert/strict";
import { test } from "node:test";
import { READ_ONLY_META, isReadOnlyCommand, readOnlyApproval, withReadOnlyFlag } from "./readonly.ts";

const allowed = (command: string) => assert.equal(isReadOnlyCommand(command), true, JSON.stringify(command));
const manual = (command: unknown) => assert.equal(isReadOnlyCommand(command), false, JSON.stringify(command));

test("common read commands are approved", () => {
  for (const command of [
    // A reviewer agent ran this one during the 2026-12-03 audit.
    String.raw`Get-ChildItem -Path rules, templates\project -Recurse -File | Select-Object -ExpandProperty FullName`,
    "git status --short",
    "git --no-pager log --oneline -20",
    "git diff master...HEAD -- scripts/hooks",
    "git log --format=%h:%s -5",
    "git show HEAD~1:README.md",
    "rg -n 'TODO|FIXME' scripts",
    "Select-String -Path README.md, CLAUDE.md -Pattern 'Explore|haiku'",
    "Get-Content README.md -TotalCount 40",
    "cat package.json | head -20",
    "Get-ChildItem -Recurse -Filter *.md | Measure-Object",
    "Get-Content .env.example",
    "git status\r\ngit diff --stat",
    "cd scripts; ls",
  ]) allowed(command);
});

test("findings of the 2026-12-03 security review stay manual", () => {
  for (const command of [
    `echo "'"; git push; echo "'"`, // 1: quotes inside other quotes
    String.raw`echo \'; git push; echo \'`, // 2: escaped quotes
    "echo 'a’; git push; echo ‘b'", // 2: smart quotes
    "git status # it's fine",
    "$x += git push origin master", // 3
    "$a, $b = git push",
    "$SHELL -c 'git push'", // 4
    "$alias:ls='Remove-Item'; ls a.txt", // 5
    "$f = Get-Item a.txt; echo $f.'Delete'()", // 6
    "git status\rgh pr merge 1", // 7: lone CR
    "git grep -Ocalc foo", // 8
    "git grep -nOcalc foo",
    `git log -1 "--output=x.txt"`, // 9
    "rg '--pre=./x.sh' foo",
    String.raw`rg --pre\=./x.sh foo`,
    "rg --hostname-bin=./x --hyperlink-format='{host}' foo", // 10
    "tree -o out.txt",
    "git log > nul.txt", // 11
    "echo x >/dev/null-x",
    "echo $ANTHROPIC_API_KEY", // 12
    "cat /proc/self/environ",
    "gc .e*", // 13
    `gc .e"nv"`,
    "gc ('.e'+'nv')",
    "rg -uuu KEY .",
    "rg --hidden KEY",
    `gci e"nv:"`,
    "cat ~/.ssh/id_ed25519", // 14
    "cat .envrc",
    "cat config/.env_prod",
    "cat ../other/file",
    "Get-Content D:/data/secret.txt",
    String.raw`Get-Content \\attacker.example\s\f`, // 15
    "Get-Content //attacker.example/s/f",
  ]) manual(command);
});

test("findings of the re-review stay manual", () => {
  for (const command of [
    `rg "foo"--pre=./x.cmd src`, // A: PowerShell splits a word that starts with a quote
    `git log "-1"--output=x.txt`,
    "Select-String 'a'/srv/app/.credentials.json", // B
    "Select-String 'a'//host/share/f",
    "git grep --open-files-in-pag=calc foo", // C: abbreviated long option
    "git blame --contents=D:/keys/id_ed25519 README.md", // D
    "git diff D:/keys/id_ed25519 README.md",
    "cd; cat .ssh/id_ed25519", // E
    "cd -; cat file",
    "cd",
    "grep --recur KEY .", // F
    "git grep --untracked --no-exclude-standard KEY", // G
    "git grep --no-inde KEY .",
    "cat ENV~1", // H: 8.3 short name
    String.raw`rg 'a b\' ' --pre=./x.cmd ' src`, // third pass: Windows PowerShell 5.1 native quoting
    `git grep 'x\\" --open-files-in-pager=calc'`,
    `rg 'say "hi"' src`,
    "git log --format=%GS -1",
    "wc --files0-from=list",
    "Select-String -Path ,README.md -Pattern x",
  ]) manual(command);
});

test("writes, other programs and PowerShell tricks stay manual", () => {
  for (const command of [
    "Remove-Item -Recurse dist",
    "rm -rf node_modules",
    "Get-ChildItem | Remove-Item",
    "Get-ChildItem -Filter .e* | Get-Content",
    "Get-ChildItem | Select-String KEY",
    "git push origin feat/x",
    "git -c core.pager=evil log",
    "git diff --no-index a b",
    "git diff --ext-diff",
    "Get-ChildItem | ForEach-Object Delete",
    "Where-Object { $_.Length -gt 0 }",
    "(Get-Item a.txt).Delete()",
    "[IO.File]::WriteAllText('a', 'b')",
    "& 'C:\\tools\\x.exe'",
    "git status && git push",
    "git status || git push",
    "git status |",
    "Invoke-Expression 'ls'",
    "npm test",
    "'rm' -rf x",
    String.raw`\rm -rf x`,
    "PAGER=evil git log",
    "grep -r KEY .",
    "grep -rn KEY src",
    "git log --% x",
    "Get-Content `\nx",
    "cat 'unclosed",
    "echo \"a\\\"; git push; \\\"\"",
    "",
    "   ",
  ]) manual(command);
});

test("non-string input is not read-only", () => {
  for (const value of [undefined, null, 1, {}, ["ls"]]) manual(value);
});

const agyRequest = (command: string) => ({
  kind: "tool",
  name: "run_command",
  input: { CommandLine: command },
  detail: { type: "shell", command },
  actions: [
    { id: "allow", behavior: "allow" },
    { id: "deny", behavior: "deny" },
  ],
});

test("an agy read request gets the one-time allow action", () => {
  assert.deepEqual(readOnlyApproval(agyRequest("git status")), { behavior: "allow", selectedActionId: "allow" });
});

test("write requests, other tools and other allow actions get no answer", () => {
  assert.equal(readOnlyApproval(agyRequest("git push")), null);
  assert.equal(readOnlyApproval({ ...agyRequest("git status"), kind: "plan" }), null);
  assert.equal(readOnlyApproval({ kind: "tool", name: "write_file", input: { command: "ls" } }), null);
  assert.equal(readOnlyApproval({ ...agyRequest("ls"), actions: [{ id: "always", behavior: "allow" }] }), null);
});

test("a Claude Bash request without actions is allowed", () => {
  assert.deepEqual(readOnlyApproval({ kind: "tool", name: "Bash", input: { command: "git diff" } }), { behavior: "allow" });
});

test("only plan mode with the reviewer prompt sets the flag", () => {
  const prompt = "Read-only review. Do not edit files.";
  assert.deepEqual(withReadOnlyFlag({ a: 1 }, { systemPrompt: prompt, modeId: "plan" }), { a: 1, [READ_ONLY_META]: true });
  assert.deepEqual(withReadOnlyFlag({}, { systemPrompt: `  ${prompt}`, modeId: "plan" }), { [READ_ONLY_META]: true });
  assert.deepEqual(withReadOnlyFlag({}, { systemPrompt: prompt, modeId: "auto" }), {});
  assert.deepEqual(withReadOnlyFlag({}, { systemPrompt: "Implement. Read-only review.", modeId: "plan" }), {});
  assert.deepEqual(withReadOnlyFlag({}, { modeId: "plan" }), {});
});

test("a flag set by the caller is dropped", () => {
  assert.deepEqual(withReadOnlyFlag({ [READ_ONLY_META]: true, a: 1 }, { modeId: "auto" }), { a: 1 });
});
