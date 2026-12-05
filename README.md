# DT. Ali Gamal — portfolio site

Static site, no framework. Content lives in JSON files in the repo; a small build step turns it into plain HTML.

## Editing

Content is edited with Pages CMS (free, hosted) at **https://app.pagescms.org/dt-ali-gamal/dt-ali-gamal-site**. Sign in with the GitHub account that owns this repository, then:

- **Cases** — add a case (name, category, images, description), edit one, or delete one. Images upload straight from the phone.
- **Videos** — add a video (title, short description, the video file, a cover image), edit one, or delete one. Both files upload straight from the phone and the video plays in the site's own player. Keep a video short (about a minute) and under 25 MB: the site is free hosting with a 1 GB limit and GitHub refuses single files over 100 MB.
- **Page text → About & Contact** — the About paragraphs, the My Cases intro, the contact page intro and every contact link.

Saving commits to this repository. GitHub Actions rebuilds and the live site updates in about a minute. The editor configuration lives in `.pages.yml`.

## How it is built

```
content/cases/*.json   one file per case
content/videos/*.json  one file per video
content/site.json      about text + contact links
templates/case.html    the case page template (markers in <!--@...--> comments)
index.html cases.html about.html contact.html videos.html   page templates
css/ js/ assets/       design, fonts, images
admin/                 a small page that links to the editor
build.mjs              generates dist/
```

`node build.mjs` writes `dist/`: one page per case at `cases/<file-name>.html`, plus the five main pages. `.github/workflows/deploy.yml` runs it on every push and publishes `dist/` to GitHub Pages.

Videos: `content/videos/*.json` holds the entries and the files live in `assets/video/`. While there are no entries the My Videos page shows the three sample clips; the first entry replaces them.

Categories are fixed: Crown, Bridge, Full Arch, Implant-Supported Restorations, Veneer. The site groups cases by category in that order; `order` decides the sequence inside a group (lower first).
