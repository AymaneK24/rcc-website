# rootcauseconsole.online

The website for [Root Cause Console](https://github.com/AymaneK24/SRE-AI-Agent), the open-source AI SRE agent.
Built with Next.js as a static site and hosted on GitHub Pages.

- `/` is the landing page, with the fluted-glass hero.
- `/demo/` is a live demo: the console's real interface, running in the browser against data recorded from a real
  installation. Nothing is sent anywhere. See [How the demo works](#how-the-demo-works).

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # writes the static site to ./out
npm start          # serves ./out to check the production build
```

Node 20.9 or newer.

## Deploy to GitHub Pages with rootcauseconsole.online

The workflow in `.github/workflows/deploy.yml` builds and publishes the site on every push to `main`.

### 1. Push this project to a new repository

```bash
git remote add origin https://github.com/AymaneK24/rootcauseconsole-site.git
git push -u origin main
```

### 2. Turn on Pages

In the repository, go to **Settings > Pages** and set **Source** to **GitHub Actions**.
Then open the **Actions** tab and run **Deploy to GitHub Pages**, or push a commit.

### 3. Verify the domain (recommended)

In your GitHub account, go to **Settings > Pages > Add a domain**, enter `rootcauseconsole.online`, and add the
TXT record GitHub shows you at your domain registrar. This stops anyone else from claiming the domain on GitHub.

### 4. Point the domain at GitHub

At your registrar's DNS settings for `rootcauseconsole.online`, remove any existing A, AAAA, or parking records for
the root and `www`, then add:

| Type  | Name | Value                  |
|-------|------|------------------------|
| A     | @    | 185.199.108.153        |
| A     | @    | 185.199.109.153        |
| A     | @    | 185.199.110.153        |
| A     | @    | 185.199.111.153        |
| AAAA  | @    | 2606:50c0:8000::153    |
| AAAA  | @    | 2606:50c0:8001::153    |
| AAAA  | @    | 2606:50c0:8002::153    |
| AAAA  | @    | 2606:50c0:8003::153    |
| CNAME | www  | aymanek24.github.io    |

### 5. Set the custom domain

In the repository, go to **Settings > Pages > Custom domain**, enter `rootcauseconsole.online`, and save.
With a GitHub Actions deployment this setting is what counts; the `public/CNAME` file is kept only for reference.

When the DNS check passes, tick **Enforce HTTPS**. The certificate can take up to 24 hours to appear.

Check DNS from a terminal: `dig rootcauseconsole.online +short` should list the four 185.199.x.153 addresses.

## How the demo works

`public/demo/` is the console's own front end (`app/static` from the main repository), unchanged, plus three files:

- `demo-data.js`: API responses recorded from a real installation of the console, watching a simulated incident at
  "Kestrelle", a sample shop. A database upgrade breaks payments, payments-api crash-loops, and checkout fails.
- `demo-backend.js`: stands in for the server. It answers the interface's `fetch` and live-stream calls from the
  recording, moves every timestamp forward so the incident is always happening now, and replays a recorded
  investigation, tool calls and answer checks included, when a visitor asks a question. Changes aren't saved.
- `tour.js`: the guided tour card and the demo banner. `?step=N` opens a step, `?embed=1` hides the banner
  (used by the landing page frame), and `?tour=off` hides the tour.

### Refreshing the demo after the app changes

`tools/demo-recorder/` holds the scripts that made the recording. They run the real console against small fake
Prometheus, Loki, Kubernetes, and Ollama servers, fill it with the Kestrelle scenario through its API, record every
response a browser needs, and rebuild `public/demo/`. See `tools/demo-recorder/README.md`.

## License

Apache License 2.0, like Root Cause Console.
