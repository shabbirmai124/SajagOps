# SAJAGOPS

Fire and life-safety evidence assurance for multi-site property operators.

## Run locally

Requirements: Node.js 20 or later.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Current implementation

The first release is a responsive, interactive frontend prototype using clearly illustrative sample portfolio data. It includes a portfolio overview, evidence inbox with search, review status updates, local file selection, maintenance schedule actions, notifications, and responsive navigation.

Files selected through the upload dialog are represented in the browser session only. The application does not yet upload files to a server or persist records across reloads. Authentication, tenant isolation, database storage, malware scanning, document extraction, email ingestion, and production reporting require backend services and security configuration before real customer data is used.

Evidence states describe record handling only. Accepted evidence is not a legal compliance determination or a fire-safety certification.
