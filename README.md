# DT. Ali Gamal — portfolio site

Static site, no framework. Content lives in JSON files in the repo; a small build step turns it into plain HTML.

## Editing

Everything is edited from the site itself at **/admin** (Decap CMS). Log in with the email and password for the site, then:

- **Cases** — add a case (name, category, images, description), edit one, or delete one. Images upload straight from the phone.
- **Page text → About & Contact** — the About paragraphs, the My Cases intro, the contact page intro and every contact link.

Saving in the admin commits to this repository. Netlify rebuilds and the live site updates in about a minute.

## How it is built

```
content/cases/*.json   one file per case
content/site.json      about text + contact links
templates/case.html    the case page template (markers in <!--@...--> comments)
index.html cases.html about.html contact.html videos.html   page templates
css/ js/ assets/       design, fonts, images
admin/                 the CMS page and its config
build.mjs              generates dist/
```

`node build.mjs` writes `dist/`: one page per case at `cases/<file-name>.html`, plus the five main pages. Netlify runs it on every push (`netlify.toml`) and publishes `dist/`.

Categories are fixed: Crown, Bridge, Full Arch, Implant-Supported Restorations, Veneer. The site groups cases by category in that order; `order` decides the sequence inside a group (lower first).
