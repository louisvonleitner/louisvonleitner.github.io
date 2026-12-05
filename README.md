# Personal website

Static site — plain HTML, CSS and JS, no build step.

```
index.html              main page (about, research, experience, projects, skills, writing, contact)
assets/css/style.css    all styles; colours are CSS variables at the top
assets/js/main.js       animations, dark mode, scroll effects
articles/template.html  starting point for new articles
projects/<name>/        project pages (e.g. projects/best-pokemon/, the Pokémon data story)
```

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy to GitHub Pages

1. Create a repo named `louisvonleitner.github.io` (serves at `https://louisvonleitner.github.io`), or any other name (serves at `https://louisvonleitner.github.io/<repo>`).
2. Push these files to the `main` branch.
3. In the repo: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root**.

## Editing

- **Add a project:** in `index.html`, copy an `<article class="card ...">` block in the Projects section. Colour variants: `card--sage`, `card--rose`, `card--lavender`, `card--sky`.
- **Add a project page:** create `projects/<name>/index.html` (copy `projects/best-pokemon/index.html` for the layout, figures, tables and callouts), keep its images next to it, and link it from a project card.
- **Add an article:** copy `articles/template.html` to `articles/my-slug.html`, write it, then add a `<li class="post reveal">` entry in the Writing section (an example is commented out there) and remove the "coming soon" item.
- **Change colours:** edit the variables at the top of `style.css` (light theme in `:root`, dark in `[data-theme="dark"]` and the `prefers-color-scheme` block).
- **Rotating hero words:** the `words` array in `main.js`.
