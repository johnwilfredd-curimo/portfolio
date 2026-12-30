# John Wilfredd Curimo — Portfolio

Personal portfolio site of John Wilfredd Curimo, Workflow and AI Automation Specialist & AI/ML Engineer.

Built with React, Vite, and Tailwind CSS. Deployed to GitHub Pages via GitHub Actions on every push to `main`.

## Development

```sh
npm install
npm run dev
```

## Build

```sh
npm run build
```

## Project pages and search engines

Many search engines and AI tools read a page without running its scripts. So every build also writes, from `src/content.ts`:

- the whole text of the site into `index.html`, out of sight as soon as the scripts run
- a page of its own for each project in [pages/projects.ts](pages/projects.ts), for links in posts and applications
- `sitemap.xml`, and a few facts in the words of schema.org

To add a project page, copy a block in `pages/projects.ts` and change the words. These pages carry no email address, because they are also linked from Upwork.

A project page can have a chat with a running n8n workflow: the `chat` block in `pages/projects.ts`, and [pages/chat.js](pages/chat.js). The workflow only answers the live site and `http://localhost:4199`, so try it with `npm run build` and `npm run preview -- --port 4199`.

## Style lab

`npm run lab` opens a copy of the site with a bar of options for colors, places and lettering. How to add options and use them: [style-lab/README.md](style-lab/README.md).
