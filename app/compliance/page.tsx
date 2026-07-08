"use client";

import { TicketsView } from "@/components/tickets-view";

export default function CompliancePage() {
  return (
    <TicketsView
      title="Compliance Queue"
      description="Review responses that require compliance attention before account action proceeds."
      fixedFilters={{ escalation: "Compliance" }}
      hideFilters={["escalation"]}
    />
  );
}
