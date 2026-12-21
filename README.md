# Swift To-Do List templates

Ready-made templates for **Swift To-Do List 12**, the task manager for Mac, Windows, the web and phones. A template makes a whole setup in one step: a project folder with its plan, a checklist with notes, a Document with a spreadsheet it reads, and the automations that go with them.

This repository is the public catalogue of these templates. Anyone can suggest a new one: see [CONTRIBUTING.md](CONTRIBUTING.md).

## How the app uses it

- The app reads the catalogue straight from this repository: first [`catalog.json`](catalog.json), at `https://raw.githubusercontent.com/dextronet/stdl-templates/main/catalog.json`, then each template's `template.json` and preview picture next to it. It keeps a copy of what it has read.
- `catalog.json` lists the categories and, for each template, its name, description, category, tags, author, version, license, the oldest app version it needs, what it makes (its top item's type, how many items and tasks, whether it has automations and questions), its file with the file's size and SHA-256, and its preview.
- When someone uses a template, the app checks the file, asks the template's questions, and makes its items in their database in one step that Undo takes back. Due dates count from that day. Priorities, statuses and fields are matched by name, and anything the database doesn't have is left out. Automations are added **switched off**.
- `catalog.json` is written by a GitHub Action whenever `templates/` or `categories.json` changes on `main`. Don't edit it by hand.

## What's in it

```text
catalog.json                  the index the app reads (written by the Action)
categories.json               the categories, kept by Dextronet
templates/
  <id>/
    template.json             one template
    preview.png               its preview picture (optional)
schema/
  stdl-template.schema.json   the format's JSON Schema
scripts/
  check.mjs                   npm run check, npm run catalog
  LICENSE                     MIT, for scripts/ and .github/
.github/
  workflows/check.yml         checks pull requests, updates catalog.json on main
  pull_request_template.md    the checklist of a pull request
FORMAT.md                     the template format, for template authors
CONTRIBUTING.md               how to add a template
LICENSE                       CC BY 4.0, for the templates and everything else
```

## The templates

| Template | Category | What it makes |
| --- | --- | --- |
| [Client project](templates/client-project/template.json) | Projects | A folder for one client: a plan in four phases, a brief, and a budget Document that adds up a spreadsheet, with one automation. |
| [Trip planning](templates/trip-planning/template.json) | Travel | A folder for one trip: what to arrange before you go, a packing list, and an itinerary. |
| [Weekly review](templates/weekly-review/template.json) | Planning & Reviews | A checklist for a weekly review, with notes for each step. |

## The format in short

A template is one JSON file with `"format": "stdl-template"` and `"schema": 1`. Its top level holds the catalogue's facts about it (`id`, `name`, `description`, `category`, `tags`, `author`, `version`, `license`, `minAppVersion`), optional `questions`, the `root` item, and optional `automations`.

- **Items** are To-Do Lists, Lists (a List that holds other items is a folder), memos, Documents and spreadsheets, nested to any depth.
- **Parts** are what an item holds: its tasks, a memo's or a Document's text, a spreadsheet's workbook.
- **Tasks** have titles, Markdown notes, priorities and statuses by name, dates relative to the day the template is used (`+3d`, `+0d 09:00`), estimates, fields and subtasks.
- **Questions** fill `{{placeholders}}` in names and texts.
- **Keys** let automations and Documents point at the template's own lists, tasks and spreadsheets.

The full description is in [FORMAT.md](FORMAT.md), and the exact rules in [`schema/stdl-template.schema.json`](schema/stdl-template.schema.json).

## Checking the templates

With [Node.js](https://nodejs.org/) 20 or later:

```sh
npm install
npm run check     # checks every template, as the pull request check does
npm run catalog   # checks, then writes catalog.json if anything in it changed
```

`npm run check` validates each `template.json` against the schema, then checks what a schema can't: the folder's name, the category, the keys and references, the placeholders, the dates, the limits and the preview picture. It lists every link it finds, for the reviewers.

## Licenses

- **The templates, and everything else in this repository** except the two folders below, are licensed under the [Creative Commons Attribution 4.0 International license](LICENSE) (CC BY 4.0). You may share and adapt them for any purpose, as long as you give credit: name the template's `author` and this catalogue, link to the license, and say if you changed it.
- **The check scripts** in [`scripts/`](scripts/) and [`.github/`](.github/), with the `package.json` that runs them, are licensed under the [MIT License](scripts/LICENSE), Copyright (c) 2026 Dextronet.

Swift To-Do List is made by Dextronet.
