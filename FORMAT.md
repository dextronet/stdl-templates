# The template format, v1

A template is one JSON file, `template.json` (a [whole database](#a-whole-database): `database.json`). It holds one tree item (a To-Do List, a List, a memo, a Document, a spreadsheet or a Mini App) with everything in it: its tasks, its text, its sub-items to any depth, and the automations that work on them. The app makes all of it again, in the user's database, when they use the template.

The exact rules are in the JSON Schema, [`schema/stdl-template.schema.json`](schema/stdl-template.schema.json). This page explains them for people who write or edit templates. The easiest way to make a template is in the app (see [CONTRIBUTING.md](CONTRIBUTING.md)). You can also write the file by hand, or fix one, with this page.

- [A small example](#a-small-example)
- [The top level](#the-top-level)
- [A whole database](#a-whole-database)
- [Items](#items)
- [Parts](#parts)
- [Tasks](#tasks)
- [Priorities, statuses and fields: matched by name](#priorities-statuses-and-fields-matched-by-name)
- [Relative dates](#relative-dates)
- [Questions and placeholders](#questions-and-placeholders)
- [A question that picks a list](#a-question-that-picks-a-list)
- [Keys and references](#keys-and-references)
- [Documents](#documents)
- [Spreadsheets](#spreadsheets)
- [Mini Apps](#mini-apps)
- [Automations](#automations)
- [Limits](#limits)
- [What v1 does not keep](#what-v1-does-not-keep)
- ["Needs a newer version of the app"](#needs-a-newer-version-of-the-app)
- [Versions](#versions)
- [Text is data](#text-is-data)
- [Pro and Team](#pro-and-team)
- [The catalog's own rules](#the-catalogs-own-rules)

## A small example

```json
{
  "format": "stdl-template",
  "schema": 1,
  "id": "packing-basics",
  "name": "Packing basics",
  "description": "A short packing list to check off as you pack.",
  "category": "travel",
  "tags": ["packing"],
  "author": "Your name",
  "version": "1.0.0",
  "license": "CC-BY-4.0",
  "minAppVersion": "12.0.0",
  "root": {
    "type": "todo_list",
    "name": "Packing",
    "parts": [
      {
        "kind": "tasks",
        "tasks": [
          { "title": "Passport", "due": "+3d", "priority": "High" },
          { "title": "Phone charger" }
        ]
      }
    ]
  }
}
```

The templates in [`templates/`](templates/) are larger examples: a folder with a plan, a memo, a Document and a spreadsheet (`client-project`), a To-Do List with notes and a memo beside its tasks (`weekly-review`), a folder with two To-Do Lists and a Document written in Markdown (`trip-planning`), Documents of formulas and live data (`portfolio-tracker`, `budget`), and Documents that follow a list the user picks (`project-numbers`, `hours-and-invoices`).

Two kinds of text appear below:

- **One line**: no line breaks, tabs or other control characters (names, titles, labels).
- **Text**: line breaks and tabs are fine, other control characters are not (descriptions, notes, Markdown).

## The top level

| Field | Required | What it is |
| --- | --- | --- |
| `format` | yes | Always `"stdl-template"`. |
| `schema` | yes | The format's version: `1`. |
| `id` | yes | The template's id: lowercase letters, digits and dashes, at most 64 characters (`client-project`). |
| `name` | yes | Its name, one line, at most 200 characters. |
| `description` | yes | What it makes and who it is for: text, at most 2,000 characters. |
| `category` | yes | A category id from [`categories.json`](categories.json). |
| `tags` | yes | Up to 20 words for search in the catalog (lowercase letters, digits and dashes, at most 40 each). May be `[]`. These are not the tags of tasks. |
| `author` | yes | Who made it, one line, at most 200 characters. |
| `version` | yes | The template's own version, like `1.0.0`. Raise it when you change the template. |
| `license` | yes | An SPDX license id. In this catalog: `CC-BY-4.0`. |
| `minAppVersion` | yes | The oldest app version that makes it whole, like `12.0.0`. The app writes it for you: see [Versions](#versions). |
| `preview` | no | The file name of a picture beside the template (`.png`, `.jpg`, `.jpeg` or `.webp`). In this catalog: `preview.png`. |
| `questions` | no | Up to 10 [questions](#questions-and-placeholders) asked before the template is used. |
| `database` | no | Makes the file a [whole database](#a-whole-database). Needs app version `12.0.2`. |
| `root` | yes | The top [item](#items). |
| `automations` | no | Up to 50 [automations](#automations). |

No other fields are allowed, at the top or anywhere else.

## A whole database

A file with a `database` section is a whole database. **New Database…** makes a new database of it: everything inside the `root` goes to the top of the new database's tree, and the root itself is left out. **Add to This Database** makes the root as a folder in the open database, with everything in it and with its custom fields.

```json
"database": {
  "start": "pipeline",
  "fields": [
    { "name": "Client", "type": "text", "description": "Who the work is for" },
    { "name": "Stage", "type": "select", "options": [{ "name": "Offer", "color": "#1976D2" }, { "name": "Won" }] }
  ],
  "priorities": [
    { "name": "Urgent", "color": "#D32F2F" }, { "name": "High", "color": "#F57C00" },
    { "name": "Normal" }, { "name": "Low" }, { "name": "Someday" }
  ],
  "filters": [{ "name": "Urgent only", "priority": "Urgent" }]
},
"root": { "type": "list", "name": "Freelancer", "children": [ … ] }
```

| Field | Required | What it is |
| --- | --- | --- |
| `start` | no | The [key](#keys-and-references) of the item a new database opens with. Without it: the first one. |
| `fields` | no | The custom fields its tasks use, in their order: up to 30, each with a `name` of its own, a `type`, an optional `description` and, for a field with choices, up to 100 `options` with a `name` and an optional `color`. |
| `priorities` | no | The five priorities by name, the highest first, each with an optional `color`. All five or none. Without it: Highest, High, Medium, Low, Lowest. |
| `filters` | no | Up to 20 saved filters: each shows the tasks of one `priority`. |

The types of fields: `text`, `long_text`, `number`, `percent`, `currency`, `rating`, `checkbox`, `email`, `phone`, `url`, `date`, `datetime`, `date_range`, `duration`, `select`, `multi_select`, `tags` and `location`. Colors are written `#RRGGBB`.

- The `root` is a folder: a `list` without `parts` and without a `key`, with at least one item in `children`.
- Every new database has a To-Do List **Inbox**. A To-Do List named `Inbox` right under the root becomes that one, with its tasks.
- `start`, `priorities` and `filters` are for a new database only. In **Add to This Database**, priorities are [matched by name](#priorities-statuses-and-fields-matched-by-name), as in any template.
- A database can ask questions, but not for [one of the user's lists](#a-question-that-picks-a-list): a new database has none yet.
- `database` may be empty (`{}`), when the tasks need nothing of their own.

## Items

`root` is an item, and each item may have `children`, which are items too.

| Field | Required | What it is |
| --- | --- | --- |
| `type` | yes | `todo_list`, `list`, `memo`, `document`, `spreadsheet` or `mini_app` (below). |
| `name` | yes | One line, 1 to 255 characters. |
| `key` | no | A name for the item inside the template, for [references](#keys-and-references). |
| `icon` | no | One of the app's tree icons, `stdl:<number>` (`stdl:0` is the folder). Without one, the item gets the folder icon. |
| `color` | no | A color like `#2B8A3E`. |
| `options` | no | `{ "show_numbers": true }` shows row numbers; `{ "task_order": "manual" }` keeps the tasks in the order given (`"sorted"`: by the list's sort). |
| `parts` | no | Its [parts](#parts), up to 20. |
| `children` | no | Its sub-items. |

The item types:

| `type` | In the app | Its main part |
| --- | --- | --- |
| `todo_list` | A To-Do List: tasks with check boxes. | `tasks` |
| `list` | A List: tasks without check boxes. A List that holds other items is a folder. | `tasks` |
| `memo` | A memo. | `memo` |
| `document` | A Document. | `document` |
| `spreadsheet` | A spreadsheet. | `spreadsheet` |
| `mini_app` | A [Mini App](#mini-apps): a page that works with the template's lists. | `page` |

To find an icon's number, give an item the icon in the app, export it as a template, and look at its `icon`. A few: `stdl:0` folder, `stdl:6` folder with a briefcase, `stdl:12` folder with a globe, `stdl:50` notepad, `stdl:266` map, `stdl:1005` spreadsheet, `stdl:1006` checklist, `stdl:1016` this week, `stdl:1194` Gantt chart, `stdl:1199` budget, `stdl:1274` suitcase.

## Parts

An item's `parts` are what it holds. The first part is its **main part**, of the kind its type gives (the table above). More parts after it are memos, Documents or spreadsheets shown beside the main part, such as a memo beside a To-Do List's tasks. An item has at most one task list, its main part. A Mini App has one part, its page.

A folder (a List with children and no tasks) needs no `parts`, and an empty memo needs none either.

| `kind` | Fields |
| --- | --- |
| `tasks` | `tasks`: a list of [tasks](#tasks). |
| `memo` | `markdown`: the memo's text in Markdown. |
| `document` | Either `markdown` (the Document as Markdown) or `blocks` (the Document's blocks): one of the two. See [Documents](#documents). |
| `spreadsheet` | `workbook`: the spreadsheet. See [Spreadsheets](#spreadsheets). |
| `page` | `html`: the page, and `lists`: what it may do with the template's lists. See [Mini Apps](#mini-apps). |

## Tasks

| Field | Required | What it is |
| --- | --- | --- |
| `title` | yes | One line, at most 2,000 characters. |
| `key` | no | A name for the task inside the template, for [references](#keys-and-references). |
| `notes` | no | The task's notes in Markdown: headings, lists, check lists, tables, links. At most 100,000 characters. |
| `priority` | no | A priority by name, such as `High`. |
| `status` | no | A status by name, such as `Waiting`. |
| `check_state` | no | A check box state by name, such as `Question`. |
| `start` | no | The start date, [relative](#relative-dates): `+0d`, `+2d 09:00`. |
| `due` | no | The due date, relative. |
| `hide_until` | no | Hidden until this day, relative, without a time: `+7d`. |
| `estimate_minutes` | no | The time estimate in minutes, 0 to 1,000,000. |
| `percent` | no | % Done, 0 to 100. The status Done sets 100 by itself. Needs app version `12.0.1`. |
| `fields` | no | Other fields by name: `{ "Type": "Call" }`. Up to 50. |
| `repeat` | no | How often it [repeats](#tasks-that-repeat). Needs app version `12.0.2`. |
| `subtask_order` | no | `"manual"`: the subtasks stay in the order given; `"sorted"`: by the list's sort. |
| `subtasks` | no | Its subtasks, which are tasks too. |

A task without `priority` or `status` gets the database's defaults. Saving an item as a template keeps no done state and no assignees (see [What v1 does not keep](#what-v1-does-not-keep)).

### Tasks that repeat

`repeat` makes a task come back after it is done:

| Field | Required | What it is |
| --- | --- | --- |
| `every` | yes | `"day"`, `"week"` or `"month"`. |
| `interval` | no | Every so many days, weeks or months, 1 to 365. Without it: 1. |
| `weekdays` | no | Only with `"week"`: the days, `1` for Monday to `7` for Sunday. |
| `day` | no | Only with `"month"`: the day of the month, 1 to 31. |
| `time` | no | The time of day it is due, like `09:00`. |

`{ "every": "week", "weekdays": [1, 4] }` is every Monday and Thursday; `{ "every": "month", "day": 1 }` is the first of every month. Leave `due` out: the task is due the first time it comes round, counted from the day the template is used.

## Priorities, statuses and fields: matched by name

A template names priorities, statuses, check box states, fields and their choices by **name**, never by an id, because each database has its own. When the template is used, the app looks each name up in the user's database. Case and accents don't matter, and a choice's key works too (`High`, `high`, `In Progress`, `in_progress`).

**Anything the database does not have is left out**, and the app tells the user what was left out. The rest of the template is made as usual.

A new database has:

- **Priorities**: Highest, High, Medium, Low, Lowest.
- **Statuses**: Created, In progress, Waiting, On hold, Canceled, Done, Question, Blocked.
- **Check box states**: Question.
- **Fields a template can set**: Type (Call, Email, Meeting, Errand) and Context (Home, Office, Phone, Computer).

People change these, so a template that sticks to them works best. A custom field (`Budget`, `Client`) is set only in databases that have a field of that name.

`fields` takes a field's name (or its key) and a value:

| Value | For |
| --- | --- |
| Text | A text field, or a choice field (the choice's name). |
| A number | A number field. |
| `true` or `false` | A yes/no field. |
| A list of names, `["urgent", "client"]` | A multiple-choice field, or a tags field (the tags' names). |
| A relative date, `"+7d"` or `"+7d 14:00"` | A date field. The time is kept where the field has times. |
| `{ "from": "+0d", "to": "+7d" }` | A date range field. |

`fields` cannot set people fields, Assigned To, the check box state (use `check_state`) or a project's task key. A value that the field cannot hold is left out. Tags and choices that the database does not have are left out too, so use them sparingly.

## Relative dates

A template never holds a fixed day: dates count from **the day the template is used**, in the user's own time zone.

- `+3d`: three days later. `-1d`: the day before. `+0d`: that day.
- `+0d 09:00`: that day at 9:00 in the morning (24-hour time). A time is allowed on `start`, `due`, and in date fields.
- `hide_until` takes a day only: `+7d`.
- At most 3,660 days either way.

A fixed date like `2026-12-24` is refused, in a task's dates and as the whole value of a field. A text that only starts with a date, like `"2026-12-24 was a good day"`, is just text.

Say in the description that the dates count from the day the template is used, so people know to move them when they need to.

## Questions and placeholders

A template may ask up to 10 questions before it is used, and put the answers into its text with **placeholders**: `{{client}}` is replaced with the answer to the question whose key is `client`.

```json
"questions": [
  {
    "key": "client",
    "label": "Client's name",
    "default": "New client",
    "help": "Used in the folder's name and the tasks."
  }
]
```

| Field | Required | What it is |
| --- | --- | --- |
| `key` | yes | A lowercase letter, then lowercase letters, digits and `_`, at most 40 characters (`client_name`). |
| `label` | yes | The question, one line, at most 200 characters. |
| `kind` | no | `"text"` (the default: the user types the answer) or `"list"` (the user picks one of their lists: [below](#a-question-that-picks-a-list)). |
| `default` | no | The answer when the user gives none. Text, at most 2,000 characters. A list question has none. |
| `help` | no | A hint under the question, one line, at most 400 characters. |

Placeholders are filled in:

- items' names;
- tasks' titles and notes, and the text values of their `fields`;
- memos, and Documents (their Markdown, or the text of their blocks, the text cells of their calculation tables, and the labels of their live task lists and mentions);
- automations' names, the titles and notes of the tasks they create, and the text of their comments and notices.

They are not filled in anywhere else: not in the template's own name and description, the questions, spreadsheets, formulas, or a Mini App's page.

`{{ client }}`, with spaces, works too. In Markdown (notes, memos, Documents), an answer is put in as plain text: its Markdown characters show as written, and line breaks become spaces. An unanswered question without a default leaves the placeholder empty. An answer that itself holds `{{...}}` is not filled again. If an item's name ends up empty, it gets the template's name.

A placeholder whose key no question has stays in the text as written. The catalog's check refuses it.

## A question that picks a list

A question with `"kind": "list"` asks the user to pick one of their own lists that hold tasks (a To-Do List or a List), such as the project whose numbers a Document should show. It has no `default`.

```json
"questions": [
  { "key": "project", "label": "Which list", "kind": "list", "help": "The numbers follow this list's tasks." }
]
```

The list the user picks stands in for `@list:<key>` (here `@list:project`) in these places:

| Where | How |
| --- | --- |
| Automations: `lists`, `list`, `moveTo` | `"list": "@list:project"`, where a list's key may stand. |
| A Document's live task list | `"nodeId": "@list:project"` in an `stdlTasks` block. |
| A Document's mention of an item | `"id": "@list:project"` in a mention of `"kind": "node"`. |
| Formulas | A text argument that is exactly `"@list:project"`: `=TASKS("@list:project","overdue")`, `=TIMESPENT("@list:project","month")`, in a Document's calculation tables and formulas and in a `value` automation's `formula`. |

When the template is used, each `@list:project` becomes the picked list's id, so the formulas and automations keep finding the list when it is renamed. Its placeholder, `{{project}}`, is the list's name: `"{{project}}: numbers"` becomes `"Website: numbers"`.

A `@list:` reference must name a question of `"kind": "list"`; the app and the catalog's check refuse any other. It cannot stand where a task or a spreadsheet is expected.

Templates that use list questions need app version `12.0.0` or later, like everything on this page.

## Keys and references

A **key** names an item or a task inside the template, so that other parts of the template can point at it. A key is 1 to 64 lowercase letters, digits, `-` and `_`, and starts with a letter or a digit (`plan`, `budget-sheet`, `kickoff`). Each key is used once in the whole template: items and tasks share them.

When the template is used, every key becomes the id of the new item or task, so the references point at what was just made. These refer to keys:

| What | Refers to |
| --- | --- |
| Automations: `lists`, `list`, `moveTo` | To-Do Lists and Lists (or `@list:<key>`, [the list a question picks](#a-question-that-picks-a-list)) |
| Automations: `tasks` | Tasks |
| Automations: `books`, `cell.node_id` | Spreadsheets |
| A Document's calculation table (`books`) and formula (`b`) | Spreadsheets |
| A Document's live cell value | A spreadsheet |
| A Document's live task list (`nodeId`) | A To-Do List or a List (or `@list:<key>`) |
| A Document's mention of an item (`node`) | Any item (or `@list:<key>`) |
| A Document's mention of a task (`item`) | A task |
| A Mini App's lists (`list`) | To-Do Lists and Lists of the template (never `@list:<key>`) |

An automation that names a key no item or task has is refused. A Document's reference to a key that nothing has is left out (a mention becomes its label as plain text). The catalog's check refuses both.

## Documents

A Document part has either `markdown` or `blocks`.

**`markdown`** is the simple way: the app reads it like a memo's Markdown (headings, lists, check lists, tables, links) and makes the Document's blocks from it. Use it for Documents of text.

**`blocks`** keeps everything a Document can hold, including STDL's own blocks: calculation tables, formulas, live values and live task lists. The blocks are the Document editor's JSON (BlockNote's). Each block has a `type`, and optionally `props`, `content` (its text) and `children`:

```json
{ "type": "heading", "props": { "level": 2 }, "content": [{ "type": "text", "text": "Notes" }] }
```

Text runs are `{ "type": "text", "text": "...", "styles": { "bold": true } }` (`styles` is optional). Links are `{ "type": "link", "href": "https://...", "content": "..." }`. The common block types are `paragraph`, `heading` (with its `level`), `bulletListItem`, `numberedListItem`, `checkListItem` and `table`. The app checks every block before it makes anything, and refuses a Document it cannot read.

STDL's own blocks and inline content:

- **A calculation table**, `stdlCalc`. Its `props` are text that holds JSON:
  - `cells`: the rows of cells, each cell a text, a number or a formula: `"[[\"Total\",\"=B2+B3\"]]"`.
  - `books`: the spreadsheets its formulas read, by name to key: `"{\"Budget sheet\":\"budget-sheet\"}"`. Empty (`""`) when it reads none.
  - `shown`: what each cell showed. Leave it `""`: the app calculates it.
- **A formula**, an inline `mention` with `"kind": "formula"`. Its `id` is JSON text of `{ "f": "=formula", "b": { "Budget sheet": "budget-sheet" } }`, and its `label` is its last result (leave it `""`).
- **A live task list**, `stdlTasks`: the open tasks of a list, with `props` `{ "nodeId": "<list key>", "label": "<the list's name>" }`.
- **A mention** of an item or a task, an inline `mention` with `"kind": "node"` or `"item"`, the key as its `id`, and the name as its `label`.
- **A live cell value**, an inline `mention` with `"kind": "cell"`. Its `id` starts with the spreadsheet's key: `<key>#<sheet id>#<cell>#<name id>`. Make this one in the app and export it.

A formula names a spreadsheet as `[Spreadsheet name]`, before the sheet and the cell: `=[Budget sheet]Costs!B7`. Its name in `books` (or `b`) must be the spreadsheet item's `name` in the template. When the template is used, each spreadsheet gets a name that no other spreadsheet in the database has (`Budget sheet 2` when there is already a `Budget sheet`), and the formulas, `books` and automations follow it.

Writing these by hand is fiddly: JSON inside JSON text needs its quotes escaped twice. Make them in the app and export, or copy them from [`templates/client-project/template.json`](templates/client-project/template.json).

Pictures, files, video and audio are left out of Documents in v1.

## Spreadsheets

A spreadsheet part's `workbook` is the app's spreadsheet JSON. The app checks the whole workbook before it makes anything. A small one:

```json
{
  "v": 1,
  "active": 0,
  "styles": [{}, { "font": { "b": true } }, { "numFmt": "#,##0.00" }],
  "sheets": [
    {
      "id": "costs",
      "name": "Costs",
      "dims": { "rows": 3, "cols": 2 },
      "cols": { "0": { "w": 180 } },
      "cells": {
        "0": { "0": { "v": "Cost", "t": "s", "s": 1 }, "1": { "v": "Amount", "t": "s", "s": 1 } },
        "1": { "0": { "v": "Travel", "t": "s" }, "1": { "v": 120, "t": "n", "s": 2 } },
        "2": { "0": { "v": "Total", "t": "s", "s": 1 }, "1": { "f": "=SUM(B2:B2)", "s": 2 } }
      }
    }
  ]
}
```

- `v` is `1`. `styles` is a list of cell styles (font, fill, borders, alignment, `numFmt`, an Excel number format), the first one `{}`. `active` is the index of the sheet that opens first.
- Each sheet has an `id` (1 to 64 characters, used once), a `name` (1 to 31 characters, without `[ ] : * ? / \`), its size in `dims`, and its `cells`.
- `cells` maps rows to columns to cells, counted from `"0"` (row `"0"`, column `"0"` is A1). A cell has a value `v` with its type `t` (`n` number, `s` text, `b` true or false, `e` error), or a formula `f` (Excel's: English function names, `,` between arguments, starting with `=`), and a style `s` (an index into `styles`).
- A formula cell needs no value: the app calculates it.
- `cols` sets column widths: `{ "0": { "w": 180 } }`.

Spreadsheets can hold much more (merged cells, conditional formats, data validation, charts, names). Make those in the app and export. Pictures are left out in v1.

## Mini Apps

A Mini App is a small page of its own inside the app: a roadmap, a dashboard, a tracker. In a template it comes with the lists it works with, so it shows something as soon as it is made. Mini Apps need app version `12.0.1` or later, and Swift To-Do List Pro or Team.

```json
{
  "type": "mini_app",
  "name": "Roadmap",
  "parts": [
    {
      "kind": "page",
      "html": "<!doctype html>...",
      "lists": [
        {
          "id": "roadmap",
          "list": "ideas",
          "see": "everything",
          "add": true,
          "change": "nothing",
          "fields": { "status": "status", "due": "due", "votes": "Votes" }
        }
      ]
    }
  ],
  "children": [{ "key": "ideas", "type": "todo_list", "name": "Roadmap ideas" }]
}
```

`html` is the whole page in one file, at most 3,000,000 characters. The page runs sealed off: it reaches nothing outside the app, so its pictures, styles and scripts are in the file, and it sees only the lists below. Its `{{...}}` are its own: placeholders are not filled in here.

`lists` says what the page may do, up to 20 lists. The person can change all of it later (Lists and Rules in the app).

| Field | Required | What it is |
| --- | --- | --- |
| `id` | yes | The page's own word for the list, as its settings have it. |
| `list` | yes | The `key` of a To-Do List or List of the template. A page never works with a list of the person's own until they choose it, so `@list:<key>` is refused. |
| `see` | yes | `everything`, `own` (only the tasks the person using it added) or `nothing`. |
| `add` | yes | Whether it may add tasks. |
| `change` | yes | `everything`, `own` or `nothing`. |
| `fields` | yes | The page's word for a field and the field: a built-in one (`notes`, `done`, `due`, `start`, `priority`, `status`, `type`, `tags`, `percent`, `created`, `completed`) or a custom field by its name. A custom field the database doesn't have is left out. The task's name needs no entry. |

Give a page only what it needs: a dashboard sees its list and changes nothing.

The easiest way to make one is with an AI app connected to Swift To-Do List: ask it for a page, turn the page into a Mini App, try it, then save the item as a template. When an item is saved as a template, only lists inside the item come along, so put the Mini App and its lists under one item. A Mini App made of several files can't be saved as a template.

A template made by an AI app through its connection gets the page, but not its rules: the person allows the lists themselves.

## Automations

An automation does something when something happens: "when the kick-off task is completed, create a follow-up task". A template's automations are **always added switched off**. The user reads them and turns them on in Manage › Automations. Only a database's owner and admins get them, in an edition of the app that has automations. For anyone else, the rest of the template is made, and the app says that the automations were left out.

| Field | Required | What it is |
| --- | --- | --- |
| `name` | yes | One line, at most 200 characters. |
| `when` | yes | What starts it (below). |
| `then` | yes | What it does: 1 to 10 steps (below), in order. |
| `perHour` | no | At most this many runs an hour, 1 to 200 (the app's default is 20). |

```json
{
  "name": "{{client}}: kick-off done",
  "when": { "kind": "task", "event": "completed", "tasks": ["kickoff"] },
  "then": [{ "do": "create_task", "list": "plan", "title": "Send {{client}} a summary", "due": "+1d" }]
}
```

**`when`**, by its `kind`:

| `kind` | Fields |
| --- | --- |
| `task` | `event`: `created`, `completed`, `changed` or `moved`. Optional: `lists` (list keys, with their sub-lists), `tasks` (task keys), `fields` (for `changed`: only these fields count, by their names as the database shows them, such as `Priority` or a custom field's name; a template whose watched field the database doesn't have leaves that automation out). Without `lists` or `tasks`, any task in the database counts. |
| `count` | `list` (a list key, with its sub-lists), `which` (`open`, `done`, `all`, `overdue` or `today`), `op` (`above` or `below`) and `value` (0 to 1,000,000): it runs when the number of tasks crosses the line. |
| `value` | `formula` (a Document formula: a cell, `TASKS(...)`, `TIMESPENT(...)`), `op` (`above`, `below` or `changes`), `value` (a number), and optionally `books` (spreadsheet names to keys, as in a Document) and `cell` (the cell it watches; made in the app). |
| `date` | `field` (`due` or `start`), `daysBefore` (0 to 365), `at` (`"09:00"`), and optionally `lists` and `tasks`: it runs when a task's date comes. |
| `schedule` | `every` (`day`, `week` or `month`), `at` (`"09:00"`), and `weekday` (1 Monday to 7 Sunday) or `monthDay` (1 to 31). |

**`then`**, each step by its `do`:

| `do` | Fields |
| --- | --- |
| `create_task` | `list` (a list key), `title`, and optionally `notes`, `due` and `start` (`+0d`, `+1d`: relative to the day the automation runs), `priority`, `status` (by name) and `remindAt` (`"09:00"`: a reminder on the due date at that time). |
| `update_task` | Changes the task that made it run: `priority`, `status`, `due` (`null` clears one), `done` (`true` or `false`) and `moveTo` (a list key). |
| `comment` | `text`, and optionally `list` (a list key). The comment goes on the task that made it run, else on the list, else in the database's discussion. |
| `notify` | `text`: a notice in the app's windows. |

The texts of steps may hold `{task}`, `{list}`, `{count}`, `{value}` and `{automation}`, filled in when the automation runs (single braces; `{{key}}` placeholders are filled when the template is used). An automation of a template cannot ask an AI agent: agents belong to one database.

An automation's `due` and `start` are always relative, like every date in a template. A fixed day (`2027-01-31`) is refused: by the time someone uses the template, the day would be past.

## Limits

| What | At most |
| --- | --- |
| The file | 5 MB (5,000,000 bytes) |
| Nesting of the JSON (objects and lists) | 120 levels |
| Items | 500 |
| Levels of items under the top item | 10 |
| Tasks, with all subtasks | 5,000 |
| Levels of subtasks under a top task | 10 |
| Parts of an item | 20 |
| Fields of a task | 50 |
| Questions | 10 |
| Custom fields of a database | 30, each with up to 100 choices |
| Saved filters of a database | 20 |
| Automations | 50, each with up to 10 steps |
| A memo's or a Document's Markdown | 1,000,000 characters |
| A Document's blocks | 20,000 |
| A Mini App's page | 3,000,000 characters |
| Lists of a Mini App | 20 |

A file past a limit is refused as too large, before anything is made.

## What v1 does not keep

A template holds no one's personal data and nothing that belongs to one database alone. When an item is saved as a template, the app leaves these out and says so:

- people: assignees and people fields;
- comments and discussions;
- attachments, and pictures and files in notes, memos, Documents and spreadsheets;
- reminders;
- a repeat with an end or with rules of its own (a plain one is kept: [Tasks that repeat](#tasks-that-repeat));
- whether a task is done: tasks are saved without it, and archived tasks are not saved at all;
- Rules for AI and project task keys;
- automations that reach outside the item or ask an AI agent;
- references to items outside the saved item: a mention becomes plain text, and a table or a live task list loses it;
- links to files on the computer, in Documents and spreadsheets: a Document keeps their text;
- dates more than ten years away, and a date typed into a text field.

A whole database saved as a file also leaves out its contacts, choices added to the built-in fields (such as a status of your own), saved filters of anything but one priority, and the comments on spreadsheet cells. Of a field with more than 100 choices, it keeps 100, and those your tasks use come first. Without Pro or Team, it leaves out the automations too.

## "Needs a newer version of the app"

The app refuses a template it cannot make whole, and makes nothing. It says the template **needs a newer version of the app** when:

- its `schema` is later than `1`;
- its `minAppVersion` is later than the app's version;
- it has an item type, a part kind, a kind of question, an automation trigger (`when.kind`) or an automation step (`do`) that the app does not know;
- an item has a second task list.

## Versions

Besides its own `version`, a template has two version fields:

- `schema` is the version of the format: `1`, the format on this page. It goes up only if the format changes so much that older apps can't read it at all.
- `minAppVersion` is the oldest version of Swift To-Do List that makes the template whole. New kinds of items, questions, automations and fields come with new app versions, within format `1`. An app older than `minAppVersion` says the template needs a newer version of the app, instead of calling it broken.

You don't have to work `minAppVersion` out. When you save or export a template, the app writes the oldest version that has everything the template uses, not its own version, so a template that uses nothing new still works in older apps. The catalog's check does the same with [`schema/feature-versions.json`](schema/feature-versions.json), the list of the app version that first reads each thing a template may hold. It refuses a template whose `minAppVersion` is too low, naming what needs a later version and the version to set, and warns when `minAppVersion` is higher than needed. Today, a [whole database](#a-whole-database) and a task's `repeat` need `12.0.2`, [Mini Apps](#mini-apps) and a task's `percent` need `12.0.1`, and everything else on this page needs `12.0.0`.

## Text is data

Nothing in a template is read as HTML or run as code, except a [Mini App](#mini-apps)'s page, which runs sealed off from the app, the person's other data and the internet. Names and titles are plain text, Markdown is read by the app's Markdown reader, and a Document's blocks and a workbook are checked by the app before anything is made. The app refuses a file with one of three reasons: it needs a newer version of the app, it is too large, or it is not a valid template (with the place and the problem, such as `root.children[0].parts[0].tasks[1].due: dates in a template are relative to the day it is used`).

## Pro and Team

Some things a template can hold work only in Swift To-Do List Pro and Team:

- **formulas**: a Document's calculation tables, formulas and live cell values;
- **live data**: live data functions in any formula, in a Document, a spreadsheet or an automation (`QUOTE`, `FX`, `HOLIDAY`, `WEATHER`);
- **automations**;
- **Mini Apps**.

A template that holds any of them is marked **Pro and Team** in the app. In the free edition, the app asks the user to upgrade when they use it; keeping it among their own templates is fine. Spreadsheets with ordinary formulas, tasks, memos and Documents of text are for every edition.

The catalog's check writes this into `catalog.json` (a database's into `databases.json`) for each template: `needs`, the list of what it holds (`["formulas", "live-data", "automations", "mini-apps"]`), and `edition`, `"pro"` when it needs any of them, else `"free"`. The app checks the template file itself too.

## The catalog's own rules

`npm run check` checks everything on this page that the app checks, and a little more for this catalog:

- the folder's name is the template's `id`, and the folder holds only `template.json` (a whole database: `database.json`) and `preview.png` (a database's folder also `about.md`, the text of its page on the website, if it has one, and `page.json`, which Dextronet makes from both for the website);
- a whole database is in `databases/`, everything else in `templates/`;
- the `category` is in `categories.json`, and the `license` is `CC-BY-4.0` (Dextronet's own Swift Mind Freedom keeps all rights);
- every reference names a key of the right kind, including a Document's, and every `@list:<key>` a list question;
- every `{{placeholder}}` has a question;
- `minAppVersion` is at least the app version of everything the template uses ([Versions](#versions));
- automations use relative dates only;
- no pictures in Documents or spreadsheets;
- a Mini App's page loads nothing from the internet, and every list and field its settings name is in its `lists`;
- the preview is a PNG of 1200 × 750 pixels, at most 300 KB; a whole database needs one;
- every id in `featured.json` is a database of this catalog, and a suggestion doesn't change that file.

It also warns about priorities, statuses and fields that a new database does not have, and lists every link and e-mail address it finds, for the reviewers. `npm run catalog` writes each template's [Pro and Team](#pro-and-team) marks into `catalog.json`, and each database's into `databases.json`.
