# Project Overview

## Overview

This web application helps independent service providers and businesses create, send, and manage service quotations and invoices, while giving clients a place to review documents, submit payment proof, and follow project milestones. Providers can bring clients onto the platform by emailing a quote or invoice; clients can also invite a provider, creating a service request. Clients and providers can communicate in project-specific chat, receive no-reply email and in-app notifications, and collaborate on milestone updates. Payments are made outside the platform: clients submit proof of payment, and providers verify it.

## Goals

1. Let service providers create, preview, and send service quotations and invoices as PDFs.
2. Let clients securely view documents and connected projects, and register or sign in to accept a quotation or take other actions.
3. Support quote negotiation through linked revisions, comments, acceptance, rejection, and expiry.
4. Let providers define payment conditions and generate invoices based on the accepted quotation’s plan.
5. Give clients and providers a shared project timeline for milestones, feedback, files, and approval.
6. Record external payments using invoice references and uploaded proof, with provider verification.
7. Keep clients informed through in-app notifications and no-reply email notifications.
8. Support a single account that can switch between client and provider roles, with separate profiles for each role.

## Core User Flows

### Provider sends a quotation or invoice to a client

1. Party A registers as a service provider and creates a provider/business profile.
2. Party A creates a quotation or invoice, reviews it, and sends it to Party B’s email address.
3. The email includes a PDF of the document and a link to view it.
4. Party B verifies the invited email address to view the specific document. View-only guest access expires three calendar days after the invitation is sent and can be revoked earlier.
5. To accept a quotation or perform other actions, Party B registers or signs in using the invited email address.
6. If Party B requests changes, the parties discuss the relevant version in comments. Party A may send a new, linked quotation version before the client accepts.
7. Party B accepts or rejects the quotation. Acceptance locks the accepted version.
8. An accepted quotation starts the project timeline and generates invoices according to the payment conditions in the quotation.
9. For an invoice, Party B may submit payment proof and an external transaction reference. Party A reviews and verifies the payment.

### Client invites a provider

1. Party B creates or uses a client profile and sends an invitation to Party A.
2. The invitation creates a service request for a quotation or invoice.
3. Party A accepts the invitation by registering or signing in.
4. Party A responds to the request by sending the appropriate quotation or invoice.
5. The parties continue through the document, payment, and project flows described above.

### Project timeline and milestones

1. After a quotation is accepted, Party A creates and publishes project milestones.
2. Party A posts milestone updates, which may include descriptions, dates, checklists, photos, files, and links.
3. Party B receives an in-app notification and, where configured, a no-reply email notification.
4. Party B reviews the milestone and can approve it, comment, request changes, or skip it.
5. A requested change reopens the milestone. Party A cannot mark a milestone complete on Party B’s behalf.
6. Party B has three calendar days from the milestone’s submission for review to respond.
7. If the deadline passes without approval, the milestone remains unapproved. Whether the next milestone can proceed depends on the payment conditions in the quotation. A milestone that depends on an unmet payment condition is paused; a milestone without that dependency may proceed.

## Features

### Accounts and profiles

- One account per email address.
- Separate client and provider profiles within an account, with role switching.
- A provider account represents one business or service provider.
- No staff, coworker, or project-member accounts.
- Clients can access projects connected to them; providers can access their own client projects.

### Quotations

- Service quotations only; not quotations for goods or commodities.
- Configurable fields for service description, scope, exclusions, assumptions, estimated duration, rates, expenses, tax, validity period, and payment terms.
- Fields may be optional or configured for different service types.
- One selected currency per quotation. Currency may change during negotiation.
- Tax is entered manually.
- Quotation forms can be reviewed before sending.
- Sent quotations are preserved as records. Party A may supersede a sent quotation before acceptance, including when Party B has already viewed it. Revisions are linked to the previous version.
- Party B can accept or reject a quotation, or request changes through comments.
- Rejected or expired quotations end as individual quotations; Party A may send a new one.

### Invoices and external payments

- Service invoices only; no invoices for goods or commodities.
- An invoice can be a standalone payment request for work about to start or work that is complete, without requiring a project timeline.
- A quotation can define invoice generation after acceptance, at specified milestones, and at completion.
- Each invoice has a unique platform-generated payment reference.
- Party B can submit more than one payment against an invoice.
- Payment is made externally. The platform does not initiate or process payments.
- Party B can upload proof of payment and enter external transaction details.
- Party A verifies submitted payments. The system distinguishes submitted proof from verified payment.

### Project timelines and milestones

- Timelines contain milestones with descriptions, dates, checklists, photos, files, and links.
- Party A publishes milestone updates; Party B can comment, approve, request changes, or skip.
- Party B’s approval is required to mark a milestone complete.
- Milestone review deadlines are three calendar days from submission.
- Payment dependencies between milestones follow the accepted quotation’s plan.
- Project-specific chat is separate from the milestone timeline.

### Invitations and access

- Providers invite clients by sending a quotation or invoice.
- Clients can invite providers, creating a service request for a quotation or invoice.
- No general-purpose invitations to coworkers, teams, or other project members.
- Email verification is required for view-only guest access.
- Guest access is limited to the invited document or project, expires three calendar days after the invitation is sent, and can be revoked earlier.
- View-only guest access does not include project attachments or interactive actions.
- Registration or sign-in is required to accept quotations and use other project actions.

### Notifications and PDFs

- Quotation and invoice emails include a PDF.
- Email notifications are no-reply messages with links back to the application.
- In-app notifications and email notifications cover quotations, invoices, milestone updates, and chat activity.
- Notifications do not accept replies or actions by email; users follow the link and act in the application.
- The application provides live in-app updates using WebSockets.

### Records and history

- Parties cannot delete project records.
- Sent documents and project history are preserved.
- Corrected quotations are represented as linked versions rather than edits to an accepted quotation.
- Sensitive credentials may be hidden.
- Disputes are resolved outside the platform; the application preserves relevant project history and comments but does not adjudicate disputes.

## In Scope

- A web application for service providers and their clients.
- Laravel/PHP monolithic application with a React interface.
- MySQL database and Laravel Reverb for real-time updates.
- VPS-first deployment.
- Provider and client registration, role switching, and separate profiles.
- Provider-to-client invitations through quotations and invoices.
- Client-to-provider invitations that create service requests.
- Service quotations, linked pre-acceptance revisions, and service invoices.
- PDF generation and email delivery.
- Email verification and time-limited, revocable, view-only access.
- Project timelines, milestones, comments, approvals, change requests, skips, and project-specific chat.
- External payment references, proof submissions, and provider payment verification.
- In-app and no-reply email notifications.
- Manual tax entry and selection of one currency per document.
- Initial load testing for 100 simultaneous signed-in users and 100 open WebSocket connections.

## Out of Scope

- Processing or holding payments.
- Verifying external bank transfers automatically.
- Accounting integrations.
- Inventory management or sales of goods and commodities.
- Scheduling and time tracking.
- Contract management.
- Mobile applications.
- Team, coworker, or project-member invitations.
- In-platform dispute adjudication, refunds, or binding dispute outcomes.
- Automatic tax calculation.
- Currency conversion or exchange-rate calculations.
- In-app actions or replies through email.

## Success Criteria

1. A provider can register, create a provider profile, build a service quotation or invoice, preview it, and send it to a client.
2. The recipient receives the document by email as a PDF and can view the invited item after verifying the invited email address.
3. View-only guest access expires three calendar days after the invitation is sent and can be revoked earlier. Guest access does not expose project attachments or allow actions.
4. A client must register or sign in with the invited email address before accepting a quotation.
5. A client can request changes or reject a quotation; a provider can issue a linked replacement only before the quotation is accepted.
6. The accepted quotation is preserved and its payment conditions determine when invoices are generated.
7. A client can submit multiple payment proofs against an invoice, and the provider can mark each submission as verified or not verified.
8. A provider can publish milestone updates, and a client can comment, approve, request changes, or skip a milestone.
9. Milestones are never treated as approved solely because the three-calendar-day review deadline passes.
10. The system pauses a later milestone when its required payment condition is unmet and allows progression when the quotation plan does not make that payment a dependency.
11. Project chat and notifications are scoped to the relevant project. Email notifications are no-reply messages linking back to the application.
12. Clients cannot access unrelated projects, and providers cannot access projects belonging to other providers.
13. The application passes load tests for 100 simultaneous signed-in users and 100 open WebSocket connections.
14. The application runs as a VPS-deployed Laravel monolith with React, MySQL, and Reverb.