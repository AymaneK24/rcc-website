import Investigation from "@/components/Investigation";
import { Logo } from "@/components/icons";
import LiveDemo from "@/components/LiveDemo";
import Nav from "@/components/Nav";
import QuickstartTabs from "@/components/QuickstartTabs";
import Recorder from "@/components/Recorder";
import { docs, REPO_URL } from "@/lib/site";

const DOES = [
  "Reads metrics, logs, and cluster state every few seconds",
  "Turns them into a short list of problems: firing alerts, crash loops, out-of-memory kills, failed rollouts",
  "Investigates with up to 10 read-only queries and writes the root cause with evidence",
  "Alerts your team on Slack, Teams, Google Chat, or email",
];

const NEVER = [
  "Write to your systems: there's no code that can",
  "Run commands: runbooks are steps for people",
  "Put action buttons in alert messages",
  "Read Kubernetes Secrets",
];

const FEATURES: [group: string, items: [string, string][]][] = [
  ["Watching", [
    ["Golden signals", "Latency, traffic, errors, and saturation for every service, including Spring, NGINX ingress, JVM, container, database, and queue metrics when they exist."],
    ["Grouped problems", "Problems that start together are listed under their likely cause, so you fix the database instead of chasing five alerts from the services that depend on it."],
    ["Quiet false alarms", "Mark a false alarm or expected behavior once, choose how long that label lasts, and stop being paged for it."],
  ]],
  ["Responding", [
    ["Alerts with findings", "Critical alerts can start an investigation automatically, so the email or Slack message already says what it found."],
    ["Runbooks", "Step-by-step fixes shown as a pipeline and checked off one at a time. AI drafts need a review. Nothing runs them."],
    ["Projects and PDF reports", "Group the sources behind one system and see how often each problem returns, how long it lasts, and what tends to happen after a deployment."],
  ]],
  ["Running it", [
    ["Cost limits", "Tokens, cost, and time for every investigation, a monthly budget, and a token limit per investigation."],
    ["Offline servers", "Install with no internet access, using a local model through Ollama and your own certificates. Nothing leaves your network."],
    ["Company sign-in", "Email invitations, single sign-on with OIDC, security policies, and an exportable audit log. Each installation has its own database and secrets."],
  ]],
];

const CHECKS: [string, string][] = [
  ["Numbers", "A latency of 840 ms in the answer has to be 840 ms in Prometheus."],
  ["Queries", "A cited query that fails or returns nothing is flagged."],
  ["Other explanations", "The full report has to say what else could explain it, and why that's less likely."],
  ["Missing evidence", "The model is allowed to answer “unknown”, and you're warned when an answer ignores an active problem."],
];

const INTEGRATIONS: [string, string[]][] = [
  ["Metrics", ["Prometheus", "Amazon Managed Prometheus", "Azure Managed Prometheus", "Google Managed Prometheus", "Amazon CloudWatch", "Azure Monitor"]],
  ["Logs and cluster", ["Loki", "Kubernetes", "Alertmanager", "CI/CD webhooks"]],
  ["AI models", ["Ollama", "Claude", "Gemini"]],
  ["Alerts", ["Slack", "Microsoft Teams", "Google Chat", "Email"]],
  ["Sign-in and storage", ["OIDC single sign-on", "PostgreSQL", "SQLite"]],
];

// The number is the first role, from left to right, that can do it.
const ROLES = ["Viewer", "Engineer", "Admin", "Owner"];
const CAN: [string, number][] = [
  ["See status, shared reports, and shared answers", 0],
  ["Investigate, run queries, and edit panels and projects", 1],
  ["Follow and write runbooks, generate reports, record verdicts", 1],
  ["Read every investigation and the audit log", 2],
  ["Manage connections, AI settings, alerts, and members", 2],
  ["Set security policies and single sign-on", 3],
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
  return (
    <>
      <Nav />
      <main id="main">
        <div className="hero" id="top">
          <div className="wrap hero-copy">
            <h1>Ask why it broke and get the evidence</h1>
            <div>
              <p>An open-source AI SRE agent that runs on your own servers. It investigates incidents in Prometheus, Loki, and Kubernetes with read-only tools, and checks every answer against your data before you see it.</p>
              <div className="actions">
                <a className="btn btn-primary" href="#quickstart">Get started</a>
                <a className="btn" href="#demo">Try the live demo</a>
              </div>
            </div>
          </div>
          <Recorder />
        </div>

        <section id="why" className="wrap why">
          <h2>It can read everything you connect. It can&apos;t change any of it.</h2>
          <div className="why-text">
            <p>At 3am, the hard part isn&apos;t fixing the problem. It&apos;s finding it across dashboards, logs, and pods. Root Cause Console keeps a live list of what&apos;s wrong, and when you ask why, an AI model works through your systems the way an SRE would. People decide what to change.</p>
          </div>
          <div><h3>What it does</h3><ul className="lines">{DOES.map((d) => <li key={d}>{d}</li>)}</ul></div>
          <div><h3>What it never does</h3><ul className="lines">{NEVER.map((d) => <li key={d}>{d}</li>)}</ul></div>
        </section>

        <section id="demo" className="wrap">
          <div className="head">
            <h2>Try the console</h2>
            <p>This is the real interface, running in your browser. A database upgrade has just broken payments at Kestrelle, a simulated online shop. Open the investigation, check the evidence, or ask your own question. Nothing you do here is saved or sent anywhere.</p>
          </div>
          <LiveDemo />
        </section>

        <section id="how" className="wrap">
          <div className="head">
            <h2>How an investigation runs</h2>
            <p>You watch every call as it happens. This is what each step produced for the incident in the demo.</p>
          </div>
          <Investigation />
        </section>

        <section id="checks" className="wrap side">
          <div>
            <h2>What gets checked, and what can&apos;t be</h2>
            <p>AI models sound confident even when they&apos;re wrong, so the console checks the answer against your systems before you rely on it.</p>
            <p>The checks catch made-up numbers and failed queries. They can&apos;t prove a diagnosis is right, which is why the evidence is always shown next to the answer.</p>
          </div>
          <dl className="defs">{CHECKS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </section>

        <section id="features" className="wrap">
          <h2>What else is in the console</h2>
          <div className="features">
            {FEATURES.map(([group, items]) => (
              <div key={group}>
                <h3>{group}</h3>
                <dl>{items.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
              </div>
            ))}
          </div>
        </section>

        <section id="integrations" className="wrap side">
          <div>
            <h2>Connect what you already have</h2>
            <p>Start with one source. Logs or a cluster work on their own, without any metrics, and the model is only offered tools for what&apos;s connected.</p>
          </div>
          <dl className="connect">{INTEGRATIONS.map(([g, items]) => <div key={g}><dt>{g}</dt><dd>{items.join(", ")}</dd></div>)}</dl>
        </section>

        <section id="quickstart" className="install">
          <div className="wrap side">
            <div>
              <h2>Run it on your own server</h2>
              <p>You need a server with Docker. The setup script asks a few questions, writes your secrets, and prints your first password.</p>
              <p>Want to see it find a failure? Apply the shop simulation to any cluster and ask why payment is crash-looping.</p>
            </div>
            <QuickstartTabs />
          </div>
        </section>

        <section id="teams" className="wrap">
          <div className="head">
            <h2>Who can do what</h2>
            <p>Investigations are private until you share them.</p>
          </div>
          <table className="roles">
            <thead><tr><td />{ROLES.map((r) => <th key={r} scope="col">{r}</th>)}</tr></thead>
            <tbody>{CAN.map(([what, from]) => (
              <tr key={what}>
                <th scope="row">{what}</th>
                {ROLES.map((r, i) => <td key={r}>{i >= from ? <><i aria-hidden="true" /><span className="sr-only">Yes</span></> : <span className="sr-only">No</span>}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </section>

        <section id="community" className="wrap side">
          <div>
            <h2>Open source, under Apache 2.0</h2>
            <p>Use it commercially, change it, and distribute it. It&apos;s the same license as Prometheus and Kubernetes, with an explicit patent grant. You can read all the code that touches your monitoring.</p>
          </div>
          <ul className="links">{COMMUNITY.map(([href, title, text]) => <li key={title}><a href={href}>{title}</a><span>{text}</span></li>)}</ul>
        </section>

        <section id="faq" className="wrap side">
          <h2>Questions</h2>
          <div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <div className="foot-grid">
            <div>
              <a className="brand" href="#top"><Logo />Root Cause Console</a>
              <p>An open-source, self-hosted AI SRE agent.</p>
            </div>
            <div><h3>Product</h3><ul>
              <li><a href="#demo">Live demo</a></li><li><a href="#how">How it works</a></li><li><a href="#features">Features</a></li><li><a href="#quickstart">Quick start</a></li>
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
