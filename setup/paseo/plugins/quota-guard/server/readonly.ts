// Auto-approval of read-only shell commands for read-only agents (the reviewer profiles).
// An agent counts as read-only when it runs in plan mode and its system prompt starts with
// READ_ONLY_MARKER. The check is an allow-list grammar, not a deny-list: a command that does not
// fit the grammar stays a manual prompt. It must hold for PowerShell and Bash at the same time.

export const READ_ONLY_MARKER = "Read-only review.";
export const READ_ONLY_META = "quota-guard.readOnly";

/** Commands that only read. Matched case-insensitively against the first word of a command. */
const READERS = new Set([
  "get-childitem", "gci", "ls", "dir", "get-content", "gc", "cat", "type", "head", "tail",
  "select-string", "sls", "rg", "grep", "wc", "cut", "select-object", "where-object",
  "sort-object", "group-object", "measure-object", "format-table", "format-list", "out-string",
  "get-item", "test-path", "resolve-path", "get-location", "pwd", "cd", "set-location",
  "echo", "write-output", "split-path", "join-path", "git",
]);

/** Listing commands: globs only list names, so they may use * and ?. */
const LISTERS = new Set(["get-childitem", "gci", "ls", "dir"]);

/** In PowerShell these read the files that come in through a pipe, e.g. `gci | gc`. */
const FILE_READERS = new Set(["get-content", "gc", "cat", "type", "select-string", "sls"]);

const GIT_READERS = new Set(["status", "diff", "log", "show", "ls-files", "grep", "blame", "rev-parse"]);

/**
 * Exact allow-lists of options. Git and GNU grep accept unique abbreviations of long options
 * (`--open-files-in-pag`), so a deny-list cannot work. Every word that starts with `-` must match.
 */
const GIT_OPTIONS = new RegExp(
  String.raw`^(?:--|-\d+|-[nspuwbzlicevEFhq]+|-[UABC]\d+|--(?:` +
    "stat|shortstat|numstat|name-only|name-status|short|oneline|graph|decorate|all|cached|staged|patch|" +
    "porcelain|branch|no-color|word-diff|ignore-all-space|abbrev-ref|show-toplevel|show-current|" +
    "line-number|ignore-case|count|files-with-matches|fixed-strings|extended-regexp|word-regexp|" +
    "reverse|first-parent|merges|no-merges|follow|summary|no-pager" +
    String.raw`)|--(?:format|pretty|since|until|after|before|author|grep|max-count|unified|color|stat|diff-filter|date)=.*)$`,
);
const RG_OPTIONS = new RegExp(
  String.raw`^(?:--|-[nilcvwFSsxoH]+|-[ABCm]\d+|-[ABCmte]|--(?:` +
    "line-number|ignore-case|smart-case|case-sensitive|files-with-matches|count|fixed-strings|" +
    "word-regexp|invert-match|only-matching|no-heading|heading|files|vimgrep|json|with-filename|no-filename" +
    String.raw`)|--(?:type|max-count|context|before-context|after-context|color)=[\w-]+)$`,
);
const GREP_OPTIONS = new RegExp(
  String.raw`^(?:--|-[nilcvwxEFHhoqs]+|-[ABCm]\d+|-[ABCme]|--(?:` +
    "line-number|ignore-case|count|files-with-matches|fixed-strings|extended-regexp|invert-match|" +
    "word-regexp|only-matching|with-filename|no-filename" +
    String.raw`)|--color=never)$`,
);
const OPTIONS: Readonly<Record<string, RegExp>> = { git: GIT_OPTIONS, rg: RG_OPTIONS, grep: GREP_OPTIONS };

/** Plain ASCII only: no $, backtick, brackets, braces, parentheses, &, <, >, #, ! or smart quotes. */
const ALLOWED_CHARS = /^[A-Za-z0-9 \t\n_.\/\\:,=+*?%^~'"|;-]*$/;

interface Word {
  readonly value: string;
  readonly bare: boolean;
}
type Command = readonly Word[];
type Pipeline = readonly Command[];

/** Splits left to right into statements (`;`, new line), pipelines (`|`) and words. Null on any doubt. */
function parse(command: string): Pipeline[] | null {
  const statements: Pipeline[] = [];
  let pipeline: Command[] = [];
  let words: Word[] = [];
  let value = "";
  let bare = true;
  let inWord = false;

  const endWord = () => {
    if (inWord) words.push({ value, bare });
    value = "";
    bare = true;
    inWord = false;
  };

  for (let i = 0; i < command.length; i += 1) {
    const char = command[i];
    if (char === "'" || char === '"') {
      // A string is a whole word. PowerShell splits `"a"b` into two arguments, Bash joins them.
      if (inWord) return null;
      const close = command.indexOf(char, i + 1);
      if (close < 0 || !/^[ \t|;\n]?$/.test(command[close + 1] ?? "")) return null;
      const inner = command.slice(i + 1, close);
      // No new line (hides a statement break), `"` or `\` (Bash escapes, and Windows PowerShell 5.1
      // passes them to native programs so that one quoted word becomes several arguments).
      if (/[\n"\\]/.test(inner)) return null;
      value += inner;
      bare = false;
      inWord = true;
      i = close;
    } else if (char === "\\") {
      // Only path separators: `templates\project`. No escapes of quotes, spaces or new lines.
      if (!/[\w.*-]/.test(command[i + 1] ?? "")) return null;
      value += char;
      inWord = true;
    } else if (char === " " || char === "\t") {
      endWord();
    } else if (char === "|") {
      endWord();
      if (words.length === 0) return null; // `||` or a pipe without a command
      pipeline.push(words);
      words = [];
    } else if (char === ";" || char === "\n") {
      endWord();
      if (words.length > 0) pipeline.push(words);
      else if (pipeline.length > 0) return null; // `a |` followed by a break
      if (pipeline.length > 0) statements.push(pipeline);
      pipeline = [];
      words = [];
    } else {
      value += char;
      inWord = true;
    }
  }
  endWord();
  if (words.length > 0) pipeline.push(words);
  else if (pipeline.length > 0) return null;
  if (pipeline.length > 0) statements.push(pipeline);
  return statements;
}

/** The value as PowerShell sees it and as Bash sees it (Bash drops a backslash). */
function forms(word: Word): string[] {
  return [word.value, word.value.replace(/\\/g, "")];
}

/** Path-like parts of an argument: the value after `-Option:` or `--option=`, split on commas. */
function parts(text: string): string[] {
  return text.replace(/^-+[\w-]+[:=]/, "").split(",");
}

function argumentIsSafe(word: Word, name: string, isGit: boolean): boolean {
  return forms(word).every((text) => {
    if (text.toLowerCase().replace(/\.env\.example/g, "").includes(".env")) return false;
    if (text === "--%" || text.startsWith(",")) return false; // stop-parsing token, array syntax
    if (isGit && text.includes("%G")) return false; // signature placeholders start gpg
    if (name === "wc" && text.startsWith("--")) return false; // --files0-from reads a file list
    if (/[*?]/.test(text) && !LISTERS.has(name)) return false;
    return parts(text).every((part) => {
      if (/^[\\/~]/.test(part)) return false; // absolute, home or UNC path
      if (/(?:^|[\\/])\.\.(?:[\\/]|$)/.test(part)) return false; // parent directory
      // Drives and providers: C:, env:, alias:, URLs. Git revisions such as HEAD:file are fine.
      if (isGit ? /^[A-Za-z]:/.test(part) : /^[A-Za-z][\w-]*:/.test(part)) return false;
      // 8.3 short names (ENV~1) can reach .env. Git needs ~ for HEAD~1.
      if (!isGit && part.includes("~")) return false;
      return true;
    });
  });
}

function commandReads(command: Command, index: number): boolean {
  const [head, ...args] = command;
  if (!head?.bare) return false;
  const name = head.value.toLowerCase();
  if (!READERS.has(name)) return false;
  if (index > 0 && FILE_READERS.has(name)) return false;
  const isGit = name === "git";
  if (!args.every((word) => argumentIsSafe(word, name, isGit))) return false;
  // `cd` alone goes home and `cd -` goes back: both leave the worktree.
  if (name === "cd" || name === "set-location") return args.length === 1 && !args[0].value.startsWith("-");
  const options = OPTIONS[name];
  if (options && !args.flatMap(forms).every((text) => !text.startsWith("-") || options.test(text))) return false;
  if (isGit) {
    const rest = args[0]?.value === "--no-pager" ? args.slice(1) : args;
    const sub = rest[0];
    return sub !== undefined && sub.bare && GIT_READERS.has(sub.value);
  }
  return true;
}

/** True only when every command is a known read-only command with safe arguments. */
export function isReadOnlyCommand(command: unknown): boolean {
  if (typeof command !== "string" || command.length > 4000) return false;
  const text = command.replace(/\r\n/g, "\n");
  if (!text.trim() || !ALLOWED_CHARS.test(text) || text.includes("\\\\")) return false;
  const statements = parse(text);
  if (!statements || statements.length === 0) return false;
  return statements.every((pipeline) => pipeline.every(commandReads));
}

interface PermissionRequestLike {
  readonly kind: string;
  readonly name: string;
  readonly input?: Readonly<Record<string, unknown>>;
  readonly detail?: unknown;
  readonly actions?: readonly { readonly id: string; readonly behavior: string }[];
}

function shellCommand(request: PermissionRequestLike): unknown {
  const detail = request.detail;
  if (detail && typeof detail === "object" && "type" in detail && detail.type === "shell" && "command" in detail) {
    return detail.command;
  }
  if (!["run_command", "Bash", "PowerShell", "shell"].includes(request.name)) return undefined;
  return request.input?.CommandLine ?? request.input?.command;
}

/** The allow response for a read-only shell request, or null when a human must decide. */
export function readOnlyApproval(request: PermissionRequestLike): { behavior: "allow"; selectedActionId?: string } | null {
  if (request.kind !== "tool" || !isReadOnlyCommand(shellCommand(request))) return null;
  if (!request.actions?.length) return { behavior: "allow" };
  // Only the one-time "allow" action. Never an "always allow" variant.
  const allow = request.actions.find((action) => action.behavior === "allow" && action.id === "allow");
  return allow ? { behavior: "allow", selectedActionId: allow.id } : null;
}

/** Agent metadata with the read-only flag set from the config only. A flag from the caller is dropped. */
export function withReadOnlyFlag<T>(
  metadata: Readonly<Record<string, T>> | undefined,
  config: { readonly systemPrompt?: unknown; readonly modeId?: unknown },
): Record<string, T | boolean> {
  const rest: Record<string, T | boolean> = Object.fromEntries(
    Object.entries(metadata ?? {}).filter(([key]) => key !== READ_ONLY_META),
  );
  const prompt = config.systemPrompt;
  const readOnly = config.modeId === "plan" && typeof prompt === "string" && prompt.trimStart().startsWith(READ_ONLY_MARKER);
  return readOnly ? { ...rest, [READ_ONLY_META]: true } : rest;
}
