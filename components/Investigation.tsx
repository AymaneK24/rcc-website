/*
 * How an investigation runs: each step next to what it produced for the demo incident.
 * The calls, results, and checks are the ones in public/demo/demo-data.js, shortened.
 */
type Call = [name: string, args: string, result: React.ReactNode];

const Calls = ({ items }: { items: Call[] }) => (
  <ul className="calls">
    {items.map(([name, args, result], i) => <li key={i}><code><b>{name}</b> {args}</code><span>{result}</span></li>)}
  </ul>
);

const STEPS: { title: string; text: string; made: React.ReactNode }[] = [
  {
    title: "You ask, and the current state goes with it",
    text: "The model starts with what's wrong right now: open problems with their diagnosis, firing alerts, down targets, golden signals, and recent deployments.",
    made: <blockquote>Why are checkout requests failing?</blockquote>,
  },
  {
    title: "The console gathers the first evidence",
    text: "Before the model starts, the console runs the obvious queries itself: a crashing pod's error lines, its Kubernetes description, the chart of a signal out of range.",
    made: <Calls items={[
      ["query_logs", "shop, errors, last 30 min", <>could not connect to payments-db:5432: <em>connection refused</em></>],
      ["run_range_query", "up, payments-api-0", <>went from 1 to <em>0</em> at 23:08</>],
    ]} />,
  },
  {
    title: "The model investigates",
    text: "It picks read-only tools, up to 4 per round and 10 in total, and never runs the same call twice.",
    made: <Calls items={[
      ["get_kubernetes_state", "problems in shop", <>payments-api <em>CrashLoopBackOff</em>, 14 restarts, exit code 1</>],
      ["get_kubernetes_state", "services in shop", <>payments-db selector matches <em>0 pods</em></>],
      ["get_recent_changes", "payments", "23:05 Helm upgrade payments-db 3.7.2 to 3.8.0"],
      ["run_range_query", "pg_stat_activity_count", <>44.6 connections, then <em>almost none</em></>],
    ]} />,
  },
  {
    title: "It answers with a cause and a confidence",
    text: "You get a short answer or a full report, with evidence charts and a PDF for the incident review.",
    made: (
      <div className="answer">
        <p>Checkout is failing because payments-api can&apos;t reach its database. The payments-db Helm upgrade to 3.8.0 changed the database pod&apos;s labels, so the <code>payments-db</code> Service selects no pods, and payments-api crash-loops on start.</p>
        <p>Confidence: High</p>
      </div>
    ),
  },
  {
    title: "The console checks the answer",
    text: "Every number it quotes is compared with your data, and every query it cites is run again. If something doesn't hold up, confidence is lowered and you're told why.",
    made: (
      <dl className="verdict">
        <div><dt>Cited numbers that match the data</dt><dd>5 of 5</dd></div>
        <div><dt>Cited queries that ran again</dt><dd>1 of 1</dd></div>
        <div><dt>Other explanation considered</dt><dd>The database is down. Ruled out: its pod is running and ready.</dd></div>
      </dl>
    ),
  },
];

export default function Investigation() {
  return (
    <ol className="run">
      {STEPS.map((s) => (
        <li key={s.title}>
          <div className="run-text"><h3>{s.title}</h3><p>{s.text}</p></div>
          <div className="run-made">{s.made}</div>
        </li>
      ))}
    </ol>
  );
}
