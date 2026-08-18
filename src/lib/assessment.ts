export type AnswerOption = { label: string; value: number };
export type Question = {
  id: string;
  text: string;
  options: AnswerOption[];
};
export type Component = {
  key: string;
  column:
    | "risk_identification"
    | "legal_awareness"
    | "compliance_monitoring"
    | "role_based_profiling"
    | "third_party_vetting"
    | "governance_structures"
    | "policies_procedures"
    | "reporting_redress"
    | "technological_safeguards"
    | "continuous_review";
  title: string;
  weight: number;
  max: number;
  questions: Question[];
};

const yn = (yes: number) => [
  { label: "Yes", value: yes },
  { label: "No", value: 0 },
];

export const COMPONENTS: Component[] = [
  {
    key: "c1",
    column: "risk_identification",
    title: "Risk Identification",
    weight: 15,
    max: 15,
    questions: [
      { id: "c1q1", text: "Is the facility registered with ODPC?", options: yn(5) },
      {
        id: "c1q2",
        text: "Are all data processors registered?",
        options: [
          { label: "All", value: 5 },
          { label: "Some", value: 3 },
          { label: "None", value: 0 },
        ],
      },
      {
        id: "c1q3",
        text: "Is there a maintained register of data controllers and processors?",
        options: yn(5),
      },
    ],
  },
  {
    key: "c2",
    column: "legal_awareness",
    title: "Legal Awareness",
    weight: 10,
    max: 10,
    questions: [
      {
        id: "c2q1",
        text: "Have staff received Data Protection Act training within the last year?",
        options: yn(5),
      },
      { id: "c2q2", text: "Is training mandatory for new employees?", options: yn(5) },
    ],
  },
  {
    key: "c3",
    column: "compliance_monitoring",
    title: "Compliance Monitoring",
    weight: 10,
    max: 10,
    questions: [
      { id: "c3q1", text: "Are privacy audits conducted quarterly?", options: yn(5) },
      { id: "c3q2", text: "Are compliance scorecards maintained?", options: yn(5) },
    ],
  },
  {
    key: "c4",
    column: "role_based_profiling",
    title: "Role-Based Risk Profiling",
    weight: 10,
    max: 10,
    questions: [
      { id: "c4q1", text: "Are users assigned access based on roles?", options: yn(5) },
      { id: "c4q2", text: "Are high-risk users periodically reviewed?", options: yn(5) },
    ],
  },
  {
    key: "c5",
    column: "third_party_vetting",
    title: "Third-Party Vetting",
    weight: 10,
    max: 10,
    questions: [
      { id: "c5q1", text: "Are vendors assessed before engagement?", options: yn(5) },
      { id: "c5q2", text: "Are data agreements signed after vendor successful vetting?", options: yn(5) },
    ],
  },
  {
    key: "c6",
    column: "governance_structures",
    title: "Governance Structures",
    weight: 10,
    max: 10,
    questions: [
      { id: "c6q1", text: "Has a Data Protection Officer (DPO) been appointed?", options: yn(5) },
      { id: "c6q2", text: "Are escalation procedures documented?", options: yn(5) },
    ],
  },
  {
    key: "c7",
    column: "policies_procedures",
    title: "Policies & Procedures",
    weight: 10,
    max: 10,
    questions: [
      { id: "c7q1", text: "Are SOPs available for data access?", options: yn(3) },
      { id: "c7q2", text: "Are SOPs available for storage?", options: yn(3) },
      { id: "c7q3", text: "Are SOPs available for disposal?", options: yn(4) },
    ],
  },
  {
    key: "c8",
    column: "reporting_redress",
    title: "Reporting & Redress",
    weight: 10,
    max: 10,
    questions: [
      { id: "c8q1", text: "Is there an incident reporting mechanism?", options: yn(5) },
      { id: "c8q2", text: "Is anonymous whistleblowing available?", options: yn(5) },
    ],
  },
  {
    key: "c9",
    column: "technological_safeguards",
    title: "Technological Safeguards",
    weight: 10,
    max: 10,
    questions: [
      { id: "c9q1", text: "Is data encrypted?", options: yn(5) },
      { id: "c9q2", text: "Are audit logs maintained?", options: yn(5) },
    ],
  },
  {
    key: "c10",
    column: "continuous_review",
    title: "Continuous Review",
    weight: 5,
    max: 5,
    questions: [{ id: "c10q1", text: "Is the framework reviewed biannually?", options: yn(5) }],
  },
];

export function riskLevel(total: number): "Low" | "Moderate" | "High" | "Critical" {
  if (total >= 80) return "Low";
  if (total >= 60) return "Moderate";
  if (total >= 40) return "High";
  return "Critical";
}

export function riskColor(level: string): string {
  switch (level) {
    case "Low":
      return "var(--success)";
    case "Moderate":
      return "var(--warning)";
    case "High":
      return "var(--danger)";
    default:
      return "var(--critical)";
  }
}
