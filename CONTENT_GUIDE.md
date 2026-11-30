# Adding & Editing Content Pages

This site is built with [Nuxt Content](https://content.nuxt.com/). Every page you see
(News, Membership, Events, race pages, etc.) is just a **Markdown file** in the
[`content/`](./content) folder. You don't need to touch any Vue/JavaScript code to add or
edit a page.

There are two ways to edit content:

1. **The built-in Studio editor on the website itself (recommended for non-developers)** —
   a visual editor at `/admin`, no separate tools required.
2. **Editing the Markdown files directly** — via GitHub or on your own machine.

---

## 1. Editing on the website with the built-in Studio editor (no code)

This project uses Nuxt Content's self-hosted Studio editor, which is served directly from
the live site. There's no separate web app to sign into — you edit the site *on* the site.

1. Go to **https://striders-nuxt.vercel.app/admin**.
2. **Authenticate** when prompted, using the GitHub account that has access to the
   `CLCStriders/striders-website` repository.
3. Once authenticated, you can browse pages, edit them in a visual editor, and create new
   pages directly in the browser.
4. When you save, your change is committed to the `main` branch on GitHub, and Vercel
   automatically rebuilds and deploys the live site (usually within a minute or two).

Everything below about frontmatter and layouts still applies in the editor — it just gives
you form fields and a rich editor instead of raw text.

---

## 2. Editing the Markdown files directly

### Where pages live

| Folder | What it holds |
| --- | --- |
| `content/*.md` | Standard pages (e.g. `membership.md` → `/membership`) |
| `content/news/<year>/*.md` | News articles / race reports |

**The page's URL comes from the file's name and location.** For example:

- `content/membership.md` → `https://striders-nuxt.vercel.app/membership`
- `content/events.md` → `/events`
- `content/news/2026/2026-01-25-boddington-10.md` → `/news/2026/2026-01-25-boddington-10`

### Adding a new standard page

1. Create a new `.md` file in the `content/` folder. The filename (lower-case, words
   separated by hyphens) becomes the URL — e.g. `content/volunteering.md` → `/volunteering`.
2. Add **frontmatter** at the top (the block between `---` lines), then write your content
   in Markdown below it:

```markdown
---
title: Volunteering
description: How to get involved as a CLC Striders volunteer
layout: default
---

We're always looking for volunteers to help at races! Here's how you can get involved.

- Marshalling on race day
- Helping at Race HQ
- Course setup

For more information, email <volunteering@clcstriders-runningclub.co.uk>.
```

3. (Optional) Add the page to the navigation menu — see
   [Adding a page to the navbar](#adding-a-page-to-the-navigation-menu) below.

### Adding a news article

News posts live under `content/news/<year>/` and use the `post` layout, which
automatically shows a "← Back to News" link and formats the date from the filename.

1. Create a file in the correct year folder, named **starting with the date**:
   `content/news/2026/2026-06-15-summer-handicap-results.md`
   (the `YYYY-MM-DD-` prefix is what the page uses to display the article's date).
2. Use this frontmatter:

```markdown
---
title: Summer Handicap Results
layout: post
categories:
  - Road Reports
---

Great turnout at this year's summer handicap! Full results below...
```

The news listing page (`/news`) picks up new articles automatically — no extra step needed.

---

## Frontmatter reference

Frontmatter is the `---` block at the very top of the file. Common fields:

| Field | Required? | What it does |
| --- | --- | --- |
| `title` | Yes | Page heading and browser tab title. |
| `description` | Recommended | Used for SEO / search-engine snippets. |
| `layout` | Recommended | Controls the page's overall look (see below). Defaults to `default`. |
| `categories` | News only | Groups the article on the [Categories](/categories) page (e.g. `Race reports`). Copy a name from that page; a new spelling starts a new group. |
| `embeddedUrl` | Optional | Embeds an external page (e.g. a Microsoft Form) in an iframe. |

### Layouts

Set `layout:` in the frontmatter to one of:

| Layout | Use it for |
| --- | --- |
| `default` | Most pages — standard article width with styled text. |
| `post` | News articles (adds the back-to-news header and date). |
| `datatable` | Pages that display a data table component. |

---

## Useful extras

### Links and images

Standard Markdown works everywhere:

```markdown
[Visit our training page](/training)

![Boddington 10 graphic](/assets/boddington/boddington10-2026-graphic.jpg "Boddington 10")
```

Images and PDFs are stored in the [`public/`](./public) folder (e.g.
`public/assets/...` or `public/images/...`) and referenced with a leading `/`.

Photos for the home page slideshow go in `public/images/sliders/`; every image in that
folder is shown, in name order. Resize them to about 1920px wide (WebP or JPEG) before
uploading, since a full-size phone or camera photo is several megabytes and slows the
home page down on mobile.

### Embedding a form

To embed a Microsoft Form (like the membership form), add an `embeddedUrl` to the
frontmatter and leave the body empty:

```markdown
---
layout: default
title: Join us
description: CLC Striders membership application form
embeddedUrl: "https://forms.office.com/Pages/ResponsePage.aspx?id=..."
---
```

### Components inside content

Some pages drop in special interactive components using a `:component-name` shortcode.
For example, the Fixtures page embeds its data table like this:

```markdown
---
title: Fixtures
layout: datatable
---

The fixture list is below:

:fixtures-datatable
```

These shortcodes correspond to components in [`app/components/`](./app/components). Stick to
the patterns used on existing pages (Fixtures, Records, Boddington 10) when you need one.

### Boddington 10 entry banner

The banner at the top of the Boddington 10 page is controlled by these frontmatter fields
in `content/boddington-10.md`:

| Field | What it does |
| --- | --- |
| `state` | `open`, `full`, `closed` or `opensoon`. Leave it empty to hide the banner. |
| `signUpYear` | The race year shown in the banner, e.g. `2027`. |
| `signUpUrl` | The Entry Central link used for the sign-up and waiting list links. |
| `openSoonMessage` | The text shown while `state` is `opensoon`, e.g. when entries open. |
| `raceDate` | The next race's start, e.g. `'2027-01-31T09:00:00+00:00'` (keep the quotes). |

`raceDate` lets search engines list the race as an event, with its venue and whether
entries are open. Update it along with `signUpYear` each year. Once the date has passed
the event listing is dropped, so a date that is left unchanged after the race never shows
as an upcoming event. The venue and postcode are set in `app/utils/seo.ts`.

> Comments (`# ...` lines) in frontmatter are removed whenever a page is saved from the
> Studio editor, so keep notes like this in the guide rather than in the page itself.

---

## Adding a page to the navigation menu

New pages are live at their URL immediately, but they won't appear in the top navigation
bar until you add them. Edit [`app/config/navigation.ts`](./app/config/navigation.ts):

```ts
export const customNavigation = [
  { title: "Home", path: "/" },
  { title: "News", path: "/news" },
  // A top-level link:
  { title: "Volunteering", path: "/volunteering" },
  // ...or an item inside a dropdown group:
  {
    title: "Club",
    children: [
      { title: "Fixtures", path: "/fixtures" },
      { title: "Volunteering", path: "/volunteering" }, // add here
    ],
  },
];
```

- `title` is the text shown in the menu.
- `path` must match the page's URL.
- Items with `children` become a dropdown menu instead of a single link.

---

## Previewing your changes locally (optional, for developers)

If you have the project checked out and [Node.js](https://nodejs.org) 22.13 or newer installed:

```bash
npm install      # first time only
npm run dev      # start a local preview at http://localhost:3000
```

Edit any file in `content/` and the browser refreshes automatically. To check the
production build before deploying (this is the same command Vercel runs):

```bash
npm run build
```

When you push to the `main` branch (or save from the `/admin` editor), Vercel rebuilds
and deploys the live site automatically.
