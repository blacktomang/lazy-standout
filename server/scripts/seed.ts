import { db } from "../src/db.ts";
import { hashPassword } from "../src/auth.ts";
import { ensureCv, saveCv } from "../src/services/cv.ts";
import { createApplication, updateApplication } from "../src/services/applications.ts";

const DEMO_EMAIL = "demo@resumemate.dev";
const DEMO_PASSWORD = "resumemate-demo";

const masterCv = `# Alex Rivera — Senior Backend Engineer

## Contact
- Email: alex.rivera@example.com
- Location: Austin, TX

## Summary
Backend engineer with 8 years of experience building distributed services, APIs, and data pipelines. Strong in Go, TypeScript, PostgreSQL, and AWS. Comfortable leading projects from design to production.

## Skills
- Languages: Go, TypeScript, Python, SQL
- Frameworks: Node.js, Express, FastAPI
- Infrastructure: Docker, Kubernetes, Terraform, AWS (ECS, S3, RDS, SQS)
- Data: PostgreSQL, Redis, Kafka
- Observability: Prometheus, Grafana, OpenTelemetry
- Practices: gRPC, REST, CI/CD, event-driven architecture

## Experience
### Senior Backend Engineer — Northwind Logistics (2021–present)
- Designed and shipped a gRPC-based shipment-tracking service handling 20k requests/min.
- Led migration from REST to gRPC for internal services, cutting p99 latency by 30%.
- Built CI/CD pipelines in GitHub Actions and managed Kubernetes clusters on EKS.
- Added OpenTelemetry tracing and dashboards, reducing MTTR by 40%.

### Backend Engineer — BrightCart (2018–2021)
- Built REST APIs for a multi-tenant e-commerce platform using TypeScript and Express.
- Managed PostgreSQL schema migrations and query tuning for tables with 50M+ rows.
- Deployed containerized services with Docker and maintained Terraform modules.

## Education
B.S. Computer Science — University of Texas at Austin (2014–2018)
`;

const sampleApplications = [
  {
    jobUrl: "https://example.com/jobs/cloud-infra",
    source: "example-board",
    company: "Northstar Cloud",
    role: "Staff Backend Engineer",
    jdText:
      "We are looking for a Staff Backend Engineer with deep expertise in Go, gRPC, Kubernetes, and observability. You will own distributed services, mentor engineers, and drive reliability across our platform.",
    jdResponsibilities: [
      "Design distributed backend services",
      "Mentor engineers and lead technical decisions",
      "Improve reliability and observability",
    ],
    jdRequirements: ["Go", "gRPC", "Kubernetes", "OpenTelemetry", "Distributed systems"],
    status: "scored" as const,
    matchScore: 82,
    matchNotes:
      "Strong backend and infrastructure fit. Missing explicit mention of mentoring scope at staff level.",
    gapAnalysis:
      "JD emphasizes OpenTelemetry and staff-level mentorship; CV covers OpenTelemetry but underplays formal mentoring and reliability ownership.",
    tags: ["backend", "staff"],
  },
  {
    jobUrl: "https://example.com/jobs/api-platform",
    source: "example-board",
    company: "Finchpay",
    role: "Backend Engineer — API Platform",
    jdText:
      "Finchpay is hiring a backend engineer to build REST and gRPC APIs, tune PostgreSQL, and deploy on AWS. Experience with TypeScript, Docker, and event-driven architecture is a plus.",
    jdResponsibilities: [
      "Build and maintain API platform services",
      "Optimize PostgreSQL queries",
      "Deploy services to AWS",
    ],
    jdRequirements: ["TypeScript", "PostgreSQL", "AWS", "Docker", "gRPC"],
    status: "applied" as const,
    matchScore: 90,
    matchNotes:
      "Excellent match across API, PostgreSQL, AWS, and Docker. Minor gap on event-driven architecture examples.",
    gapAnalysis:
      "CV mentions event-driven architecture in skills but lacks a concrete Kafka or SQS project example.",
    coverLetter:
      "Dear Finchpay team,\n\nI am excited to apply for the Backend Engineer — API Platform role. My experience building REST and gRPC services on AWS, tuning PostgreSQL, and shipping with Docker aligns directly with the platform work you are describing.\n\nAlex",
    tags: ["backend", "fintech"],
  },
  {
    jobUrl: "https://example.com/jobs/payments",
    source: "example-board",
    company: "VaultPay",
    role: "Senior Software Engineer",
    jdText:
      "VaultPay needs a senior engineer to build resilient payment services in Go, work with Kafka and PostgreSQL, and instrument everything with Prometheus and Grafana.",
    jdResponsibilities: [
      "Build resilient payment processing services",
      "Instrument services with Prometheus and Grafana",
      "Work with Kafka and PostgreSQL",
    ],
    jdRequirements: ["Go", "Kafka", "PostgreSQL", "Prometheus", "Grafana"],
    status: "interviewing" as const,
    matchScore: 86,
    matchNotes:
      "Strong Go and observability background. Kafka listed as a skill but not demonstrated in project bullets.",
    interviewStage: "technical" as const,
    interviewPrep:
      "Expect questions on exactly-once delivery semantics, Kafka consumer groups, and payment idempotency. Prepare a story about tuning PostgreSQL under load.",
    tags: ["fintech", "payments"],
  },
  {
    jobUrl: "https://example.com/jobs/platform",
    source: "example-board",
    company: "Stackline",
    role: "Platform Engineer",
    jdText:
      "We are building an internal developer platform on Kubernetes and Terraform. Looking for someone with strong AWS, CI/CD, and observability experience.",
    jdResponsibilities: [
      "Build internal developer platform tooling",
      "Manage Kubernetes clusters",
      "Own CI/CD and Terraform modules",
    ],
    jdRequirements: ["Kubernetes", "Terraform", "AWS", "CI/CD", "Observability"],
    status: "offer" as const,
    matchScore: 93,
    matchNotes:
      "Nearly perfect platform fit. Strong Kubernetes, Terraform, AWS, and CI/CD evidence.",
    tags: ["platform", "offer"],
  },
  {
    jobUrl: "https://example.com/jobs/data-infra",
    source: "example-board",
    company: "Lumen Data",
    role: "Data Platform Engineer",
    jdText:
      "Lumen Data is hiring a Data Platform Engineer to build streaming pipelines with Kafka, Flink, and Python. Strong distributed systems background required.",
    jdResponsibilities: [
      "Build streaming data pipelines",
      "Operate Kafka and Flink clusters",
      "Own data reliability and monitoring",
    ],
    jdRequirements: ["Kafka", "Python", "Flink", "Distributed systems"],
    status: "rejected" as const,
    matchScore: 61,
    matchNotes:
      "Relevant backend and Kafka skills, but Flink and deep Python data engineering are missing.",
    rejectionReason: "Missing hands-on Flink and streaming analytics experience.",
    learnings: "Add a concrete streaming pipeline example or gain Flink exposure.",
    tags: ["data", "rejected"],
  },
  {
    jobUrl: "https://example.com/jobs/ml-backend",
    source: "example-board",
    company: "Vectorly",
    role: "ML Backend Engineer",
    jdText:
      "We need an ML backend engineer to serve models with Python and FastAPI, build feature stores, and work with large datasets.",
    jdResponsibilities: [
      "Serve machine learning models",
      "Build feature stores",
      "Work with large datasets",
    ],
    jdRequirements: ["Python", "FastAPI", "ML serving", "Feature stores"],
    status: "rejected" as const,
    matchScore: 44,
    matchNotes:
      "Backend experience is strong but Python and ML infrastructure are not central to the CV.",
    rejectionReason: "Profile skews toward product backend rather than ML serving.",
    learnings: "Only pursue ML backend roles if a Python/ML serving story is added to the CV.",
    tags: ["ml", "rejected"],
  },
  {
    jobUrl: "https://example.com/jobs/observability",
    source: "example-board",
    company: "Telemetry Labs",
    role: "Observability Engineer",
    jdText:
      "We are looking for an observability-focused engineer with OpenTelemetry, Prometheus, Grafana, and distributed tracing experience.",
    jdResponsibilities: [
      "Own observability infrastructure",
      "Build dashboards and alerting",
      "Drive adoption of distributed tracing",
    ],
    jdRequirements: ["OpenTelemetry", "Prometheus", "Grafana", "Distributed tracing"],
    status: "saved" as const,
    matchScore: null,
    matchNotes: null,
    tags: ["observability"],
  },
];

function seed(): void {
  db.prepare("DELETE FROM users WHERE email = ?").run(DEMO_EMAIL);

  const result = db
    .prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)")
    .run(DEMO_EMAIL, hashPassword(DEMO_PASSWORD));
  const userId = Number(result.lastInsertRowid);

  ensureCv(userId);
  saveCv(userId, masterCv);

  for (const application of sampleApplications) {
    const created = createApplication(userId, application);
    updateApplication(userId, created.id, {
      matchScore: application.matchScore,
      matchNotes: application.matchNotes,
      gapAnalysis: "gapAnalysis" in application ? application.gapAnalysis : undefined,
      coverLetter: "coverLetter" in application ? application.coverLetter : undefined,
      interviewStage: "interviewStage" in application ? application.interviewStage : undefined,
      interviewPrep: "interviewPrep" in application ? application.interviewPrep : undefined,
      rejectionReason: "rejectionReason" in application ? application.rejectionReason : undefined,
      learnings: "learnings" in application ? application.learnings : undefined,
    });
  }

  console.log("Seed complete.");
  console.log(`Demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`Seeded ${sampleApplications.length} applications for user id ${userId}.`);
}

seed();
