const COLUMNS = [
  { label: "Traditional LMS", type: "traditional" },
  { label: "InsiteX LMS", type: "insitehub" },
  { label: "Proxa Labs AI Platform", type: "insitehub" },
];

const ROWS = [
  { label: "SCORM / AICC content delivery", values: [true, true, true] },
  { label: "Credential + audit trail", values: ["partial", true, true] },
  { label: "Veeva integration", values: ["partial", true, true] },
  { label: "Enterprise SSO + RBAC", values: [true, true, true] },
  { label: "Agentic AI content creation (Forge)", values: [false, false, true] },
  { label: "AI roleplay assessment (Stage)", values: [false, false, true] },
  { label: "Behavioral certification (Trace)", values: [false, false, true] },
  { label: "Closed-loop gap remediation", values: [false, false, true] },
  {
    label: "Best for",
    values: [
      "Teams without pharma compliance needs",
      "Teams that need a reliable LMS today",
      "Teams with an AI mandate now",
    ],
    emphasis: true,
  },
];

const FLOWS = [
  { from: "InsiteX", to: "Cue", body: "Existing learner records flow from InsiteX into Cue adaptive pathways. No data migration." },
  { from: "Forge", to: "InsiteX Library", body: "Forge-generated content publishes straight into your InsiteX content library. Teams keep working in the LMS they already know." },
  { from: "Stage", to: "InsiteX Records", body: "Stage assessment outcomes log to InsiteX as completion and competency records, audit-ready." },
];

function ComparisonValue({ value, columnType, emphasis }) {
  if (value === true) {
    return <span className={columnType === "insitehub" ? "comparison-yes" : "comparison-yes comparison-yes-dark"} role="img" aria-label="Yes">✓</span>;
  }
  if (value === false) {
    return <span className="comparison-no" role="img" aria-label="No">—</span>;
  }
  if (value === "partial") {
    return <span className="comparison-partial">partial</span>;
  }
  return <span className={emphasis ? "upgrade-best-for" : "comparison-text"}>{value}</span>;
}

export default function UpgradeComparison({ eyebrow, heading, lead }) {
  return (
    <section className="section section-light">
      <div className="mw">
        <div className="upgrade-comparison-header">
          {eyebrow && <div className="t-eyebrow">{eyebrow}</div>}
          {heading && <h2 className="t-h2">{heading}</h2>}
          {lead && <p className="t-lead">{lead}</p>}
        </div>

        <div className="upgrade-comparison-shell">
          {/* A real table, so that search engines and AI assistants can read which answer
              belongs to which product; the grid styles lay it out as before. */}
          <table className="comparison-rail upgrade-comparison-table">
            <thead>
              <tr className="comparison-rail-head">
                <th scope="col" className="comparison-rail-cell comparison-rail-feature-label">Capability</th>
                {COLUMNS.map(column => (
                  <th key={column.label} scope="col" className={column.type === "insitehub" ? "comparison-rail-cell comparison-rail-col-head comparison-rail-col-head-insitehub" : "comparison-rail-cell comparison-rail-col-head"}>
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(row => (
                <tr key={row.label} className={row.emphasis ? "comparison-rail-row upgrade-best-row" : "comparison-rail-row"}>
                  <th scope="row" className="comparison-rail-cell comparison-rail-feature-label">{row.label}</th>
                  {row.values.map((value, index) => (
                    <td key={COLUMNS[index].label} className="comparison-rail-cell">
                      <ComparisonValue value={value} columnType={COLUMNS[index].type} emphasis={row.emphasis} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <div className="upgrade-flow-strip">
            <div className="t-eyebrow">When You Upgrade</div>
            <h3>Your InsiteX data flows into the AI Platform natively.</h3>
            <div className="upgrade-flow-grid">
              {FLOWS.map(flow => (
                <div key={flow.from + flow.to} className="upgrade-flow-card">
                  <div className="upgrade-flow-route">
                    <span>{flow.from}</span>
                    <span>→</span>
                    <span>{flow.to}</span>
                  </div>
                  <p>{flow.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
