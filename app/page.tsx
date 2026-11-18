import FlutedGlass from "@/components/FlutedGlass";
import { ArrowOut, Icon, Logo } from "@/components/icons";
import LiveDemo from "@/components/LiveDemo";
import Nav from "@/components/Nav";
import Reveal from "@/components/Reveal";
import QuickstartTabs from "@/components/QuickstartTabs";
import Terminal from "@/components/Terminal";
import { docs, REPO_URL } from "@/lib/site";

const FEATURES: { icon: string; title: string; text: string; size?: "feature" | "wide" }[] = [
  { icon: "signals", size: "feature", title: "Golden signals at a glance", text: "Latency, traffic, errors, and saturation for every service, including Spring, NGINX ingress, JVM, container, database, and queue metrics when they exist." },
  { icon: "root", size: "feature", title: "One root, many symptoms", text: "Problems that start together are grouped with their likely cause, so you fix the database instead of chasing five alerts from the services that depend on it." },
  { icon: "runbook", title: "Runbook workflows", text: "Step-by-step fixes shown as a pipeline and checked off one at a time. AI drafts need a review. Nothing runs them." },
  { icon: "alert", title: "Alerts that arrive with findings", text: "Critical alerts can start an investigation automatically, so the email or Slack message already says what it found." },
  { icon: "projects", title: "Projects and PDF reports", text: "Group the sources behind one system and see how often each problem returns, how long it lasts, and what tends to happen after a deployment." },
  { icon: "noise", title: "Less alert noise", text: "Mark false alarms and expected behavior once, choose how long that label lasts, and stop being paged for it." },
  { icon: "cost", title: "Cost you can see", text: "Tokens, cost, and time for every investigation, a monthly budget, and a token limit per investigation." },
  { icon: "offline", title: "Works without internet", text: "Install on servers with no internet access, with a local model through Ollama and your own certificates." },
  { icon: "teams", size: "wide", title: "Built for teams", text: "Email invitations, four roles, private investigations you can choose to share, single sign-on with OIDC, security policies, and an exportable audit log." },
  { icon: "lock", size: "wide", title: "Your server, your keys", text: "Each installation belongs to one company, with its own database and secrets. Run the model on your own hardware with Ollama and nothing leaves your network." },
];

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

const STEPS = [
  ["Your question goes with the live context", "The model starts with what's wrong right now: problems with their diagnosis, firing alerts, down targets, golden signals, and recent deployments."],
  ["The console gathers the first evidence", "Before the model starts, it runs the obvious queries itself: a crashing pod's error lines, its Kubernetes description, the chart of a signal out of range."],
  ["The model investigates", "It picks read-only tools, up to 4 per round and 10 in total, and never runs the same call twice."],
  ["It answers with a cause and a confidence", "A short answer or a full report, with evidence charts and a PDF for the incident review."],
  ["The console checks the answer", "Every number it quotes is compared with your data, and every query it cites is run again."],
];

const CHECKS: { title: string; text: string; warn?: boolean }[] = [
  { title: "Cited numbers are compared with your data", text: "A latency of 840 ms in the answer has to be 840 ms in Prometheus." },
  { title: "Cited queries are run again", text: "A query that fails or returns nothing is flagged." },
  { title: "A competing explanation is required", text: "The full report has to say what else could explain it, and why it's less likely." },
  { title: "“Unknown” is an accepted answer", text: "When the evidence isn't there, the model is allowed to say so, and you're warned when an answer ignores an active problem.", warn: true },
];

const INTEGRATION_ICONS = ["metrics", "logs", "models", "bell", "key"];

const INTEGRATIONS: [string, string[]][] = [
  ["Metrics", ["Prometheus", "Amazon Managed Prometheus", "Azure Managed Prometheus", "Google Managed Prometheus", "Amazon CloudWatch", "Azure Monitor"]],
  ["Logs and cluster", ["Loki", "Kubernetes", "Alertmanager", "CI/CD webhooks"]],
  ["AI models", ["Ollama", "Claude", "Gemini"]],
  ["Alerts", ["Slack", "Microsoft Teams", "Google Chat", "Email"]],
  ["Sign-in and storage", ["OIDC single sign-on", "PostgreSQL", "SQLite"]],
];

const ROLES = [
  ["Viewer", "Sees status, saved charts, shared reports, and the question and answer of shared investigations."],
  ["Engineer", "Also investigates, runs queries, edits panels and projects, generates reports, records verdicts, and follows and writes workflows."],
  ["Admin", "Also manages connections, AI settings, alerts, and members, reads all investigations and the audit log, and reviews workflows."],
  ["Owner", "Also manages security policies and single sign-on."],
];

const FAQ = [
  ["Is it free?", "Yes. It's open source under the Apache License 2.0, including for commercial use. The only costs are your server and, if you choose an API model like Claude or Gemini, that provider's usage."],
  ["Can it change or break my systems?", "No. The console has no code that writes to your systems. The model only gets read-only tools for metrics, logs, and Kubernetes, the Kubernetes account can't read Secrets, and runbooks are instructions for people."],
  ["Which AI models can I use?", "Ollama on your own server, or Claude or Gemini with an API key. Choose per installation, and set a monthly budget and a token limit per investigation."],
  ["Where does my data go?", "It stays on your server, in your database. With Ollama, nothing leaves your network. With an API model, the context of each investigation is sent to that provider, and you can see the exact text sent."],
  ["Do I need Prometheus?", "No. Loki logs or a Kubernetes cluster work on their own. Each source you add gives the model more evidence and more tools."],
  ["How accurate is it?", "That depends on the model and on what your sources can show. No accuracy score ships with the software. Instead, it includes a benchmark of known failures so you can measure a model against your own incidents before trusting it."],
  ["Is the live demo the real product?", "Yes. It's the console's own interface, running in your browser against data recorded from a real installation watching a simulated incident. Investigations replay what the real agent did, including its tool calls and the answer checks."],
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
        {/* Hero */}
        <div className="hero" id="top">
          <FlutedGlass preset="hero" />
          <div className="hero-grid" aria-hidden="true" />
          <div className="wrap">
            <h1>Ask why it broke and get the evidence</h1>
            <p className="lede">An open-source AI SRE agent that runs on your own servers. It investigates incidents in Prometheus, Loki, and Kubernetes with read-only tools, and checks every answer against your data before you see it.</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#quickstart">Get started</a>
              <a className="btn btn-ghost" href="#demo">Try the live demo</a>
            </div>
          </div>
        </div>

        {/* Works with */}
        <section className="works" aria-label="Works with">
          <div className="wrap works-in">
            <p>Works with the monitoring you already run</p>
            <ul>{["Prometheus", "Loki", "Kubernetes", "Amazon CloudWatch", "Azure Monitor", "Alertmanager"].map((n) => <li key={n}>{n}</li>)}</ul>
          </div>
        </section>

        {/* Read-only promise */}
        <section id="why">
          <div className="wrap" data-reveal>
            <div className="promise-head">
              <h2>An on-call engineer that looks at everything and touches nothing.</h2>
              <div>
              <p className="lede">At 3am, the hard part isn&apos;t fixing the problem. It&apos;s finding it across dashboards, logs, and pods. Root Cause Console does that search for you: it keeps a live list of what&apos;s wrong, and when you ask why, an AI model works through your systems the way an SRE would.</p>
              <p className="lede">It&apos;s an agent with a person in the loop. It can read every source you connect. People decide what to change.</p>
              </div>
            </div>
            <div className="ledger">
              <div className="does">
                <span className="tag"><Icon name="eye" /></span>
                <h3>What it does</h3>
                <ul>
                  {DOES.map((d) => <li key={d}><Icon name="check" strokeWidth={2.25} /><span>{d}</span></li>)}
                </ul>
              </div>
              <div className="never">
                <span className="tag"><Icon name="shield" /></span>
                <h3>What it never does</h3>
                <ul>
                  {NEVER.map((d) => <li key={d}><Icon name="x" strokeWidth={2.25} /><span>{d}</span></li>)}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Live demo */}
        <section id="demo">
          <div className="wrap" data-reveal>
            <h2>See it from the inside</h2>
            <p className="lede">This is the real console, not screenshots. Click around: a database upgrade has just broken payments at Kestrelle, a sample online shop. Open the investigation, check the evidence, or ask your own question and watch the agent work.</p>
            <LiveDemo />
            <p className="demo-note">Sample data recorded from a real installation. Nothing you do in the demo is saved or sent anywhere.</p>
          </div>
        </section>

        {/* How an investigation runs */}
        <section id="how">
          <div className="wrap" data-reveal>
            <h2>How an investigation runs</h2>
            <p className="lede">Ask in plain words. The model chooses what to check, reads the results, and decides the next step, and you watch every call as it happens.</p>
            <div className="investigate-grid">
              <ol className="steps">
                {STEPS.map(([t, p]) => <li key={t}><h3>{t}</h3><p>{p}</p></li>)}
              </ol>
              <Terminal />
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features">
          <div className="wrap" data-reveal>
            <h2>Everything an SRE team needs around the agent</h2>
            <div className="caps">
              {FEATURES.map((f) => (
                <div key={f.title} className={`cap${f.size ? ` ${f.size}` : ""}`}>
                  <span className="ic"><Icon name={f.icon} /></span>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Answer checks */}
        <section id="checks">
          <div className="wrap checks" data-reveal>
            <div>
              <h2>Every answer is checked before you trust it</h2>
              <p className="lede">AI models are confident even when they&apos;re wrong. So after the model answers, the console checks its work against your real systems and tells you what didn&apos;t hold up.</p>
              <p className="note">Checks catch made-up numbers and failed queries. They can&apos;t prove a diagnosis is right, which is why the evidence is always shown next to the answer.</p>
            </div>
            <div className="check-card">
              <ul>
                {CHECKS.map((c) => (
                  <li key={c.title} className={c.warn ? "warn" : undefined}>
                    <span className="mark">{c.warn ? <Icon name="alertCircle" strokeWidth={2} /> : <Icon name="check" strokeWidth={2.25} />}</span>
                    <div><b>{c.title}</b><span>{c.text}</span></div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Integrations */}
        <section id="integrations">
          <div className="wrap" data-reveal>
            <h2>Connect what you already have</h2>
            <p className="lede">Tools are offered to the model only for what&apos;s connected. Logs or a cluster work on their own, without any metric source.</p>
            <div className="integrations">
              {INTEGRATIONS.map(([group, items], i) => (
                <div key={group}><div className="ih"><span><Icon name={INTEGRATION_ICONS[i]} /></span><h3>{group}</h3></div><ul className="chips">{items.map((i) => <li key={i}>{i}</li>)}</ul></div>
              ))}
            </div>
          </div>
        </section>

        {/* Quick start */}
        <section id="quickstart">
          <div className="wrap qs" data-reveal>
            <div>
              <h2>Run it on your own server</h2>
              <p className="lede">You need a server with Docker. The setup script asks a few questions, writes your secrets, and prints your first password.</p>
              <p className="lede">Want to see it find a real failure? Apply the shop simulation to any cluster and ask why payment is crash-looping.</p>
            </div>
            <QuickstartTabs />
          </div>
        </section>

        {/* Roles */}
        <section id="teams">
          <div className="wrap" data-reveal>
            <h2>Four roles, clear limits</h2>
            <p className="lede">Investigations are private until you share them. Admins see what everything costs. Owners control sign-in and security policies.</p>
            <table className="roles">
              <tbody>{ROLES.map(([r, d], i) => (
                <tr key={r}>
                  <th scope="row"><span><i aria-hidden="true">{ROLES.map((_, j) => <b key={j} className={j <= i ? "on" : undefined} />)}</i>{r}</span></th>
                  <td>{d}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>

        {/* Open source */}
        <section id="community">
          <div className="wrap oss" data-reveal>
            <div>
              <h2>Open source, in the open</h2>
              <p className="lede">Root Cause Console is free to use, change, and run in production, for any company. Read the code that touches your monitoring, and help shape where it goes next.</p>
              <div className="license-box"><span className="ic"><Icon name="scale" /></span><strong>Apache License 2.0</strong><span>The same license as Prometheus and Kubernetes. Use it commercially, modify it, and distribute it, with an explicit patent grant.</span></div>
            </div>
            <div className="oss-links">
              {COMMUNITY.map(([href, title, text]) => (
                <a key={title} href={href}><b>{title}</b><span>{text}</span><ArrowOut /></a>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq">
          <div className="wrap faq-grid" data-reveal>
            <h2>Questions</h2>
            <div className="faq">
              {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
            </div>
          </div>
        </section>

        {/* Final call to action */}
        <div className="band">
          <div className="wrap band-in" data-reveal>
            <Logo />
            <h2>Find the cause before the next page</h2>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#quickstart">Get started</a>
              <a className="btn btn-ghost" href={REPO_URL}>Star on GitHub</a>
            </div>
          </div>
        </div>
      </main>

      <footer>
        <div className="wrap">
          <div className="foot-grid">
            <div>
              <a className="brand" href="#top"><Logo />Root Cause Console</a>
              <p>The open-source AI SRE agent that reads, investigates, and never touches.</p>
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
      <Reveal />
    </>
  );
}
