import Film from "@/components/Film";
import { Logo } from "@/components/icons";
import Nav from "@/components/Nav";
import QuickstartTabs from "@/components/QuickstartTabs";
import Shot from "@/components/Shot";
import Story from "@/components/Story";
import { DEMO_URL, docs, REPO_URL } from "@/lib/site";

const STATEMENT = "At 3am, most of the work is finding the problem. It's somewhere across dashboards, logs, and pods. Root Cause Console reads all of them, finds the cause, and shows you the evidence.";

const NEVER: [string, string][] = [
  ["No writes", "There's no code in it that can change your systems."],
  ["No commands", "Runbooks are steps for people to follow."],
  ["No action buttons", "Alert messages tell you what happened. That's all they do."],
  ["No Secrets", "Its Kubernetes account can't read them."],
];

const SPECS: [string, React.ReactNode][] = [
  ["Metrics", "Prometheus, Amazon Managed Prometheus, Azure Managed Prometheus, Google Managed Prometheus, Amazon CloudWatch, Azure Monitor"],
  ["Logs and cluster", "Loki, Kubernetes, Alertmanager, CI/CD webhooks"],
  ["AI models", "Ollama on your own server, Claude, or Gemini. Monthly budget and a token limit per investigation."],
  ["Alerts", "Slack, Microsoft Teams, Google Chat, and email. Related problems are sent together, and false alarms can be silenced for as long as you choose."],
  ["Roles", (
    <dl className="roles" id="teams">
      <div><dt>Viewer</dt><dd>Sees status, shared reports, and shared answers</dd></div>
      <div><dt>Engineer</dt><dd>Also investigates, runs queries, writes runbooks, and generates reports</dd></div>
      <div><dt>Admin</dt><dd>Also manages connections, alerts, and members, and reads the audit log</dd></div>
      <div><dt>Owner</dt><dd>Also sets security policies and single sign-on</dd></div>
    </dl>
  )],
  ["Sign-in", "Email invitations and OIDC single sign-on"],
  ["Storage", "PostgreSQL or SQLite, on your server"],
  ["Runs on", "Docker Compose or Kubernetes, with or without internet access"],
  ["License", "Apache 2.0"],
];

const FAQ = [
  ["Is it free?", "Yes. It's open source under the Apache License 2.0, including for commercial use. The only costs are your server and, if you choose an API model like Claude or Gemini, that provider's usage."],
  ["Can it change or break my systems?", "No. The console has no code that writes to your systems. The model only gets read-only tools for metrics, logs, and Kubernetes, the Kubernetes account can't read Secrets, and runbooks are instructions for people."],
  ["Which AI models can I use?", "Ollama on your own server, or Claude or Gemini with an API key. Choose per installation, and set a monthly budget and a token limit per investigation."],
  ["Where does my data go?", "It stays on your server, in your database. With Ollama, nothing leaves your network. With an API model, the context of each investigation is sent to that provider, and you can see the exact text sent."],
  ["Do I need Prometheus?", "No. Loki logs or a Kubernetes cluster work on their own. Each source you add gives the model more evidence and more tools."],
  ["How accurate is it?", "That depends on the model and on what your sources can show. No accuracy score ships with the software. Instead, it includes a benchmark of known failures so you can measure a model against your own incidents before trusting it."],
  ["Is the live demo the real product?", "The console is: the same interface, queries, and answer checks. The shop it watches is simulated, and the AI model's replies are scripted, so you see how an investigation works, not how well a particular model does. To judge a model, run the benchmark or connect your own systems."],
];

const COMMUNITY = [
  [REPO_URL, "Star the repository", "Follow releases and see what's changing"],
  [`${REPO_URL}/issues`, "Report a bug or request a feature", "Say what you did, what you expected, and what happened"],
  [`${REPO_URL}/pulls`, "Contribute code", "Run ruff and pytest, then open a pull request"],
  [docs("SECURITY.md"), "Report a vulnerability", "Privately, following the security policy"],
];

export default function Home() {
  const words = STATEMENT.split(" ");
  return (
    <>
      <Nav />
      <main id="main">
        <div className="hero" id="top">
          <h1>Ask why it broke and get the evidence</h1>
          <p>An open-source AI SRE agent that runs on your own servers.</p>
          <div className="actions" id="demo">
            <a className="btn btn-primary" href="#quickstart">Get started</a>
            <a className="btn" href={DEMO_URL}>Try the live demo</a>
          </div>
          <Film />
        </div>

        <section id="why" className="statement">
          <p>{words.map((w, i) => <span key={i} style={{ "--i": i / words.length } as React.CSSProperties}>{w} </span>)}</p>
        </section>

        <section id="how" className="wrap">
          <h2>How it finds the cause</h2>
          <Story />
        </section>

        <section id="checks" className="readonly">
          <div className="wrap">
            <h2>It can read everything you connect. It can&apos;t change any of it.</h2>
            <dl>{NEVER.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
          </div>
        </section>

        <section id="features" className="wrap">
          <h2>Built for the whole shift</h2>
          <div className="tiles">
            <article className="tile full">
              <div><h3>The state of production, at a glance</h3><p>Latency, traffic, errors, and saturation, with whatever is out of range in red.</p></div>
              <Shot name="signals" w={3091} h={587} alt="Golden signals: latency 5.18 s, traffic 518 requests a second, errors 38.9%, saturation 70.2%" />
            </article>
            <article className="tile big">
              <div><h3>Runbooks your team checks off</h3><p>One step at a time, together. AI can draft one from an incident, and a person reviews it before anyone follows it.</p></div>
              <Shot name="runbook" w={1999} h={1250} alt="A four-step runbook with two steps done and the third in progress" />
            </article>
            <article className="tile small">
              <div><h3>Charts and PDF reports</h3><p>Every answer keeps its charts, and downloads as a PDF for the incident review.</p></div>
              <Shot name="chart" w={882} h={678} alt="Chart of database connections dropping from about 45 to almost none" />
            </article>
            <article className="tile full">
              <div><h3>Your choice of model</h3><p>With Ollama, nothing leaves your network. With Claude or Gemini, you see the exact text that&apos;s sent and what it costs.</p></div>
              <Shot name="models" w={3091} h={342} alt="Choosing between Ollama, Claude, and Gemini" />
            </article>
          </div>
        </section>

        <section id="quickstart" className="wrap install">
          <h2>Run it on your own server</h2>
          <p className="sub">You need a server with Docker. The setup script writes your secrets and prints your first password.</p>
          <QuickstartTabs />
        </section>

        <section id="integrations" className="wrap">
          <h2>Tech specs</h2>
          <dl className="specs">{SPECS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </section>

        <section id="community" className="wrap open">
          <h2>Free, and open source</h2>
          <p className="sub">Apache 2.0, the same license as Prometheus and Kubernetes. Use it at work, change it, and read all the code that touches your monitoring.</p>
          <ul>{COMMUNITY.map(([href, title, text]) => <li key={title}><a href={href}>{title}</a><span>{text}</span></li>)}</ul>
        </section>

        <section id="faq" className="wrap">
          <h2>Questions</h2>
          <div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <p className="foot-note">Product images and the film show the console watching a simulated online shop. The AI model&apos;s replies in them are scripted.</p>
          <div className="foot-grid">
            <div>
              <a className="brand" href="#top"><Logo />Root Cause Console</a>
              <p>An open-source, self-hosted AI SRE agent.</p>
            </div>
            <div><h3>Product</h3><ul>
              <li><a href={DEMO_URL}>Live demo</a></li><li><a href="#how">How it works</a></li><li><a href="#features">Features</a></li><li><a href="#quickstart">Quick start</a></li>
            </ul></div>
            <div><h3>Docs</h3><ul>
              <li><a href={docs("app/docs/introduction.md")}>Introduction</a></li><li><a href={docs("docs/DEPLOY.md")}>Deployment</a></li>
              <li><a href={docs("app/docs/ai-models.md")}>AI models</a></li><li><a href={docs("docs/ARCHITECTURE.md")}>Architecture</a></li>
            </ul></div>
            <div><h3>Project</h3><ul>
              <li><a href={REPO_URL}>GitHub</a></li><li><a href={docs("LICENSE")}>License</a></li>
              <li><a href={docs("SECURITY.md")}>Security</a></li><li><a href="https://github.com/AymaneK24">Aymane KENBOUCH</a></li>
            </ul></div>
          </div>
          <div className="foot-legal">
            <span>Copyright 2026 Aymane KENBOUCH. Licensed under the Apache License, Version 2.0.</span>
            <span>Prometheus, Kubernetes, and other names are trademarks of their owners.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
