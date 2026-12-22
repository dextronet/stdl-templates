#!/usr/bin/env node
/**
 * Checks the template catalog and writes its index.
 *
 *   npm run check     checks categories.json and every templates/<id>/ folder
 *   npm run catalog   checks, then writes catalog.json (only when something in it changed)
 *
 * Each templates/<id>/template.json is checked against schema/stdl-template.schema.json (JSON Schema draft 2020-12),
 * then for what a schema cannot say: the folder's name is the id, the category exists, keys are unique and every
 * reference names a key of the right kind (or, as @list:<key>, a list question), every {{placeholder}} has a question,
 * dates are relative, the limits of the format, the preview picture, and no other files. Every URL and e-mail address
 * found is listed for the reviewers (a warning, not an error). Errors make the exit code 1.
 *
 * catalog.json says what of Swift To-Do List Pro and Team each template needs (`needs`: "formulas" for a Document's
 * calculation tables, formulas and live cell values, "live-data" for live data functions such as QUOTE and FX in any
 * formula, "automations"), and `edition`: "pro" when it needs any, else "free". The app checks the file itself too.
 *
 * MIT License, Copyright (c) 2026 Dextronet: see scripts/LICENSE.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020Module from 'ajv/dist/2020.js';
import addFormatsModule from 'ajv-formats';

const Ajv2020 = Ajv2020Module.default ?? Ajv2020Module;
const addFormats = addFormatsModule.default ?? addFormatsModule;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_FILE = 'schema/stdl-template.schema.json';
const CATEGORIES_FILE = 'categories.json';
const CATALOG_FILE = 'catalog.json';
const TEMPLATES_DIR = 'templates';
const TEMPLATE_FILE = 'template.json';

/** The format's limits (format v1). */
const LIMITS = { bytes: 5_000_000, jsonDepth: 120, nodeDepth: 10, taskDepth: 10, nodes: 500, tasks: 5_000 };
/** The catalog's preview picture. */
const PREVIEW = { file: 'preview.png', width: 1200, height: 750, bytes: 300_000 };
/** The catalog's license. */
const LICENSE = 'CC-BY-4.0';
/** Templates came with this app version. */
const FIRST_APP_VERSION = '12.0.0';
const MAX_DAYS = 3660;

const NODE_TYPES = ['todo_list', 'list', 'memo', 'document', 'spreadsheet'];
const MAIN_PART = {
  todo_list: 'tasks',
  list: 'tasks',
  memo: 'memo',
  document: 'document',
  spreadsheet: 'spreadsheet',
};
const PART_KINDS = ['tasks', 'memo', 'document', 'spreadsheet'];
/** The kinds of question: typed text (the default) and one of the person's lists. */
const QUESTION_KINDS = ['text', 'list'];
const WHEN_KINDS = ['task', 'count', 'value', 'date', 'schedule'];
/** (`ask_agent` is known too, and refused in a template: agents belong to one database.) */
const ACTION_KINDS = ['create_task', 'update_task', 'comment', 'notify', 'ask_agent'];
/** Document blocks a template leaves out (files of one database). */
const MEDIA_BLOCKS = ['image', 'video', 'audio', 'file'];

/** What a new database has: names (compared without case and accents) and keys. */
const NEW_DATABASE = {
  priority: ['Highest', 'High', 'Medium', 'Low', 'Lowest'],
  status: ['Created', 'In progress', 'Waiting', 'On hold', 'Canceled', 'Done', 'Question', 'Blocked'],
  check_state: ['Question'],
  statusKeys: ['created', 'in_progress', 'waiting', 'on_hold', 'cancelled', 'done', 'question', 'blocked'],
  /** Fields a template may set that a new database has (by name). */
  fields: ['Type', 'Context'],
};

const RELATIVE_DATE_RE = /^([+-])(\d{1,4})d(?: ([01]\d|2[0-3]):([0-5]\d))?$/;
const RELATIVE_DAY_RE = /^[+-]\d{1,4}d$/;
const ABSOLUTE_DATE_RE = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?)?/;
const ABSOLUTE_VALUE_RE = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?(?: \S+)?)?$/;
const PLACEHOLDER_RE = /\{\{\s*([a-z][a-z0-9_]{0,39})\s*\}\}/g;
/** The list a list question picks, where a list's key may stand: `@list:<question key>`. */
const LIST_ANSWER_RE = /^@list:([a-z][a-z0-9_]{0,39})$/;
/** Live data functions (Pro and Team): `PRICE` is QUOTE's former name. */
const LIVE_CALL_RE = /(^|[^A-Za-z0-9_.])(FX|QUOTE|PRICE|HOLIDAY|WEATHER)\s*\(/i;
const LOOSE_PLACEHOLDER_RE = /\{\{[^{}]{0,80}\}\}/g;
const URL_RE = /\b(?:https?:\/\/|ftp:\/\/|mailto:|www\.)[^\s<>"'`\\)\]}]+/gi;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHEET_NAME_BAD = /[[\]:*?/\\]/;

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** Files a system puts into folders by itself (never committed: .gitignore). */
const SYSTEM_FILES = new Set(['.DS_Store', 'Thumbs.db']);

// ---- words ----------------------------------------------------------------------------------------------------------

/** A path as people read it: `root.children[2].parts[0].tasks[1].due`. */
function pathText(path) {
  let s = '';
  for (const p of path) s += typeof p === 'number' ? `[${p}]` : s ? `.${p}` : String(p);
  return s || '(the whole file)';
}

/** An ajv JSON Pointer as a path (`/root/children/0` → ['root', 'children', 0]). */
function pointerPath(pointer) {
  if (!pointer) return [];
  return pointer
    .split('/')
    .slice(1)
    .map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'))
    .map((s) => (/^\d+$/.test(s) ? Number(s) : s));
}

const PATTERN_WORDS = new Map([
  ['^[a-z0-9]+(?:-[a-z0-9]+)*$', 'must be lowercase letters, digits and dashes, like "client-project"'],
  ['^[a-z0-9][a-z0-9_-]{0,63}$', 'must be a key: lowercase letters, digits, "-" and "_", at most 64 characters'],
  [
    '^(?:[a-z0-9][a-z0-9_-]{0,63}|@list:[a-z][a-z0-9_]{0,39})$',
    'must be a key of the template (lowercase letters, digits, "-" and "_"), or @list: and the key of a list question',
  ],
  ['^[a-z][a-z0-9_]{0,39}$', 'must be a key like client_name: a lowercase letter, then letters, digits and "_"'],
  ['^\\d{1,4}\\.\\d{1,4}\\.\\d{1,4}$', 'must be a version like 1.0.0'],
  ['^[^\\u0000-\\u001f\\u007f]*$', 'must be one line of text, without control characters'],
  ['^[^\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]*$', 'must be text, without control characters'],
  ['^[a-z][a-z0-9-]*:[^\\s]{1,120}$', 'must be an icon like stdl:0'],
  ['^#[0-9A-Fa-f]{6}$', 'must be a color like #2B8A3E'],
  ['^[A-Za-z0-9.+-]{1,100}$', `must be an SPDX license id, like ${LICENSE}`],
  ['^[A-Za-z0-9][A-Za-z0-9._-]{0,99}\\.(?:png|jpe?g|webp)$', 'must be a picture file name, like preview.png'],
  [
    '^(\\d{4}-\\d{2}-\\d{2}|[+-]\\d{1,4}d)$',
    'must be a date relative to the day the automation runs, like +0d or +1d',
  ],
  ['^[0-2]\\d:[0-5]\\d$', 'must be a time like 09:00'],
]);

const TYPE_WORDS = {
  string: 'text',
  number: 'a number',
  integer: 'a whole number',
  boolean: 'true or false',
  array: 'a list [ ... ]',
  object: 'an object { ... }',
  null: 'null',
};

/** An ajv error in words. */
function errorWords(e) {
  const p = e.params ?? {};
  switch (e.keyword) {
    case 'required':
      return `"${p.missingProperty}" is missing`;
    case 'additionalProperties':
      return `"${p.additionalProperty}" is not a field the format knows here`;
    case 'pattern':
      return PATTERN_WORDS.get(p.pattern) ?? e.message;
    case 'const':
      return `must be ${JSON.stringify(p.allowedValue)}`;
    case 'enum':
      return `must be one of: ${p.allowedValues.map((v) => JSON.stringify(v)).join(', ')}`;
    case 'type':
      return `must be ${String(p.type)
        .split(',')
        .map((t) => TYPE_WORDS[t] ?? t)
        .join(' or ')}`;
    case 'minLength':
      return p.limit === 1 ? 'must not be empty' : `must have at least ${p.limit} characters`;
    case 'maxLength':
      return `must have at most ${p.limit} characters`;
    case 'minItems':
      return `must have at least ${p.limit} ${p.limit === 1 ? 'entry' : 'entries'}`;
    case 'maxItems':
      return `must have at most ${p.limit} entries`;
    case 'discriminator': {
      const allowed = (e.parentSchema?.oneOf ?? [])
        .map((b) => b?.properties?.[p.tag]?.const)
        .filter((v) => v !== undefined);
      return p.error === 'tag'
        ? `"${p.tag}" is missing or not text`
        : `"${p.tag}" must be one of: ${allowed.map((v) => JSON.stringify(v)).join(', ')}`;
    }
    default:
      return e.message ?? e.keyword;
  }
}

/**
 * The schema's errors in words, each with its path. Of an `anyOf` (a field's value, for example), only the errors of
 * the choices whose type the value has, else one line naming the choices.
 */
function schemaErrors(errors) {
  const used = new Set();
  const out = [];
  for (const e of errors) {
    if (e.keyword !== 'anyOf') continue;
    used.add(e);
    // (a schema path is relative to the schema a $ref names: the value's own errors are those at or under its path)
    const prefix = `${e.schemaPath}/`;
    const under = (b) => b.instancePath === e.instancePath || b.instancePath.startsWith(`${e.instancePath}/`);
    const branches = new Map();
    for (const b of errors)
      if (b !== e && b.keyword !== 'anyOf' && b.schemaPath.startsWith(prefix) && under(b)) {
        used.add(b);
        const i = Number(b.schemaPath.slice(prefix.length).split('/')[0]);
        if (!branches.has(i)) branches.set(i, []);
        branches.get(i).push(b);
      }
    const typed = [...branches.values()].filter(
      (bs) => !bs.some((b) => b.keyword === 'type' && b.instancePath === e.instancePath),
    );
    if (typed.length) for (const bs of typed) for (const b of bs) out.push([pointerPath(b.instancePath), b]);
    else {
      const kinds = [];
      for (const bs of branches.values())
        for (const b of bs)
          if (b.keyword === 'type' && b.instancePath === e.instancePath)
            kinds.push(TYPE_WORDS[b.params.type] ?? b.params.type);
      const path = pointerPath(e.instancePath);
      out.push([path, { keyword: 'words', message: `must be ${[...new Set(kinds)].join(', or ')}` }]);
    }
  }
  for (const e of errors) if (!used.has(e)) out.push([pointerPath(e.instancePath), e]);
  const seen = new Set();
  const lines = [];
  for (const [path, e] of out) {
    const line = `${pathText(path)}: ${e.keyword === 'words' ? e.message : errorWords(e)}`;
    if (!seen.has(line)) {
      seen.add(line);
      lines.push(line);
    }
  }
  return lines;
}

// ---- small helpers --------------------------------------------------------------------------------------------------

const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .trim();

/** Compares versions `a.b.c`. */
function compareVersions(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  return 0;
}

/** The deepest nesting of objects and arrays (iterative). */
function jsonDepth(v, stop) {
  let max = 0;
  const stack = [[v, 1]];
  while (stack.length) {
    const [x, d] = stack.pop();
    if (typeof x !== 'object' || x === null) continue;
    if (d > max) max = d;
    if (max > stop) return max;
    for (const c of Array.isArray(x) ? x : Object.values(x))
      if (typeof c === 'object' && c !== null) stack.push([c, d + 1]);
  }
  return max;
}

/** Every string of a value, with its path (object keys too, as `{key}`). */
function eachString(v, path, fn) {
  if (typeof v === 'string') fn(v, path);
  else if (Array.isArray(v)) v.forEach((x, i) => eachString(x, [...path, i], fn));
  else if (isObj(v))
    for (const [k, x] of Object.entries(v)) {
      fn(k, [...path, `{${k}}`]);
      eachString(x, [...path, k], fn);
    }
}

/** A relative date's problem, or null (`withTime`: a time may follow). */
function relativeProblem(s, withTime) {
  const what = withTime ? '+3d, -1d, +0d 09:00' : '+3d, -1d, +0d';
  if (typeof s !== 'string') return null;
  if (ABSOLUTE_DATE_RE.test(s))
    return `dates in a template are relative to the day it is used (${what}), never a fixed day`;
  const re = withTime ? RELATIVE_DATE_RE : RELATIVE_DAY_RE;
  if (!re.test(s) || Math.abs(Number(s.slice(1, s.indexOf('d')))) > MAX_DAYS)
    return `must be a relative date (${what}), at most ${MAX_DAYS} days`;
  return null;
}

/** JSON text kept in a string (a Document block's props), or undefined when it is not JSON. */
function jsonIn(s) {
  if (typeof s !== 'string') return undefined;
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
}

/** A formula's text arguments ("…", a quote inside doubled). */
function formulaTexts(f) {
  const out = [];
  for (let i = 0; i < f.length; i++) {
    if (f[i] !== '"') continue;
    let j = i + 1;
    let text = '';
    for (; j < f.length; j++) {
      if (f[j] !== '"') text += f[j];
      else if (f[j + 1] === '"') {
        text += '"';
        j++;
      } else break;
    }
    out.push(text);
    i = j;
  }
  return out;
}

/** The list questions a formula names as a text argument: `TASKS("@list:project")` → `project`. */
const formulaListAnswers = (f) => formulaTexts(f).flatMap((t) => LIST_ANSWER_RE.exec(t)?.slice(1, 2) ?? []);

/** The formulas of a Document block: a calculation table's formula cells, a formula's. */
function blockFormulas(b) {
  const props = isObj(b.props) ? b.props : {};
  if (b.type === 'stdlCalc') {
    const cells = jsonIn(props.cells);
    return Array.isArray(cells)
      ? cells.flatMap((r) => (Array.isArray(r) ? r.filter((c) => typeof c === 'string' && c.trim().startsWith('=')) : []))
      : [];
  }
  if (b.type === 'mention' && props.kind === 'formula') {
    const f = jsonIn(props.id);
    return isObj(f) && typeof f.f === 'string' ? [f.f] : [];
  }
  return [];
}

// ---- the report -----------------------------------------------------------------------------------------------------

class Report {
  constructor(file) {
    this.file = file;
    this.errors = [];
    this.warnings = [];
    this.links = [];
    this.summary = '';
  }
  error(path, message) {
    this.errors.push(path === null ? message : `${pathText(path)}: ${message}`);
  }
  warn(path, message) {
    this.warnings.push(path === null ? message : `${pathText(path)}: ${message}`);
  }
  link(path, url) {
    this.links.push(`${pathText(path)}: ${url}`);
  }
}

// ---- the schema -----------------------------------------------------------------------------------------------------

/**
 * The schema with a `discriminator` beside each `oneOf` whose choices are told apart by `kind` or `do` (parts,
 * automations' when and steps): its errors are then the errors of the one choice the value names.
 */
function withDiscriminators(node) {
  if (Array.isArray(node)) return node.map(withDiscriminators);
  if (!isObj(node)) return node;
  const out = {};
  for (const [k, v] of Object.entries(node)) out[k] = withDiscriminators(v);
  if (Array.isArray(out.oneOf))
    for (const tag of ['kind', 'do'])
      if (
        out.oneOf.every(
          (b) =>
            isObj(b) && b.properties?.[tag]?.const !== undefined && (b.required ?? []).includes(tag),
        )
      ) {
        out.discriminator = { propertyName: tag };
        out.type ??= 'object';
        break;
      }
  return out;
}

function loadValidator() {
  const schema = JSON.parse(readFileSync(join(ROOT, SCHEMA_FILE), 'utf8'));
  const ajv = new Ajv2020({ allErrors: true, strict: true, discriminator: true, verbose: true });
  addFormats(ajv);
  return ajv.compile(withDiscriminators(schema));
}

// ---- categories -----------------------------------------------------------------------------------------------------

function readCategories(report) {
  let list;
  try {
    list = JSON.parse(readFileSync(join(ROOT, CATEGORIES_FILE), 'utf8'));
  } catch (e) {
    report.error(null, `cannot be read as JSON: ${e.message}`);
    return [];
  }
  if (!Array.isArray(list)) {
    report.error(null, 'must be a list [ ... ] of categories');
    return [];
  }
  const ids = new Set();
  list.forEach((c, i) => {
    if (!isObj(c)) return report.error([i], 'must be an object { "id", "name", "description" }');
    for (const k of Object.keys(c))
      if (!['id', 'name', 'description'].includes(k)) report.error([i], `"${k}" is not a field of a category`);
    if (typeof c.id !== 'string' || !SLUG_RE.test(c.id) || c.id.length > 40)
      report.error([i, 'id'], 'must be lowercase letters, digits and dashes, at most 40');
    else if (ids.has(c.id)) report.error([i, 'id'], `the id "${c.id}" is used twice`);
    else ids.add(c.id);
    for (const k of ['name', 'description'])
      if (typeof c[k] !== 'string' || !c[k].trim() || /[\u0000-\u001f\u007f]/.test(c[k]))
        report.error([i, k], 'must be one line of text');
  });
  return list.filter((c) => isObj(c) && typeof c.id === 'string');
}

// ---- one template ---------------------------------------------------------------------------------------------------

/** What a later version of the format would bring (checked before the shape, as the app does). */
function newerThings(raw, report) {
  const newer = 'needs a newer version of the app';
  let found = false;
  if (typeof raw.schema === 'number' && raw.schema > 1) {
    report.error(['schema'], `${newer}: it is written in template format ${raw.schema}`);
    return true;
  }
  if (Array.isArray(raw.questions))
    raw.questions.forEach((q, i) => {
      if (isObj(q) && typeof q.kind === 'string' && !QUESTION_KINDS.includes(q.kind)) {
        report.error(['questions', i, 'kind'], `${newer}: "${q.kind}" is a kind of question format v1 does not know`);
        found = true;
      }
    });
  const walk = (n, at) => {
    if (!isObj(n)) return;
    if (typeof n.type === 'string' && !NODE_TYPES.includes(n.type)) {
      report.error([...at, 'type'], `${newer}: "${n.type}" is a kind of item format v1 does not know`);
      found = true;
    }
    if (Array.isArray(n.parts))
      n.parts.forEach((p, i) => {
        if (isObj(p) && typeof p.kind === 'string' && !PART_KINDS.includes(p.kind)) {
          report.error([...at, 'parts', i, 'kind'], `${newer}: "${p.kind}" is a kind of part format v1 does not know`);
          found = true;
        }
      });
    if (Array.isArray(n.children)) n.children.forEach((c, i) => walk(c, [...at, 'children', i]));
  };
  walk(raw.root, ['root']);
  if (Array.isArray(raw.automations))
    raw.automations.forEach((a, i) => {
      if (!isObj(a)) return;
      const kind = isObj(a.when) ? a.when.kind : undefined;
      if (typeof kind === 'string' && !WHEN_KINDS.includes(kind)) {
        report.error(['automations', i, 'when', 'kind'], `${newer}: format v1 does not know "${kind}"`);
        found = true;
      }
      if (Array.isArray(a.then))
        a.then.forEach((s, j) => {
          const d = isObj(s) ? s.do : undefined;
          if (typeof d === 'string' && !ACTION_KINDS.includes(d)) {
            report.error(['automations', i, 'then', j, 'do'], `${newer}: format v1 does not know "${d}"`);
            found = true;
          }
        });
    });
  return found;
}

/** A spreadsheet part's workbook: the mistakes people make writing one (the app checks the whole of it). */
function checkWorkbook(wb, at, report) {
  if (wb.v !== 1) report.error([...at, 'v'], 'must be 1');
  const styles = Array.isArray(wb.styles) ? wb.styles.length : 0;
  if (!styles) report.error([...at, 'styles'], 'must be a list with at least one style ({} is the plain one)');
  if (!Array.isArray(wb.sheets) || !wb.sheets.length) {
    report.error([...at, 'sheets'], 'must be a list with at least one sheet');
    return;
  }
  if (!Number.isInteger(wb.active) || wb.active < 0 || wb.active >= wb.sheets.length)
    report.error([...at, 'active'], 'must be the index of a sheet (0: the first)');
  const ids = new Set();
  const names = new Set();
  wb.sheets.forEach((sh, i) => {
    const sat = [...at, 'sheets', i];
    if (!isObj(sh)) return report.error(sat, 'must be an object');
    if (typeof sh.id !== 'string' || !sh.id || sh.id.length > 64) report.error([...sat, 'id'], 'must be text, 1 to 64 characters');
    else if (ids.has(sh.id)) report.error([...sat, 'id'], `the sheet id "${sh.id}" is used twice`);
    else ids.add(sh.id);
    if (typeof sh.name !== 'string' || !sh.name || sh.name.length > 31 || SHEET_NAME_BAD.test(sh.name))
      report.error([...sat, 'name'], 'must be 1 to 31 characters, without [ ] : * ? / \\');
    else if (names.has(sh.name.toLowerCase())) report.error([...sat, 'name'], `the sheet name "${sh.name}" is used twice`);
    else names.add(sh.name.toLowerCase());
    const d = sh.dims;
    if (!isObj(d) || !Number.isInteger(d.rows) || !Number.isInteger(d.cols) || d.rows < 1 || d.cols < 1)
      report.error([...sat, 'dims'], 'must be { "rows": 1 or more, "cols": 1 or more }');
    if (Array.isArray(sh.images) && sh.images.length)
      report.error([...sat, 'images'], 'pictures are left out of a template: remove them');
    if (!isObj(sh.cells)) return report.error([...sat, 'cells'], 'must be an object of rows: { "0": { "0": {...} } }');
    for (const [r, row] of Object.entries(sh.cells)) {
      if (!/^\d+$/.test(r) || !isObj(row)) {
        report.error([...sat, 'cells', r], 'rows are numbers from "0", each an object of cells');
        continue;
      }
      for (const [c, cell] of Object.entries(row)) {
        const cat = [...sat, 'cells', r, c];
        if (!/^\d+$/.test(c) || !isObj(cell)) {
          report.error(cat, 'cells are numbers from "0", each an object like { "v": 12, "t": "n" }');
          continue;
        }
        if (cell.f !== undefined && (typeof cell.f !== 'string' || !cell.f.startsWith('=')))
          report.error([...cat, 'f'], 'a formula starts with "="');
        if (cell.s !== undefined && !(Number.isInteger(cell.s) && cell.s >= 0 && cell.s < styles))
          report.error([...cat, 's'], `must be the index of a style (0 to ${styles - 1})`);
        if (cell.t !== undefined && !['n', 's', 'b', 'e'].includes(cell.t))
          report.error([...cat, 't'], 'must be "n", "s", "b" or "e"');
      }
    }
  });
}

/** Walks a Document's blocks: each block or inline content with `type` and `props`, and its path. */
function eachBlock(x, path, fn) {
  if (Array.isArray(x)) return x.forEach((y, i) => eachBlock(y, [...path, i], fn));
  if (!isObj(x)) return;
  if (typeof x.type === 'string') fn(x, path);
  for (const [k, v] of Object.entries(x)) if (k !== 'props' && typeof v === 'object' && v) eachBlock(v, [...path, k], fn);
}

/** What only the whole template can say (its shape already checked by the schema). */
function meaning(t, report) {
  /** key → { what: 'list' | 'node' | 'spreadsheet' | 'task', name, at } */
  const keys = new Map();
  /** Where placeholders are filled in (paths as text). */
  const filled = new Set();
  const fill = (path) => filled.add(pathText(path));
  const documents = [];
  const fieldsWarned = new Set();
  let nodes = 0;
  let tasks = 0;
  let deepNodes = false;
  let deepTasks = false;

  const addKey = (k, what, name, at) => {
    if (k === undefined) return;
    const had = keys.get(k);
    if (had) report.error([...at, 'key'], `the key "${k}" is used twice (also at ${pathText(had.at)})`);
    else keys.set(k, { what, name, at });
  };

  const known = (list, extra, name) => {
    const n = fold(name);
    return list.some((x) => fold(x) === n) || extra.includes(n.replace(/\s+/g, '_'));
  };

  const walkTask = (task, at, depth) => {
    tasks++;
    if (depth > LIMITS.taskDepth && !deepTasks) {
      deepTasks = true;
      report.error(at, `subtasks go at most ${LIMITS.taskDepth} levels deep`);
    }
    addKey(task.key, 'task', task.title, at);
    fill([...at, 'title']);
    if (task.notes !== undefined) fill([...at, 'notes']);
    for (const f of ['start', 'due']) {
      const p = relativeProblem(task[f], true);
      if (p) report.error([...at, f], p);
    }
    const p = relativeProblem(task.hide_until, false);
    if (p) report.error([...at, 'hide_until'], p);
    if (task.priority !== undefined && !known(NEW_DATABASE.priority, NEW_DATABASE.priority.map(fold), task.priority))
      report.warn([...at, 'priority'], `a new database has no priority "${task.priority}": it is left out there`);
    if (task.status !== undefined && !known(NEW_DATABASE.status, NEW_DATABASE.statusKeys, task.status))
      report.warn([...at, 'status'], `a new database has no status "${task.status}": it is left out there`);
    if (task.check_state !== undefined && !known(NEW_DATABASE.check_state, ['question'], task.check_state))
      report.warn(
        [...at, 'check_state'],
        `a new database has no check box state "${task.check_state}": it is left out there`,
      );
    for (const [name, value] of Object.entries(task.fields ?? {})) {
      const fat = [...at, 'fields', name];
      if (typeof value === 'string') {
        fill(fat);
        if (ABSOLUTE_VALUE_RE.test(value.trim()))
          report.error(fat, 'dates in a template are relative to the day it is used (+3d), never a fixed day');
      } else if (isObj(value))
        for (const end of ['from', 'to']) {
          const q = relativeProblem(value[end], true);
          if (q) report.error([...fat, end], q);
        }
      if (!NEW_DATABASE.fields.some((f) => fold(f) === fold(name)) && !fieldsWarned.has(fold(name))) {
        fieldsWarned.add(fold(name));
        report.warn(
          fat,
          `a new database has no field "${name}": in a database without a field of this name, the value is left out`,
        );
      }
    }
    (task.subtasks ?? []).forEach((s, i) => walkTask(s, [...at, 'subtasks', i], depth + 1));
  };

  const walkNode = (node, at, depth) => {
    nodes++;
    if (depth > LIMITS.nodeDepth && !deepNodes) {
      deepNodes = true;
      report.error(at, `a template's items go at most ${LIMITS.nodeDepth} levels deep`);
    }
    const what = node.type === 'todo_list' || node.type === 'list' ? 'list' : node.type === 'spreadsheet' ? 'spreadsheet' : 'node';
    addKey(node.key, what, node.name, at);
    fill([...at, 'name']);
    if (node.icon !== undefined && !/^stdl:\d{1,4}$/.test(node.icon))
      report.warn(
        [...at, 'icon'],
        `"${node.icon}" is not one of the app's tree icons (stdl:<number>): an app that does not know it shows the item's kind's icon`,
      );
    const main = MAIN_PART[node.type];
    (node.parts ?? []).forEach((part, i) => {
      const pat = [...at, 'parts', i];
      if (i === 0 && part.kind !== main)
        report.error(
          pat,
          `the first part of a ${node.type} is its main part, a ${main === 'tasks' ? 'task list ("tasks")' : `"${main}"`} part`,
        );
      if (i > 0 && part.kind === 'tasks')
        report.error(pat, 'needs a newer version of the app: format v1 has one task list per item, its main part');
      if (part.kind === 'tasks') part.tasks.forEach((task, j) => walkTask(task, [...pat, 'tasks', j], 0));
      else if (part.kind === 'memo') fill([...pat, 'markdown']);
      else if (part.kind === 'document') {
        if ((part.markdown === undefined) === (part.blocks === undefined))
          report.error(pat, 'a Document part has either "markdown" or "blocks" (one of them)');
        if (part.markdown !== undefined) fill([...pat, 'markdown']);
        if (part.blocks) documents.push({ blocks: part.blocks, at: [...pat, 'blocks'] });
      } else if (part.kind === 'spreadsheet') checkWorkbook(part.workbook, [...pat, 'workbook'], report);
    });
    (node.children ?? []).forEach((c, i) => walkNode(c, [...at, 'children', i], depth + 1));
  };

  walkNode(t.root, ['root'], 0);
  if (nodes > LIMITS.nodes) report.error(null, `a template holds at most ${LIMITS.nodes} items (this one ${nodes})`);
  if (tasks > LIMITS.tasks) report.error(null, `a template holds at most ${LIMITS.tasks} tasks (this one ${tasks})`);

  // ---- questions: their keys, and which ask for a list ----
  const questions = new Map();
  const listQuestions = new Set();
  /** The questions a `@list:<key>` reference uses (a use, as a placeholder is). */
  const usedQuestions = new Set();
  (t.questions ?? []).forEach((q, i) => {
    if (questions.has(q.key)) report.error(['questions', i, 'key'], `the key "${q.key}" is used twice`);
    else questions.set(q.key, i);
    if (q.kind === 'list') {
      listQuestions.add(q.key);
      if (q.default !== undefined)
        report.error(['questions', i, 'default'], 'a list question has no default: the person picks one of their lists');
    }
  });

  // ---- references ----
  const WANT = { task: 'a task', list: 'a To-Do List or a List', spreadsheet: 'a spreadsheet', item: 'an item' };
  /** A `@list:<key>` reference: a list question's list, only where a list may stand. */
  const listAnswer = (k, want, at) => {
    const q = LIST_ANSWER_RE.exec(k)?.[1];
    if (q === undefined) return false;
    usedQuestions.add(q);
    if (!want.includes('list')) report.error(at, `"${k}" is the list a question picks: it cannot stand here, ${WANT[want[0]] ?? 'an item'} does`);
    else if (!listQuestions.has(q))
      report.error(at, `"${k}" names no list question: add a question with the key "${q}" and "kind": "list"`);
    return true;
  };
  const formulaAnswers = (f, at) => {
    for (const q of formulaListAnswers(f)) listAnswer(`@list:${q}`, ['list'], at);
  };
  const ref = (k, want, at, word) => {
    if (typeof k !== 'string') return null;
    if (listAnswer(k, want, at)) return null;
    const is = keys.get(k);
    if (!is) report.error(at, `no item or task of the template has the key "${k}"`);
    else if (!want.includes(is.what)) report.error(at, `"${k}" is not ${WANT[word]}`);
    return is && want.includes(is.what) ? is : null;
  };
  /** A map of spreadsheet names to keys, as Document formulas and value automations keep it. */
  const books = (m, at) => {
    if (!isObj(m)) return report.error(at, 'must be { "spreadsheet name": "spreadsheet key" }');
    for (const [name, k] of Object.entries(m)) {
      const is = ref(k, ['spreadsheet'], [...at, name], 'spreadsheet');
      if (is && is.name !== name)
        report.error(
          [...at, name],
          `"${k}" is named "${is.name}" in this template: name it so here too (its formulas name it [${is.name}])`,
        );
    }
  };
  /** The spreadsheets a formula names (`[Budget sheet]Costs!B7`), not in quoted text. */
  const namedBooks = (f) =>
    [...f.replace(/"(?:[^"]|"")*"/g, '').matchAll(/(?<![A-Za-z0-9_\]])\[([^[\]]+)\]/g)].map((m) => m[1]);

  for (const { blocks, at } of documents)
    eachBlock(blocks, at, (b, bat) => {
      const props = isObj(b.props) ? b.props : {};
      if (b.type === 'text' && typeof b.text === 'string') fill([...bat, 'text']);
      // (a calculation table's text cells, a live task list's and a mention's label: filled in too)
      if (b.type === 'stdlCalc') fill([...bat, 'props', 'cells']);
      if (b.type === 'stdlTasks' || (b.type === 'mention' && (props.kind === 'node' || props.kind === 'item')))
        fill([...bat, 'props', 'label']);
      if (MEDIA_BLOCKS.includes(b.type))
        report.error(bat, `a template leaves out pictures, files, video and audio (this "${b.type}" block): remove it`);
      else if (b.type === 'stdlCalc') {
        let m = {};
        if (props.books !== undefined && props.books !== '') {
          m = jsonIn(props.books);
          if (!isObj(m)) {
            report.error([...bat, 'props', 'books'], 'must be JSON text of { "spreadsheet name": "spreadsheet key" }');
            m = {};
          } else books(m, [...bat, 'props', 'books']);
        }
        for (const f of blockFormulas(b)) formulaAnswers(f, [...bat, 'props', 'cells']);
        const cells = jsonIn(props.cells);
        if (!Array.isArray(cells) || !cells.every((r) => Array.isArray(r) && r.every((c) => typeof c === 'string')))
          report.error([...bat, 'props', 'cells'], 'must be JSON text of rows of cells: [["Total", "=B2+B3"], ...]');
        else
          for (const c of cells.flat())
            if (c.startsWith('='))
              for (const name of namedBooks(c))
                if (!(name in m))
                  report.warn(
                    [...bat, 'props', 'cells'],
                    `the formula ${c} names the spreadsheet [${name}], which "books" does not list`,
                  );
      } else if (b.type === 'stdlTasks') {
        if (typeof props.nodeId === 'string' && props.nodeId) ref(props.nodeId, ['list'], [...bat, 'props', 'nodeId'], 'list');
      } else if (b.type === 'mention') {
        const id = props.id;
        if (props.kind === 'formula') {
          const f = jsonIn(id);
          if (!isObj(f) || typeof f.f !== 'string')
            report.error([...bat, 'props', 'id'], 'must be JSON text of { "f": "=formula", "b": { "name": "key" } }');
          else {
            formulaAnswers(f.f, [...bat, 'props', 'id']);
            if (f.b !== undefined) books(f.b, [...bat, 'props', 'id', 'b']);
            for (const name of namedBooks(f.f))
              if (!isObj(f.b) || !(name in f.b))
                report.warn([...bat, 'props', 'id'], `the formula ${f.f} names the spreadsheet [${name}], which "b" does not list`);
          }
        } else if (props.kind === 'cell' && typeof id === 'string')
          ref(id.split('#')[0], ['spreadsheet'], [...bat, 'props', 'id'], 'spreadsheet');
        else if (props.kind === 'item') ref(id, ['task'], [...bat, 'props', 'id'], 'task');
        else if (props.kind === 'node') ref(id, ['list', 'node', 'spreadsheet'], [...bat, 'props', 'id'], 'item');
      }
    });

  // ---- automations ----
  (t.automations ?? []).forEach((a, i) => {
    const at = ['automations', i];
    fill([...at, 'name']);
    const w = a.when;
    const wat = [...at, 'when'];
    if (w.kind === 'task' || w.kind === 'date') {
      (w.lists ?? []).forEach((k, j) => ref(k, ['list'], [...wat, 'lists', j], 'list'));
      (w.tasks ?? []).forEach((k, j) => ref(k, ['task'], [...wat, 'tasks', j], 'task'));
    } else if (w.kind === 'count') ref(w.list, ['list'], [...wat, 'list'], 'list');
    else if (w.kind === 'value') {
      formulaAnswers(w.formula, [...wat, 'formula']);
      if (w.books) books(w.books, [...wat, 'books']);
      if (w.cell) ref(w.cell.node_id, ['spreadsheet'], [...wat, 'cell', 'node_id'], 'spreadsheet');
    }
    a.then.forEach((s, j) => {
      const sat = [...at, 'then', j];
      if (s.do === 'ask_agent')
        return report.error(sat, 'an automation of a template cannot ask an AI agent (agents belong to one database)');
      if (s.do === 'create_task') {
        ref(s.list, ['list'], [...sat, 'list'], 'list');
        fill([...sat, 'title']);
        if (s.notes !== undefined) fill([...sat, 'notes']);
        if (s.priority !== undefined && !known(NEW_DATABASE.priority, NEW_DATABASE.priority.map(fold), s.priority))
          report.warn([...sat, 'priority'], `a new database has no priority "${s.priority}"`);
        if (s.status !== undefined && !known(NEW_DATABASE.status, NEW_DATABASE.statusKeys, s.status))
          report.warn([...sat, 'status'], `a new database has no status "${s.status}"`);
      }
      if (s.do === 'update_task' && s.moveTo !== undefined) ref(s.moveTo, ['list'], [...sat, 'moveTo'], 'list');
      if (s.do === 'comment') {
        if (s.list !== undefined) ref(s.list, ['list'], [...sat, 'list'], 'list');
        fill([...sat, 'text']);
      }
      if (s.do === 'notify') fill([...sat, 'text']);
      for (const f of ['due', 'start'])
        if (typeof s[f] === 'string' && /^\d{4}-/.test(s[f]))
          report.error(
            [...sat, f],
            'an automation of a template takes dates relative to the day it runs (+0d, +1d), never a fixed day',
          );
    });
  });

  // ---- placeholders ----
  eachString(t, [], (s, path) => {
    const strict = new Set();
    for (const m of s.matchAll(PLACEHOLDER_RE)) {
      strict.add(m[0]);
      usedQuestions.add(m[1]);
      if (!questions.has(m[1]))
        report.error(path, `the placeholder ${m[0]} has no question: add one with the key "${m[1]}" to "questions"`);
      else if (!filled.has(pathText(path)))
        report.warn(path, `placeholders are not filled in here: ${m[0]} stays as it is written`);
    }
    for (const m of s.matchAll(LOOSE_PLACEHOLDER_RE))
      if (!strict.has(m[0]))
        report.warn(
          path,
          `${m[0]} looks like a placeholder but is not one: a placeholder is {{key}}, its key in lowercase letters, digits and "_"`,
        );
  });
  for (const [k, i] of questions)
    if (!usedQuestions.has(k))
      report.warn(
        ['questions', i],
        listQuestions.has(k) ? `nothing of the template uses @list:${k} or {{${k}}}` : `no text of the template uses {{${k}}}`,
      );

  return { nodes, tasks, needs: needsOf(t, documents) };
}

/**
 * What of Swift To-Do List Pro and Team a template needs (the app's own check is the same): "formulas" (a Document's
 * calculation tables, formulas and live cell values), "live-data" (live data functions in any formula: a Document's,
 * a spreadsheet cell's, a value automation's), "automations".
 */
function needsOf(t, documents) {
  let formulas = false;
  let live = false;
  const formula = (f) => {
    if (typeof f === 'string' && LIVE_CALL_RE.test(f)) live = true;
  };
  for (const { blocks, at } of documents)
    eachBlock(blocks, at, (b) => {
      const props = isObj(b.props) ? b.props : {};
      if (b.type === 'stdlCalc' || (b.type === 'mention' && (props.kind === 'formula' || props.kind === 'cell')))
        formulas = true;
      blockFormulas(b).forEach(formula);
    });
  const walk = (node) => {
    for (const p of node.parts ?? [])
      if (p.kind === 'spreadsheet' && Array.isArray(p.workbook?.sheets))
        for (const sh of p.workbook.sheets)
          for (const row of Object.values(isObj(sh?.cells) ? sh.cells : {}))
            for (const c of Object.values(isObj(row) ? row : {})) if (isObj(c)) formula(c.f);
    (node.children ?? []).forEach(walk);
  };
  walk(t.root);
  for (const a of t.automations ?? []) if (a.when?.kind === 'value') formula(a.when.formula);
  const out = [];
  if (formulas) out.push('formulas');
  if (live) out.push('live-data');
  if (t.automations?.length) out.push('automations');
  return out;
}

/** A PNG's width and height from its header (IHDR), or a problem. */
function pngSize(bytes) {
  if (bytes.length < 24 || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) return { problem: 'is not a PNG picture' };
  if (bytes.toString('latin1', 12, 16) !== 'IHDR') return { problem: 'is not a whole PNG picture (no IHDR header)' };
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function checkTemplate(id, validate, categoryIds) {
  const dir = join(ROOT, TEMPLATES_DIR, id);
  const rel = `${TEMPLATES_DIR}/${id}/${TEMPLATE_FILE}`;
  const report = new Report(rel);
  const entry = { id, report, template: null, bytes: null, counts: null, preview: null };

  // the folder: template.json and an optional preview.png
  const files = readdirSync(dir).filter((f) => !SYSTEM_FILES.has(f));
  for (const f of files)
    if (f !== TEMPLATE_FILE && f !== PREVIEW.file)
      report.error(
        null,
        `${TEMPLATES_DIR}/${id}/${f}: only ${TEMPLATE_FILE} and ${PREVIEW.file} belong in a template's folder`,
      );
  if (!files.includes(TEMPLATE_FILE)) {
    report.error(null, `${TEMPLATE_FILE} is missing`);
    return entry;
  }
  if (!SLUG_RE.test(id) || id.length > 64)
    report.error(null, `the folder's name "${id}" must be a template id: lowercase letters, digits and dashes`);

  const bytes = readFileSync(join(dir, TEMPLATE_FILE));
  entry.bytes = bytes;
  if (bytes.length > LIMITS.bytes) {
    report.error(null, `a template is at most ${LIMITS.bytes / 1_000_000} MB (this one ${bytes.length} bytes)`);
    return entry;
  }
  let raw;
  try {
    raw = JSON.parse(bytes.toString('utf8'));
  } catch (e) {
    report.error(null, `is not JSON: ${e.message}`);
    return entry;
  }
  if (jsonDepth(raw, LIMITS.jsonDepth) > LIMITS.jsonDepth) {
    report.error(null, `is nested too deeply (at most ${LIMITS.jsonDepth} levels of objects and lists)`);
    return entry;
  }
  if (!isObj(raw) || raw.format !== 'stdl-template') {
    report.error(['format'], 'must be "stdl-template": this is not a Swift To-Do List template');
    return entry;
  }

  // links and e-mail addresses, wherever they are: for the reviewers
  eachString(raw, [], (s, path) => {
    const urls = [...s.matchAll(URL_RE)].map((m) => m[0].replace(/[.,;:!?]+$/, ''));
    for (const u of urls) report.link(path, u);
    for (const m of s.matchAll(EMAIL_RE))
      if (!urls.some((u) => u.includes(m[0])))
        report.warn(path, `an e-mail address: ${m[0]} (no personal data in a public template)`);
  });

  if (newerThings(raw, report)) return entry;
  const shaped = validate(raw);
  if (!shaped) for (const line of schemaErrors(validate.errors ?? [])) report.errors.push(line);

  // the catalog's own rules (each where the schema found its field well formed)
  if (typeof raw.id === 'string' && raw.id !== id)
    report.error(['id'], `must be the folder's name, "${id}" (or rename the folder to "${raw.id}")`);
  if (typeof raw.category === 'string' && !categoryIds.has(raw.category))
    report.error(
      ['category'],
      `"${raw.category}" is not a category of ${CATEGORIES_FILE} (${[...categoryIds].join(', ')}); suggest a new one in the pull request`,
    );
  if (typeof raw.license === 'string' && raw.license !== LICENSE)
    report.error(['license'], `templates of this catalog are ${LICENSE}`);
  if (
    typeof raw.minAppVersion === 'string' &&
    /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(raw.minAppVersion) &&
    compareVersions(raw.minAppVersion, FIRST_APP_VERSION) < 0
  )
    report.error(['minAppVersion'], `templates came with app version ${FIRST_APP_VERSION}: use ${FIRST_APP_VERSION} or later`);

  // the preview picture
  const hasPreview = files.includes(PREVIEW.file);
  if (raw.preview !== undefined && raw.preview !== PREVIEW.file)
    report.error(['preview'], `the catalog's preview is a PNG named "${PREVIEW.file}"`);
  else if (raw.preview !== undefined && !hasPreview)
    report.error(['preview'], `${TEMPLATES_DIR}/${id}/${PREVIEW.file} is missing`);
  else if (raw.preview === undefined && hasPreview)
    report.error(null, `${TEMPLATES_DIR}/${id}/${PREVIEW.file} is there: add "preview": "${PREVIEW.file}" to the template`);
  if (hasPreview) {
    const png = readFileSync(join(dir, PREVIEW.file));
    const size = pngSize(png);
    const where = `${TEMPLATES_DIR}/${id}/${PREVIEW.file}`;
    if (size.problem) report.error(null, `${where} ${size.problem}`);
    else if (size.width !== PREVIEW.width || size.height !== PREVIEW.height)
      report.error(null, `${where} is ${size.width} × ${size.height} pixels: it must be ${PREVIEW.width} × ${PREVIEW.height}`);
    if (png.length > PREVIEW.bytes)
      report.error(null, `${where} is ${png.length} bytes: it must be at most ${PREVIEW.bytes} (300 KB)`);
    entry.preview = `${TEMPLATES_DIR}/${id}/${PREVIEW.file}`;
  }

  if (!shaped) return entry;
  entry.counts = meaning(raw, report);
  entry.template = raw;
  const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
  report.summary = [
    n(entry.counts.nodes, 'item'),
    n(entry.counts.tasks, 'task'),
    n(raw.automations?.length ?? 0, 'automation'),
    n(raw.questions?.length ?? 0, 'question'),
    entry.counts.needs.length ? `Pro and Team (${entry.counts.needs.join(', ')})` : 'every edition',
  ].join(', ');
  return entry;
}

// ---- the catalog ----------------------------------------------------------------------------------------------------

function catalogOf(entries, categories) {
  const templates = entries
    .map(({ template: t, bytes, counts, preview, id }) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      category: t.category,
      tags: t.tags,
      author: t.author,
      version: t.version,
      license: t.license,
      minAppVersion: t.minAppVersion,
      type: t.root.type,
      items: counts.nodes,
      tasks: counts.tasks,
      hasAutomations: (t.automations?.length ?? 0) > 0,
      hasQuestions: (t.questions?.length ?? 0) > 0,
      needs: counts.needs,
      edition: counts.needs.length ? 'pro' : 'free',
      file: `${TEMPLATES_DIR}/${id}/${TEMPLATE_FILE}`,
      size: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      preview,
    }))
    .sort((a, b) => {
      const x = a.name.toLowerCase();
      const y = b.name.toLowerCase();
      return x < y ? -1 : x > y ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
  return {
    format: 'stdl-template-catalog',
    schema: 1,
    generated: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    categories: categories.map((c) => ({ id: c.id, name: c.name, description: c.description })),
    templates,
  };
}

/** Writes catalog.json when anything but `generated` changed; true when it wrote. */
function writeCatalog(catalog) {
  const file = join(ROOT, CATALOG_FILE);
  const without = (c) => JSON.stringify({ ...c, generated: undefined });
  if (existsSync(file)) {
    try {
      if (without(JSON.parse(readFileSync(file, 'utf8'))) === without(catalog)) return false;
    } catch {
      // (not JSON: written again)
    }
  }
  writeFileSync(file, `${JSON.stringify(catalog, null, 2)}\n`);
  return true;
}

// ---- main -----------------------------------------------------------------------------------------------------------

const ANNOTATE = process.env.GITHUB_ACTIONS === 'true';
const esc = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');

function print(report) {
  console.log(report.file);
  if (!report.errors.length) console.log(`  ok${report.summary ? `: ${report.summary}` : ''}`);
  for (const e of report.errors) {
    console.log(`  error: ${e}`);
    if (ANNOTATE) console.log(`::error file=${report.file}::${esc(e)}`);
  }
  for (const w of report.warnings) {
    console.log(`  warning: ${w}`);
    if (ANNOTATE) console.log(`::warning file=${report.file}::${esc(w)}`);
  }
  for (const l of report.links) {
    console.log(`  link: ${l}`);
    if (ANNOTATE) console.log(`::warning file=${report.file},title=Link to review::${esc(l)}`);
  }
  console.log('');
}

function main() {
  const catalogMode = process.argv.includes('--catalog');
  const categoriesReport = new Report(CATEGORIES_FILE);
  const categories = readCategories(categoriesReport);
  const categoryIds = new Set(categories.map((c) => c.id));
  const validate = loadValidator();

  const folder = join(ROOT, TEMPLATES_DIR);
  const loose = new Report(`${TEMPLATES_DIR}/`);
  const ids = [];
  if (existsSync(folder))
    for (const f of readdirSync(folder).sort()) {
      if (SYSTEM_FILES.has(f)) continue;
      if (statSync(join(folder, f)).isDirectory()) ids.push(f);
      else loose.error(null, `${TEMPLATES_DIR}/${f}: only template folders belong here (templates/<id>/${TEMPLATE_FILE})`);
    }

  console.log(`Checking ${ids.length} template${ids.length === 1 ? '' : 's'} against ${SCHEMA_FILE}\n`);
  const entries = ids.map((id) => checkTemplate(id, validate, categoryIds));
  const reports = [categoriesReport, ...(loose.errors.length ? [loose] : []), ...entries.map((e) => e.report)];
  for (const r of reports) print(r);

  const errors = reports.reduce((n, r) => n + r.errors.length, 0);
  const warnings = reports.reduce((n, r) => n + r.warnings.length, 0);
  const links = reports.reduce((n, r) => n + r.links.length, 0);
  const bad = entries.filter((e) => e.report.errors.length).length;
  console.log(
    `${entries.length - bad} template${entries.length - bad === 1 ? '' : 's'} ok, ${bad} with errors; ` +
      `${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'}, ` +
      `${links} link${links === 1 ? '' : 's'} to review.`,
  );
  if (errors) {
    if (catalogMode) console.log(`${CATALOG_FILE} was not written: fix the errors first.`);
    process.exitCode = 1;
    return;
  }
  if (catalogMode) {
    const wrote = writeCatalog(catalogOf(entries, categories));
    console.log(wrote ? `Wrote ${CATALOG_FILE}.` : `${CATALOG_FILE} is up to date.`);
  }
}

main();
