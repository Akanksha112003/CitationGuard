import type { SourceDocument } from '@citationguard/engine';

interface Example {
  name: string;
  source?: string;
  documents?: SourceDocument[];
  answer: string;
  context?: string;
}

export const examples: Record<'atlas' | 'incident' | 'procurement', Example> = {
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
};
