# SMS Intelligence

A Next.js operations console for debt-collection SMS response classification. The system combines weighted keyword scoring, optional Gemini AI fallback, configurable CRM/API integrations, live file processing, and a per-response ticketing workflow.

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

On first run the app initializes a starter configuration for vendors, classifications, keywords, and CRM integration templates.

## Operating Flow

1. Open **Processing Dashboard** and create an intake batch, or upload a CSV from **File Intake**.
2. Watch rows classify by keyword rules and AI fallback when Gemini is configured.
3. High-confidence opt-out responses can trigger linked CRM integrations.
4. Open **Response Tickets** to review messages, add remarks, change status, flag, assign, escalate, or manually trigger actions.
5. Switch role from the top bar to review Compliance or Operations queues.
6. Use the admin configuration screens to manage vendors, classifications, and integrations.

## Optional Gemini AI Fallback

Create `.env.local`:

```bash
GEMINI_API_KEY=your_key_here
```

Without a key the app runs in keyword-only mode.

## Features

- **Processing dashboard**: stats, live progress, cancellation, and file detail drawer
- **File Intake**: watched folder (`data/inbox`) plus manual CSV upload
- **Response Tickets**: filters, detail drawer, remarks, status workflow, flagging, assignment, and escalation
- **Compliance and Operations queues**: role-scoped escalated tickets
- **Configuration**: vendors, classification thresholds, keyword weights, and tokenized integration templates
- **Role switcher**: Admin, Agent, Compliance, and Operations views

## Data Storage

Application data is stored in `data/db.json`. Ingested CSVs go to `data/inbox` and move to `data/processed` when complete.

## Reset Workspace

Click **Reset workspace** on the dashboard, or:

```bash
curl -X POST http://localhost:3000/api/reset
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint |
