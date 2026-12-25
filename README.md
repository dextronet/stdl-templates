# Swift To-Do List templates and databases

Ready-made templates and whole databases for **Swift To-Do List**, the task manager for Mac, Windows, the web and phones. A template makes a whole setup in one step: a project folder with its plan, a checklist with notes, a Document with a spreadsheet it reads, a small app with the list it works with, and the automations that go with them.

A database is a whole Swift To-Do List to start from: all its lists, tasks, notes and spreadsheets, with the custom fields, priorities and filters they use.

This repository is the public catalog of both. Anyone can suggest a new one: see [CONTRIBUTING.md](CONTRIBUTING.md).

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

## The databases

| Database | Category | What is in it |
| --- | --- | --- |
| [Sample Database](databases/sample-database/database.json) ★ | Personal | A small, filled database to look around in: lists in a tree, subtasks, due dates, priorities and repeating tasks. |
| [Swift Mind Freedom](databases/swift-mind-freedom/database.json) ★ | Planning & Reviews | The Swift Mind Freedom system: Work and Personal, each with a to-do list, an idea list and notes, and priorities from Urgent to Info/Maybe. |
| [Book Project](databases/book-project/database.json) | Projects | Write a book, chapter by chapter: an outline with word counts, characters and places or sources, a writing habit, research, and the way from the first draft to a printed book. |
| [Content Creator](databases/content-creator/database.json) | Work | Plan, make and publish: an idea list, a pipeline for videos, posts and newsletters with channels and stages, checklists you reuse, sponsors, and a spreadsheet with the numbers that matter. |
| [Event Planner](databases/event-planner/database.json) | Events | Plan one event from the first idea to the thank-you notes: a timeline that counts back from the day, guests with their answers, vendors, a budget that adds itself up, and a plan for the day by the hour. It asks for the event’s name. |
| [Freelancer](databases/freelancer/database.json) | Work | For people who work for themselves: a pipeline from the first email to the paid invoice, a folder for every client, your own marketing and learning, and a spreadsheet of hours and rates. |
| [Home & Family](databases/home-and-family/database.json) | Home & Family | Everything a household has to remember: chores that repeat, groceries, meals, bills, school, birthdays and gifts, car and home maintenance, and the papers you search for once a year. |
| [Job Search](databases/job-search/database.json) | Personal | Look for a new job without losing track: every application with its stage, company and next step, interview preparation, your documents, people to talk to and a weekly routine. |
| [Moving Home](databases/moving-home/database.json) | Home & Family | Move without forgetting anything: what to do in which week, who needs your new address, a packing list by room, movers and quotes, the first days in the new place, and a budget. |
| [Next Actions](databases/next-actions/database.json) | Planning & Reviews | A calm system for a full head. Write everything into the Inbox, decide once what it means, and work from short lists: next actions by where you are, projects with an outcome, what you wait for, and what can wait for someday. A weekly review keeps it all honest. |
| [Small Business](databases/small-business/database.json) | Work | Run a small company from one place: customers and leads, orders and jobs, invoices to send and bills to pay, suppliers, the team and the yearly must-dos. A spreadsheet keeps the month’s income and costs. |
| [Software Team](databases/software-team/database.json) | Projects | A product’s work in one place: a backlog with story points and areas, the current sprint, a bug list by severity, releases, decisions and the team’s runbook. The priorities are named for a team that ships: Blocker, High, Normal, Low, Someday. |
| [Student](databases/student/database.json) | Education | A semester under control: a folder for each course with assignments and notes, exams with a study plan, a weekly routine, group projects, money and what is left to do for the degree. A spreadsheet works out your average. |

★ Featured: shown first in the app. Dextronet chooses these, in [`featured.json`](featured.json).

In the app, **File › New Database…** shows them. **Create Database** makes a new database of one; **Add to This Database** puts everything in it into a folder of the open database.

## The format in short

A template is one JSON file with `"format": "stdl-template"` and `"schema": 1`. Its top level holds the catalog's facts about it (`id`, `name`, `description`, `category`, `tags`, `author`, `version`, `license`, `minAppVersion`), optional `questions`, the `root` item, and optional `automations`.

- **Items** are To-Do Lists, Lists (a List that holds other items is a folder), memos, Documents, spreadsheets and Mini Apps, nested to any depth.
- **Parts** are what an item holds: its tasks, a memo's or a Document's text, a spreadsheet's workbook, a Mini App's page.
- **Tasks** have titles, Markdown notes, priorities and statuses by name, dates relative to the day the template is used (`+3d`, `+0d 09:00`), estimates, fields and subtasks.
- **Questions** fill `{{placeholders}}` in names and texts; a question can also ask the user to pick one of their lists, which the template's formulas and automations then follow (`@list:<key>`).
- **Keys** let automations and Documents point at the template's own lists, tasks and spreadsheets, and Mini Apps at its lists.
- **A database** is the same kind of file with a `database` section: its custom fields, the names and colors of its priorities, its filters and the item it opens with.

The full description is in [FORMAT.md](FORMAT.md), and the exact rules in [`schema/stdl-template.schema.json`](schema/stdl-template.schema.json).

## Checking the templates

With [Node.js](https://nodejs.org/) 20 or later:

```sh
npm install
npm run check     # checks every template and database, as the pull request check does
npm run catalog   # checks, then writes catalog.json and databases.json if anything in them changed
```

`npm run check` validates each `template.json` and `database.json` against the schema, then checks what a schema can't: the folder's name, the category, the keys and references, the placeholders, the dates, the limits, the app version it needs and the preview picture. It lists every link it finds, for the reviewers.

## Licenses

- **The templates and databases, and everything else in this repository** except what is named below, are licensed under the [Creative Commons Attribution 4.0 International license](LICENSE) (CC BY 4.0). You may share and adapt them for any purpose, as long as you give credit: name the template's `author` and this catalog, link to the license, and say if you changed it.
- **Swift Mind Freedom** ([`databases/swift-mind-freedom/`](databases/swift-mind-freedom/)) is Copyright (c) Dextronet, all rights reserved. You may use it in Swift To-Do List, for yourself and your team, and change your own copy as you like. You may not publish, sell or pass on the database or its texts, changed or unchanged. See [its license](databases/swift-mind-freedom/LICENSE).
- **The check scripts** in [`scripts/`](scripts/) and [`.github/`](.github/), with the `package.json` that runs them, are licensed under the [MIT License](scripts/LICENSE), Copyright (c) 2026 Dextronet.

Swift To-Do List is made by Dextronet.
