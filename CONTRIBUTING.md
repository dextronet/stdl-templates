# Adding a template or a database

Thank you for sharing! A good template saves many people the work of setting up the same lists. This page shows how to make one, check it and send it in. For a whole database, read this page too, then [what is different](#a-whole-database).

You need Swift To-Do List to make and try the template, a GitHub account, and [Node.js](https://nodejs.org/) 20 or later to run the check.

## 1. Make the items in the app

Build what the template should make: a To-Do List, a List, a memo, a Document, a spreadsheet, a Mini App, or a folder that holds several of them. Fill in everything a new user would want: the tasks, their notes, subtasks and due dates, the text of memos and Documents.

- Write for everyone. Use example text, never your own data: no names of real people or clients, no e-mail addresses, phone numbers or addresses.
- Write in American English.
- Due dates are saved **relative to today**: a task due in three days is due three days after the day someone uses the template.
- Stick to the priorities and statuses every new database has (Highest, High, Medium, Low, Lowest; Created, In progress, Waiting, On hold, Canceled, Done). Custom fields and tags are left out in databases that don't have them.
- Automations are welcome. They are always added switched off, so explain in the description what each one does.

## 2. Save it as a template

Right-click the top item and choose **Save as Template…**. Give it a clear name and a description. The app leaves out what a template can't keep, such as people, comments, attachments and reminders, and tells you what it left out.

## 3. Export the file

Choose **New from Template…**. Under **My Templates**, open your template's menu and choose **Export…**. Save the file as `template.json`.

Open it in a text editor and check the top of the file:

| Field | Set it to |
| --- | --- |
| `id` | A short name in lowercase letters, digits and dashes, such as `wedding-planning`. It is also the name of the template's folder. |
| `name` | The name people see, such as `Wedding planning`. |
| `description` | What it makes and who it is for, in two to four sentences. Say that the dates count from the day it is used, and what its automations do. |
| `category` | One of the ids in [`categories.json`](categories.json). |
| `tags` | A few search words in lowercase, such as `["wedding", "party"]`. |
| `author` | The name you want to be credited with: your name, your GitHub username or your company. |
| `version` | `1.0.0` for a new template. |
| `license` | `CC-BY-4.0`. |
| `minAppVersion` | Leave it as the app wrote it (see [Versions](#versions)). |

[FORMAT.md](FORMAT.md) explains every field, if you want to change more by hand.

## 4. Test it

Try the file as someone else would get it: in a new, empty database, choose **Import Template File…**, pick your `template.json`, and then **Use** it. Check that everything came out as you expected, that the questions read well, and that the app reports nothing as left out.

## 5. Send it in

1. Fork this repository on GitHub.
2. Add your file as `templates/<id>/template.json`, where `<id>` is the template's `id`. Add a `preview.png` beside it if you have one (below). Nothing else goes in the folder.
3. Run the check:

   ```sh
   npm install
   npm run check
   ```

   Fix every error it shows. Read its warnings too: each one is something a user might miss. It also lists every link in your template, so that you and the reviewers can check them.
4. Commit, push, and open a pull request. The pull request's checklist asks the same questions the reviewers do.

Don't edit `catalog.json` or `databases.json`: they are written automatically when something is added to `main`. Don't edit `featured.json` either: Dextronet chooses the featured databases, and the check refuses a suggestion that changes it.

The menu commands in steps 2 to 4 (**Save as Template…**, **Export…** and **Import Template File…**) come with the next version of the app, which is being finished now. Until then, or whenever you prefer, you can write `template.json` by hand with [FORMAT.md](FORMAT.md) and the examples in [`templates/`](templates/).

## A whole database

A database is everything someone needs for one part of life or work, ready to start: lists in a tree, example tasks, notes, perhaps a spreadsheet, and the custom fields and priorities they use. It is one file, `databases/<id>/database.json`.

1. **Start with a new database** in the app, so that nothing of your own is in it, and build it there. Keep it easy to understand: a short memo at the top that says how to use it helps more than many lists.
2. **Save it**: choose **File › Save Database as Template File…**. The app says what the file doesn't keep: contacts, comments, attachments, pictures, reminders, statuses of your own, and saved filters of anything but one priority.
3. **Rename the file** to `database.json` and check its top fields as in [step 3](#3-export-the-file) above.
4. **Try it**: **File › New Database… › Open Database File…**, then **Create Database**. Try **Add to This Database** too.
5. **Add a picture**: `preview.png` beside the file, as described in [A preview picture](#a-preview-picture). A database needs one. You may also add `about.md`, the text of its page on the website: `---`, `title: …` (up to 65 characters), `description: …` (up to 165), `---`, an empty line, then Markdown without HTML: whom it is for, how to use it, questions and answers. (`page.json`, what the website shows of the database, is made by Dextronet when it is accepted.)
6. **Send it in** as `databases/<id>/database.json`, as in [step 5](#5-send-it-in).

[FORMAT.md](FORMAT.md#a-whole-database) describes the file. The reviewers check the same points as for a template (below).

## What the reviewers check

Dextronet reviews every pull request. A template or database is added when:

- **It is useful and general.** It helps many people, not only one person, team or company.
- **It holds no personal data.** No real names, e-mail addresses, phone numbers, addresses, customer details or anything private, also not in notes, spreadsheets or the preview.
- **Its text is in American English**, clear and friendly.
- **Its name and description are clear.** They say what it makes and who it is for, and the description mentions anything a user should know, such as the questions it asks and how its dates work.
- **It has links only where they are needed**, and each one goes where it says. No advertising, tracking or shortened links.
- **Its automations are explained in the description.** They are added switched off, and users decide whether to turn them on.
- **A Mini App's page does what the description says, and no more.** The reviewers read its code: keep it readable, not minified. It works with the keyboard, in light and dark mode and on a narrow screen, it shows other people's text as text (`textContent`, not `innerHTML`), and its rules allow only what it needs (see [FORMAT.md](FORMAT.md#mini-apps)).
- **Its category fits.**

The reviewers may ask for changes, or make small ones themselves.

You don't mark a template for Swift To-Do List Pro and Team yourself: the catalog's check does it from what the template holds (formulas, live data, automations, Mini Apps; see [FORMAT.md](FORMAT.md#pro-and-team)).

## A preview picture

A preview is optional for a template and needed for a whole database. It helps people choose. Take a screenshot of the app showing what the template makes, with its default answers:

- PNG, **1200 × 750** pixels, at most **300 KB**;
- the app in **light mode**;
- nothing personal in the picture: check the sidebar, the window title and other lists.

Save it as `preview.png` beside the file and add `"preview": "preview.png"` to the file.

## Changing a template

Keep its `id` and raise its `version`: `1.0.1` for a fix, `1.1.0` for something new. Describe the change in the pull request.

## Versions

- `version` is your template's own version. Raise it when you change the template (above).
- `schema` is the version of the template format, `1`. Leave it as it is.
- `minAppVersion` is the oldest version of Swift To-Do List that can use the template. The app writes it when you save or export the template: the oldest version that has everything the template uses, not the app's own version. If you write or change a template by hand, `npm run check` tells you when it is too low (it says what needs a later version and what to set) and warns when it is higher than needed.

[FORMAT.md](FORMAT.md#versions) says more.

## Suggesting a category

Dextronet keeps the categories. If none fits, add one to [`categories.json`](categories.json) in your pull request, with an `id` (lowercase letters, digits and dashes), a `name` and a one-line `description`, and say why it is needed. Dextronet may take it, rename it, or suggest an existing category instead. You can also open an issue to suggest one.

## License

By opening a pull request, you agree that your template or database is published under the [Creative Commons Attribution 4.0 International license](LICENSE) (CC BY 4.0), with the `author` you set as its credit. Only send what you made yourself, or that you have the right to share under this license.
