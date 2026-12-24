# Swift To-Do List templates

Ready-made templates for **Swift To-Do List**, the task manager for Mac, Windows, the web and phones. A template makes a whole setup in one step: a project folder with its plan, a checklist with notes, a Document with a spreadsheet it reads, a small app with the list it works with, and the automations that go with them.

This repository is the public catalog of these templates. Anyone can suggest a new one: see [CONTRIBUTING.md](CONTRIBUTING.md).

## The templates

| Template | Category | What it makes | Edition |
| --- | --- | --- | --- |
| [Budget](templates/budget/template.json) | Finance | A month's budget: a spreadsheet of what you plan and spend per category, and a summary Document that adds it up, with two automations. | Pro and Team |
| [Client project](templates/client-project/template.json) | Projects | A folder for one client: a plan in four phases, a brief, and a budget Document that adds up a spreadsheet, with one automation. | Pro and Team |
| [Goal tracker](templates/goal-tracker/template.json) | Personal | A Mini App for your goals: how far each one is and whether it is on track, with a slider to move it along. | Pro and Team |
| [Hours and invoices](templates/hours-and-invoices/template.json) | Work | The hours tracked on a client's list this month, times your rate, and what to invoice, with a reminder on the 1st. | Pro and Team |
| [Portfolio tracker](templates/portfolio-tracker/template.json) | Finance | Your crypto and stocks at today's prices, with a total and a warning automation. | Pro and Team |
| [Product roadmap](templates/product-roadmap/template.json) | Projects | A Mini App with your plans in four stages, from idea to done, and a button to suggest an idea, with its list. | Pro and Team |
| [Project dashboard](templates/project-dashboard/template.json) | Projects | A Mini App that shows how a project is going: how much is done, what is due in the next two weeks and what is late. | Pro and Team |
| [Project numbers](templates/project-numbers/template.json) | Projects | A list's numbers, always up to date: open, done and overdue tasks, progress and time spent, and its open tasks. | Pro and Team |
| [Trip planning](templates/trip-planning/template.json) | Travel | A folder for one trip: what to arrange before you go, a packing list, and an itinerary. | Every edition |
| [Weekly review](templates/weekly-review/template.json) | Planning & Reviews | A checklist for a weekly review, with notes for each step. | Every edition |

Templates with formulas, live data, automations or Mini Apps need Swift To-Do List Pro or Team: see [Pro and Team](FORMAT.md#pro-and-team).

## The format in short

A template is one JSON file with `"format": "stdl-template"` and `"schema": 1`. Its top level holds the catalog's facts about it (`id`, `name`, `description`, `category`, `tags`, `author`, `version`, `license`, `minAppVersion`), optional `questions`, the `root` item, and optional `automations`.

- **Items** are To-Do Lists, Lists (a List that holds other items is a folder), memos, Documents, spreadsheets and Mini Apps, nested to any depth.
- **Parts** are what an item holds: its tasks, a memo's or a Document's text, a spreadsheet's workbook, a Mini App's page.
- **Tasks** have titles, Markdown notes, priorities and statuses by name, dates relative to the day the template is used (`+3d`, `+0d 09:00`), estimates, fields and subtasks.
- **Questions** fill `{{placeholders}}` in names and texts; a question can also ask the user to pick one of their lists, which the template's formulas and automations then follow (`@list:<key>`).
- **Keys** let automations and Documents point at the template's own lists, tasks and spreadsheets, and Mini Apps at its lists.

The full description is in [FORMAT.md](FORMAT.md), and the exact rules in [`schema/stdl-template.schema.json`](schema/stdl-template.schema.json).

## Checking the templates

With [Node.js](https://nodejs.org/) 20 or later:

```sh
npm install
npm run check     # checks every template, as the pull request check does
npm run catalog   # checks, then writes catalog.json if anything in it changed
```

`npm run check` validates each `template.json` against the schema, then checks what a schema can't: the folder's name, the category, the keys and references, the placeholders, the dates, the limits, the app version it needs and the preview picture. It lists every link it finds, for the reviewers.

## Licenses

- **The templates, and everything else in this repository** except the two folders below, are licensed under the [Creative Commons Attribution 4.0 International license](LICENSE) (CC BY 4.0). You may share and adapt them for any purpose, as long as you give credit: name the template's `author` and this catalog, link to the license, and say if you changed it.
- **The check scripts** in [`scripts/`](scripts/) and [`.github/`](.github/), with the `package.json` that runs them, are licensed under the [MIT License](scripts/LICENSE), Copyright (c) 2026 Dextronet.

Swift To-Do List is made by Dextronet.
