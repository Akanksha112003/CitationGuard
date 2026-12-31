import type { SourceDocument } from '@citationguard/engine';

interface Example {
  name: string;
  source?: string;
  documents?: SourceDocument[];
  answer: string;
  context?: string;
}

export type ExampleKey = 'atlas' | 'incident' | 'procurement' | 'interview';

export const examples: Record<ExampleKey, Example> = {
  atlas: {
    name: 'Atlas quick tour',
    source: 'Project Atlas launched in 2022 with 12 engineers and an initial budget of $500,000.',
    answer: 'Project Atlas launched in 2022. Project Atlas launched with 15 engineers. The initial budget for Project Atlas was $500,000. Microsoft acquired Project Atlas in 2024.',
  },
  incident: {
    name: 'Incident review across three reports',
    context: 'Check a draft summary against an incident report, a status update, and monitoring notes. Watch for the difference between the first improvement and full recovery.',
    documents: [
      {
        id: 'harbor-review', name: 'Incident review.txt',
        text: 'The incident started at 09:12 UTC on April 18. Harbor Checkout was fully restored after 28 minutes. The team isolated the failing queue consumer and switched routing to the backup worker pool. No accepted payments were lost during the Harbor Checkout incident. The next action is to review queue retry behavior with the platform team.',
      },
      {
        id: 'harbor-status', name: 'Customer status update.txt',
        text: 'During the Harbor Checkout incident, a mitigation began at 09:26 UTC. Some customers saw improvement 14 minutes after the incident began. That first improvement did not mark full recovery for Harbor Checkout. The status page was updated after the engineering team confirmed recovery.',
      },
      {
        id: 'harbor-metrics', name: 'Recovery monitoring notes.txt',
        text: 'After Harbor Checkout recovered, its 95th percentile response time was 410 milliseconds. Median response time was 180 milliseconds in the same window. The monitoring team tracked both response time and successful payment completion. The team will repeat the same sampling during the next scheduled exercise.',
      },
    ],
    answer: 'Harbor Checkout recovered completely after 14 minutes. After recovery, Harbor Checkout had a 95th percentile latency of 410 milliseconds. A DNS provider outage caused the Harbor Checkout incident.',
  },
  procurement: {
    name: 'Procurement handoff with conflicting records',
    context: 'Compare a signed agreement with a budget worksheet and two operational records. The records disagree on backup retention.',
    documents: [
      {
        id: 'cedar-agreement', name: 'Signed agreement.txt',
        text: 'The signed Cedar Archive agreement caps first-year spending at $48,000. The Cedar Archive agreement explicitly excludes premium support. The customer can submit tickets during normal business hours. The agreement covers the first contract year and applies to production accounts.',
      },
      {
        id: 'cedar-worksheet', name: 'Planning worksheet.txt',
        text: 'The Cedar Archive planning team initially forecast $55,000 for the first year. The worksheet recorded the planning assumption before contract negotiations. The finance team uses signed agreements to confirm approved commitments. The preliminary estimate includes an allowance for services that were never ordered.',
      },
      {
        id: 'cedar-runbook', name: 'Operations runbook.txt',
        text: 'Cedar Archive production backups are retained for 90 days. The backup job runs each night. Operations records restoration drills separately. The production retention rule applies to all backups created by the standard job.',
      },
      {
        id: 'cedar-audit', name: 'Production audit record.txt',
        text: 'Cedar Archive production backups are retained for 60 days. This finding applies to backups created by the standard job. The audit reviewed the production account settings. The auditor asked the operations team to reconcile the finding with the runbook.',
      },
    ],
    answer: 'The signed Cedar Archive contract limits first-year spending to $48,000. The signed Cedar Archive contract includes premium support. Cedar Archive retains production backups for 90 days.',
  },
  interview: {
    name: 'Northstar migration readiness review',
    context: 'A draft executive summary mixes pilot results, rollout approval, backup retention, and a savings claim. Check it against seven synthetic internal records.',
    documents: [
      {
        id: 'northstar-approval', name: 'Signed rollout decision.txt',
        text: 'The release board approved the Northstar Migration EU pilot. Northstar Migration is not approved for a global rollout. The restricted approval covers only the EU pilot tenant list. A new board decision is required before adding North American or Asian production tenants. The board asked teams to keep the wider rollout plan in draft status.',
      },
      {
        id: 'northstar-proposal', name: 'Draft rollout proposal.txt',
        text: 'The Northstar Migration proposal describes a possible rollout in Europe, North America, and Asia. The timeline is a planning estimate and depends on regional sign-off. The draft sequence puts the pilot before larger customer groups. The project office will update dates after the release board meets.',
      },
      {
        id: 'northstar-load', name: 'Pilot load-test report.txt',
        text: 'During the EU pilot load test, Northstar Migration recorded a p95 response time of 182 milliseconds and a median response time of 76 milliseconds. The test used traffic replay and excluded rollback exercises. Results represent a 45-minute observation window.',
      },
      {
        id: 'northstar-quality', name: 'Pilot write-quality report.txt',
        text: 'The Northstar Migration EU pilot recorded a 99.96% successful write rate against a 99.95% release threshold. The team measured completed writes at the service boundary. Retries were tracked in a separate metric so the write-success and retry figures could be reviewed independently.',
      },
      {
        id: 'northstar-runbook', name: 'Production backup runbook.txt',
        text: 'Northstar Migration production backups are retained for 30 days. The runbook applies to automatically scheduled snapshots in the production environment. Manual snapshots follow a separate review process. Operations must update the runbook when a retention policy changes.',
      },
      {
        id: 'northstar-audit', name: 'Production settings audit.txt',
        text: 'Northstar Migration production backups are retained for 14 days. The audit finding applies to automatically scheduled snapshots in the production environment. The auditor recorded the effective settings rather than the policy document. The reliability team must reconcile the difference before expanding the rollout.',
      },
      {
        id: 'southbridge-test', name: 'Southbridge control benchmark.txt',
        text: 'The Southbridge Migration team ran a separate EU readiness exercise on a replicated staging workload. Southbridge uses a different storage service and was included as a comparison. Its operational sign-off is tracked separately from the Northstar decision. The next comparison will use the same synthetic traffic replay.',
      },
    ],
    answer: 'Northstar Migration has approval for a global rollout. Northstar Migration recorded 182 milliseconds of p95 latency in the EU pilot load test. The Northstar Migration EU pilot achieved a successful write rate of 99.96%. Northstar Migration keeps production backups for 30 days. Northstar Migration reduced annual hosting costs by 22%.',
  },
};
