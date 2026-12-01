# TRACE

**Product Concept, Product Requirements, MVP Blueprint, and Solid Architecture**

- **Working name:** TRACE
- **Tagline:** Your Contributions, Documented.
- **Product category:** Personal contribution record and evidence-backed portfolio
- **Primary audience for the first release:** University students working in group projects, student organizations, committees, and campus initiatives
- **Platform:** Responsive web application
- **Technology requirement:** Solid / Decentralized Web
- **Document status:** Product concept and implementation blueprint, version 1.0
- **Research checked:** 12 November 2026

> TRACE helps people keep a clear, evidence-backed record of what they actually contributed to projects and teams. The individual owns their record, can request contextual confirmation from collaborators, and can selectively share relevant contributions when applying for opportunities or presenting their experience.

---

## 1. Executive Summary

TRACE is a personal contribution record platform. It gives an individual a structured place to document work completed across different contexts: university assignments, research projects, student organizations, event committees, internships, volunteering, freelance work, and professional projects.

The product addresses a recurring gap between **doing work** and **being able to explain and substantiate that work later**. A student may have handled sponsorship outreach, coordinated logistics, designed a registration flow, analyzed survey data, prepared a proposal, or resolved an operational problem. Those activities may be spread across WhatsApp conversations, Google Drive files, Canva links, GitHub repositories, spreadsheets, meeting notes, and people's memories. A CV usually compresses them into a few self-written bullet points. Months later, the person may remember the project but struggle to reconstruct the exact scope, output, result, and evidence of their individual role.

TRACE turns meaningful work into contribution records. Each record can contain:

1. The project or activity where the work happened.
2. The individual's role and the specific work they performed.
3. The date or period of the work.
4. The output, result, or impact, where it can be stated honestly.
5. Evidence such as documents, deliverables, links, screenshots, code, or other artifacts.
6. Optional confirmation from a teammate, project lead, lecturer, supervisor, or other relevant collaborator.
7. A sharing setting chosen by the record owner.

The central product distinction is that TRACE is **not another task manager**. It is not primarily designed to assign tasks, manage deadlines, or coordinate a whole team's daily workflow. It is designed to preserve an individual's contribution history across tools and organizations, then make selected parts of that history understandable and shareable.

TRACE uses Solid so that personal contribution data can live in the user's Solid Pod rather than being locked exclusively inside TRACE's own application database. Solid provides a model for applications to access data stored in Pods according to permissions granted by the Pod owner. It also uses WebIDs as identifiers and interoperable web data formats and protocols. The Solid Project describes Pods as places where users store data and applications access that data according to authorization granted by the user. See the [Solid FAQ](https://solidproject.org/faq) and [Solid Protocol](https://solidproject.org/TR/protocol).

**Important limitation:** Solid does not prove that a contribution happened, that an attached file is authentic, or that a peer's confirmation is objectively correct. TRACE must not market a self-reported contribution as verified. It should distinguish clearly between self-reported records, records with attached evidence, and records confirmed by a named collaborator.

The recommended first release is deliberately narrow: a student can connect a Solid Pod, create a project, log a contribution, attach evidence, request confirmation from another person, and share a selected contribution or portfolio view. This vertical slice is more valuable than building a large dashboard with many unfinished features.

---

## 2. The Problem TRACE Is Solving

### 2.1 The gap between participation and a usable record

Students are asked to work in groups in courses, labs, research, organizations, committees, competitions, internships, and volunteer programs. However, the artifacts of the work usually live in separate systems and are not organized around the individual contributor.

Consider a student who is part of a campus event committee. During the preparation period, that student may:

- Draft a sponsor proposal.
- Contact and follow up with potential sponsors.
- Negotiate a media partnership.
- Prepare a budget spreadsheet.
- Coordinate a speaker's requirements.
- Resolve a registration issue.
- Help execute the event on the day.
- Prepare a post-event evaluation.

The work may be visible to different people in different places. A project lead may know about the sponsorship work, another division may know about the registration process, and the final report may only mention the committee as a whole. When the student later writes a CV, scholarship application, internship application, or portfolio, the student must reconstruct the contribution from memory and scattered artifacts.

The resulting problem is not simply that the student forgets tasks. It is that **the context, evidence, attribution, and outcome of the work are disconnected**.

### 2.2 Four problem layers

| Problem layer | What happens | Consequence |
|---|---|---|
| Attribution | A group output is visible, but the individual parts behind it are unclear. | Individual effort can be underrepresented or overstated. |
| Evidence fragmentation | Work artifacts are spread across several apps, accounts, folders, and conversations. | Reconstructing a contribution later takes time and may be impossible. |
| Weak context | A file or link exists, but it does not explain what the person did, why it mattered, or what their role was. | A portfolio becomes a pile of links rather than a convincing work narrative. |
| Self-reported credibility | A CV statement is usually written by the person making the claim. | A reviewer may have little context for assessing the claim. |

These are product hypotheses to validate with students and organization members. They should not be presented as measured prevalence or as proof that every student experiences the same severity.

### 2.3 Why this problem exists even when teams already use digital tools

The issue is not necessarily a lack of project software. Teams already use tools such as Google Drive, WhatsApp, Notion, Trello, Jira, GitHub, spreadsheets, and course platforms. These tools solve different jobs well.

The missing layer is a personal, cross-context record that connects:

- What the person claims to have done.
- Where and when the work happened.
- Which artifact supports the claim.
- Who can provide context or confirmation.
- Which parts the individual is willing to share.

A shared project tool is usually optimized around a project, team, repository, or workspace. TRACE is optimized around the individual's contribution history across many projects. It should complement existing tools, not force teams to migrate all their work into TRACE.

### 2.4 Why contribution records should be created during the work

The best time to document a contribution is close to when it happens. The context is still available, the artifact is easy to locate, and collaborators remember the work. Waiting until a CV deadline or the end of a semester creates unnecessary reconstruction work.

This is especially relevant to activities that are not automatically recorded by development tools: coordination, writing, research, communication, negotiation, logistics, facilitation, documentation, field work, and operational problem-solving.

The product must therefore make logging quick. If recording an ordinary contribution takes several minutes and requires many mandatory fields, students will stop using it. The design target should be a meaningful first entry in roughly one minute, with optional details added later.

---

## 3. Why TRACE Is Relevant to University Students

University life creates repeated, short-lived collaboration contexts. A student can be a member of a course project in one month, a committee in another, a research assistant later, and an intern during the semester break. Each context produces experience, but the evidence and memory of that experience are rarely organized into one coherent personal record.

### 3.1 Group assignments

A final group report or presentation does not always make each person's contribution obvious. One person may conduct interviews, another may clean data, another may write the analysis, and another may build the prototype. TRACE records the specific work and supporting artifacts instead of treating the final group output as the only evidence.

### 3.2 Student organizations and committees

Organization work often includes invisible or low-visibility contributions: coordinating stakeholders, handling administration, managing budgets, preparing proposals, writing broadcasts, resolving last-minute problems, maintaining documentation, and following up with external parties. These contributions are difficult to represent through a simple title such as “Staff of Division X.” TRACE can preserve specific examples of work without reducing a person to a position title.

### 3.3 Competitions, research, and community projects

A project can produce multiple outputs and involve different roles. TRACE can connect a person's work to a proposal, prototype, field report, publication, presentation, or event. It can also distinguish an individual contribution from the team's overall result.

### 3.4 Internships and professional preparation

Interns may complete a series of tasks that later become useful examples in interviews. Their work may be confidential, so the product needs selective sharing and redaction rather than forcing every record to be public. A user should be able to prepare a sanitized summary that does not expose internal files or sensitive organizational details.

### 3.5 Career and scholarship applications

Students often need to explain experience in a CV, portfolio, interview, scholarship form, or application essay. TRACE can help users retrieve accurate details and evidence rather than inventing impressive-sounding claims at the last minute. It is a source of structured material, not an automatic guarantee of selection.

### 3.6 Evidence from educational practice

Cornell University's Center for Teaching Innovation recommends that group work evaluation consider both group performance and individual contributions. It also notes that peer evaluation may reveal participation issues that instructors would otherwise not see, and that feedback during the project can help groups improve before the final evaluation. This supports the relevance of contribution visibility and peer feedback in group learning. It does **not** prove that a dedicated contribution app will automatically improve grades or eliminate unequal effort. See [How to Evaluate Group Work](https://teaching.cornell.edu/teaching-resources/active-collaborative-learning/collaborative-learning/how-evaluate-group-work).

---

## 4. Product Vision, Mission, and Positioning

### 4.1 Vision

A world where people can carry a clear, contextual, and evidence-backed record of their contributions from one team or opportunity to another.

### 4.2 Mission

Help individuals document meaningful work while it is happening, connect each contribution to supporting evidence, and share selected records with the people who need to understand them.

### 4.3 Product positioning

**TRACE is a personal contribution record, not a team task manager.**

It sits between project activity tools and professional portfolios:

- Project tools help teams plan and execute work.
- File tools store artifacts and documents.
- Professional profiles present selected experience.
- TRACE links the individual's specific contribution to context, evidence, and optional confirmation.

### 4.4 One-line description

TRACE is a personal contribution portfolio that helps students record what they did, attach proof, request collaborator confirmation, and selectively share their work across projects and organizations.

### 4.5 Brand promise

**Your work should not disappear when a project ends.**

This promise must remain grounded. TRACE can preserve records and supporting evidence, but it cannot guarantee that every contribution will be recognized by lecturers, employers, scholarship reviewers, or organizations.

---

## 5. Target Users and Initial Market

### 5.1 Beachhead audience

Do not launch by claiming TRACE is for every worker, freelancer, volunteer, student, and professional at once. Start with a narrow group that the team can reach and interview directly.

**Recommended first segment: university students who regularly participate in group projects, organizations, and committees.**

This segment is practical because:

- The team can recruit interviewees and pilot users from the campus environment.
- Students repeatedly move between projects and roles.
- The project context is familiar enough to test realistic workflows.
- The team can observe whether users actually log contributions during a project.
- The team can test peer confirmation with real collaborators.

### 5.2 Primary user profiles

| Persona | Context | Need | Main trigger to use TRACE |
|---|---|---|---|
| Active student | In several course projects and organizations. | Keep track of specific work and evidence across activities. | Wants to prepare a CV, portfolio, or application. |
| Committee member | Has a role in an event or campus initiative. | Document work that may not appear in the final event report. | Project is ending or leadership is changing. |
| Project lead | Coordinates a team. | Understand who handled which work and request contextual confirmation. | Mid-project review or final handover. |
| Internship student | Works on internal tasks and deliverables. | Preserve a safe record of experience without exposing confidential material. | Internship evaluation or job application. |
| Lecturer or supervisor | Oversees a group or project. | Provide context or confirm a contribution when appropriate. | Student requests confirmation. |

### 5.3 Users not prioritized in the first release

- Enterprise HR departments.
- Large companies with formal performance management systems.
- Schools requiring formal grading integrations.
- Freelance marketplaces and client billing systems.
- Public ranking or talent-discovery platforms.

These may be future directions, but they bring additional policy, privacy, scale, and trust requirements. They are not appropriate MVP targets for a two-person student team.

---

## 6. User Needs and Jobs to Be Done

TRACE should be evaluated through the jobs users need to complete, not through a list of fashionable features.

1. **When I finish a meaningful piece of work,** I want to record what I did and attach the relevant artifact, so that I do not have to reconstruct it months later.
2. **When I participate in a group project,** I want to distinguish my contribution from the team's final output, so that my role is represented accurately.
3. **When I need to demonstrate experience,** I want to select relevant records and share them without exposing unrelated personal data.
4. **When a collaborator can confirm my work,** I want to request contextual confirmation so that the record is not only my own description.
5. **When I leave an organization or project,** I want to retain my personal contribution history even if I lose access to the team's workspace.
6. **When an employer, lecturer, or reviewer asks about a project,** I want to retrieve the context and evidence behind my claim quickly.

---

## 7. The TRACE Solution

### 7.1 Core concept

A contribution is a structured record of a meaningful unit of work performed by a person within a project or activity.

Example:

> **Contribution:** Developed the registration workflow for a campus workshop.  
> **Project:** Introduction to Data Engineering Workshop.  
> **Role:** Registration and Participant Experience.  
> **Work performed:** Designed the registration form, structured participant data, tested confirmation emails, and prepared the attendance recap.  
> **Output:** Registration form, participant spreadsheet, and post-event recap.  
> **Evidence:** Links to the form and spreadsheet, plus a redacted screenshot.  
> **Confirmation:** Event lead confirmed the scope of work.  
> **Outcome:** 184 registrations processed. This value is included only if the team has a reliable source for it.

The product must encourage specific descriptions and evidence without pressuring users to exaggerate impact.

### 7.2 Three evidence dimensions

TRACE should display three separate dimensions rather than one misleading “verified” badge.

| Dimension | Question answered | Example states |
|---|---|---|
| Self-report status | Has the owner described the contribution? | Draft, recorded |
| Evidence status | Is there supporting material attached? | No evidence, evidence attached, evidence link unavailable |
| Peer attestation status | Has a named collaborator responded? | Not requested, pending, confirmed, partially confirmed, disputed |

A record with an attached PDF is not automatically true. A collaborator's confirmation is not independent forensic verification. The interface must preserve these distinctions.

### 7.3 Contribution record structure

Each record should support the following fields:

| Field | Required in MVP? | Description |
|---|---:|---|
| Contribution title | Yes | A concise description of the work. |
| Project reference | Yes | The project or activity to which the work belongs. |
| Work description | Yes | What the person actually did, written in concrete terms. |
| Date or period | Yes | When the work happened. |
| Role | Recommended | The user's role in the project. |
| Contribution category | Recommended | Research, development, design, coordination, writing, operations, analysis, communication, logistics, or other. |
| Output / deliverable | Recommended | Resulting artifact or outcome. |
| Evidence | Optional but encouraged | URL or file stored in the user's Pod. |
| Collaborators | Optional | Relevant teammates or supervisors. |
| Attestation | Optional | Confirmation statement from a collaborator. |
| Reflection / learning | Later | What the user learned or would improve. |
| Visibility | Yes | Private, selected collaborators, or explicitly shared. |

### 7.4 Project structure

A project groups related contribution records. A project can represent a course assignment, committee, organization program, competition, internship, research activity, or volunteer initiative.

Minimum project information:

- Project name.
- Project category.
- Short description.
- Start and end date, if known.
- User's role.
- Optional team or organization name.
- Optional collaborators.
- Visibility setting.

The MVP should not attempt to become a full shared project management workspace. Each user's personal contribution record remains owned by that user. A shared team board can be considered later if pilot users demonstrate a real need.

---

## 8. Core User Journey

### 8.1 First-time setup

1. User opens TRACE.
2. User chooses **Connect a Solid Pod**.
3. User signs in through a compatible Solid identity provider.
4. TRACE receives an authenticated Solid session and identifies the user's WebID.
5. User authorizes TRACE to access the required personal resources.
6. TRACE checks whether its data container exists in the Pod. If not, it creates the required container and initializes the user's contribution index/profile metadata.
7. User lands on an empty dashboard with a clear first action.

The application should explain what data it will store and request only the minimum required access. Do not ask for broad access to the entire Pod when the app only needs its own data area.

### 8.2 Record a contribution

1. User opens a project or creates a new project.
2. User clicks **Add contribution**.
3. User enters a title and a short description of the work.
4. User sets the date or period and selects a category.
5. User attaches a file or adds an external link.
6. User chooses the visibility of the record.
7. TRACE saves the record in the user's Pod.
8. The dashboard and project page update from the Pod data.

### 8.3 Request confirmation

1. User opens a contribution record.
2. User selects **Request confirmation**.
3. User identifies the collaborator using a WebID or a supported invitation mechanism.
4. TRACE explains exactly which fields and evidence the collaborator will be able to access.
5. User grants scoped access to the relevant resource, or the app uses an agreed cross-Pod attestation flow.
6. Collaborator signs in with their own Solid identity.
7. Collaborator reviews the work description and evidence.
8. Collaborator can confirm, partially confirm, or dispute the record, with an optional explanation.
9. The attestation is stored with the attester's identity and timestamp.
10. The contribution owner can review the attestation and revoke future access where applicable.

**Implementation warning:** Cross-Pod attestation is the highest-risk technical part of this project. The team must test the actual Pod provider's authorization behavior before finalizing the interaction. Do not assume every provider handles every permission flow identically. A simpler fallback for the course prototype is to store the attestation as a separate resource in the verifier's Pod and let the verifier explicitly share that resource with the contribution owner.

### 8.4 Build and share a portfolio

1. User opens **My portfolio**.
2. User filters contributions by project, category, date, or attestation status.
3. User selects only the records relevant to the audience.
4. User previews what the recipient will see.
5. User creates a read-only share view or exports a sanitized portfolio document.
6. User can revoke access or disable the share later, subject to the behavior of the selected sharing mechanism.

A share page should never expose the user's entire Pod or all contribution records by default.

---

## 9. Unique Value Proposition and Differentiation

### 9.1 Unique Value Proposition

**TRACE turns scattered work into a portable, evidence-backed contribution history that individuals own and can selectively share.**

The UVP has four parts:

1. **Personal ownership:** The user's contribution data is stored in the user's Solid Pod rather than being exclusively tied to TRACE's application database.
2. **Evidence-first records:** Each contribution can connect to real outputs and artifacts.
3. **Contextual attestation:** A collaborator can confirm the scope of a contribution, while the interface clearly indicates that this is a peer attestation, not an absolute proof.
4. **Cross-context portability:** A user's record is designed to remain accessible to compatible applications and can be reused beyond one course, organization, or platform.

### 9.2 Why would a user choose TRACE instead of existing tools?

The honest answer: a user should choose TRACE only if they have a recurring need to preserve and reuse individual contribution records across multiple contexts. Someone who only needs to manage a single team project may be better served by their current project tool.

| Existing solution | What it does well | Gap TRACE targets | Relationship with TRACE |
|---|---|---|---|
| Google Drive / cloud storage | Stores documents, files, and shared folders. | A file does not automatically explain an individual's role, contribution context, or peer confirmation. | TRACE links to or stores selected evidence. |
| Notion / Trello / project boards | Organizes tasks, project information, and team workflows. | Their main unit is usually the workspace, project, board, or task rather than a portable personal contribution record. | TRACE should complement them, not replace them. |
| Jira | Records work-item activity and can show comments, changes, and work logs. | It is designed around issue/work-item management and is not a universal personal record across every kind of student or organizational activity. | TRACE can link to Jira artifacts when available. |
| GitHub profile | Shows repositories, contributions, and selected work on GitHub. | It is strongest for GitHub activity and software-related artifacts, while many student contributions happen outside code repositories. | TRACE can link to repositories and pull requests. |
| CV / LinkedIn / personal portfolio | Presents selected experience to an audience. | Information is often manually summarized by the profile owner and may not preserve the structured evidence workflow behind each claim. | TRACE prepares better source material for these channels. |
| Peer evaluation form | Collects feedback or ratings at a specific course or project. | The result may remain inside one course or institution and may not become a reusable personal history. | TRACE makes selected attestations reusable with consent. |

Sources for this comparison include [GitHub's profile documentation](https://docs.github.com/en/account-and-profile/concepts/personal-profile), [GitHub's contribution settings](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings), and [Atlassian's Jira activity documentation](https://support.atlassian.com/jira-software-cloud/docs/what-are-the-different-types-of-activity-on-an-issue/). These documents describe what those products provide; the “gap” column is TRACE's proposed positioning, not a claim that those products cannot be customized to do similar work.

### 9.3 Defensible differentiation

Do not claim that TRACE has no competitors. That is almost certainly false. Its differentiation should be expressed as a combination of choices:

- Individual-centered, rather than workspace-centered.
- Designed for mixed work types, not only software commits or formal tickets.
- Evidence attached to a contribution claim.
- Explicit peer attestation as a separate layer.
- User-owned, permission-controlled storage through Solid.
- A portable data model that another compatible application can read.

The combination is the product thesis. Each component alone is not unique.

### 9.4 The reason to return

A product like TRACE will not earn daily usage merely because it has an attractive dashboard. The repeat-use loop is:

- A user performs meaningful work.
- The user records it while context is fresh.
- The evidence remains attached to the record.
- A collaborator may confirm the work.
- The record becomes useful when the user prepares a CV, interview, portfolio, scholarship application, evaluation, or handover.

This is a periodic utility, not necessarily an every-day social network. The team should not fake daily engagement with streaks, leaderboards, or noisy notifications.

---

## 10. Urgency and Opportunity

### 10.1 The urgency is a loss-of-context problem

The problem becomes more expensive as time passes:

- A project ends and the team stops communicating regularly.
- A user loses access to a shared drive or organization account.
- Links become inaccessible or folders are reorganized.
- Teammates forget the details of who handled which work.
- The user needs evidence on short notice for an application.
- The organization changes leadership and institutional memory is lost.

These are plausible failure modes, not quantified market statistics. They should be validated through interviews and pilot observation.

### 10.2 Why the product should be tested now

Students continuously participate in short-lived collaborative activities. The team can test the product in an environment where the problem, users, projects, and collaborators are accessible. There is no need to wait for enterprise partnerships or national-scale adoption to validate the basic value.

### 10.3 What would prove the urgency is real?

Interview participants should be able to describe a recent specific incident, not just say that the idea sounds useful.

Strong signals:

- They had to reconstruct past work for a CV, interview, report, or application.
- They could not locate the evidence or remember the exact scope of their work.
- A team or supervisor could not distinguish each member's contribution.
- They already maintain a personal spreadsheet, folder, document, or informal log to solve this problem.
- They agree to use TRACE during an active project and actually create records without repeated reminders.

Weak signals:

- “This is a cool idea.”
- “Students need portfolios.”
- “This could be useful someday.”
- Users create a profile during a demo but never record a real contribution.

A positive opinion is not product validation. Real usage is.

---

## 11. MVP: What to Build First

### 11.1 MVP objective

Prove one complete, realistic flow:

> A student connects a Solid Pod, records a contribution in a project, attaches evidence, asks a collaborator to confirm the contribution, and shares that selected record with another reader.

This flow proves the product problem, the core UX, and the reason Solid is being used.

### 11.2 Must-have scope

| Feature | Why it belongs in MVP | Acceptance condition |
|---|---|---|
| Solid login / Pod connection | Required to demonstrate the decentralized data model. | User can authenticate with a compatible Solid identity provider and identify their WebID. |
| Pod initialization | TRACE needs a predictable place for its data. | App can create or locate its own data container in the user's Pod. |
| Project CRUD | Contributions need context. | User can create, view, edit, and archive a project. |
| Contribution CRUD | Core product unit. | User can create, view, edit, and delete/archive a contribution record. |
| Evidence attachment | Makes a claim inspectable. | User can attach a link or upload a file to a controlled Pod location. |
| Visibility control | Personal data must not become public by accident. | User can keep records private and share only selected resources. |
| Peer attestation | Tests the credibility workflow. | A second authenticated user can confirm, partially confirm, or dispute a contribution. |
| Portfolio preview | Demonstrates the outcome of record keeping. | User can select and present a subset of contribution records. |
| Read-only share view | Demonstrates selective access. | A recipient can view the intended record without receiving access to unrelated data. |
| Basic empty, loading, and error states | A working product needs reliable feedback. | The app does not silently fail when a Pod or resource cannot be reached. |

### 11.3 Should-have, after the vertical slice works

- Search and filtering by project, category, and date.
- Contribution templates for course projects and committees.
- Export selected records to PDF.
- Draft autosave.
- Basic profile details.
- A portfolio page with a custom introduction.
- A request status page for pending attestations.

### 11.4 Explicitly out of scope for MVP

Do not add these before the main flow works:

- Full task management, kanban boards, sprint planning, and deadlines.
- Team chat or discussion feeds.
- Automatic scoring of contribution quantity or quality.
- Public leaderboards or rankings.
- AI that decides whether a person truly contributed.
- Automatic grading or lecturer dashboards.
- Integration with every campus platform.
- Automatic imports from GitHub, Google Drive, Notion, WhatsApp, or LinkedIn.
- A marketplace for recruiters.
- Blockchain, NFT certificates, or token rewards.
- Complex organization-level administration.
- Mobile native applications.

These features increase implementation scope without proving the central product thesis.

### 11.5 MVP success criteria

The team should define measurable criteria before pilot testing. Suggested initial targets for a small course prototype:

- At least 5 real users complete the Pod connection flow.
- At least 3 active project groups or committees test the workflow.
- Most pilot users can create their first contribution record without live assistance.
- A second user can access and submit an attestation through the intended Solid permission flow.
- A record owner can share one selected record without exposing unrelated records.
- Users can explain the difference between self-reported, evidence-attached, and peer-attested records.
- Pilot users report that the record is useful for a real next action, such as a CV update, portfolio, project evaluation, or application.

These are proposed test thresholds, not proven market benchmarks. The team can revise them after the first round of usability tests.

---

## 12. Functional Requirements

### 12.1 Authentication and Pod connection

- The user can start Solid authentication from the application.
- The application completes the redirect-based login flow.
- The application retrieves the authenticated user's WebID and Pod information where available.
- The application displays the connected Pod identity and a clear disconnect option.
- The application handles authentication cancellation and failure.
- The application does not ask users to paste access tokens into the interface.

### 12.2 Project management

- Create a project.
- View project details.
- Edit project metadata.
- Archive a project without silently deleting contribution records.
- Display contributions associated with the project.
- Keep project visibility private by default.

### 12.3 Contribution management

- Create a contribution in a selected project.
- Edit the contribution title, description, date, category, and output.
- Attach one or more evidence links or files.
- Display the owner and contribution status.
- Archive or delete a contribution with a clear confirmation step.
- Show the last updated date.
- Preserve attestation history when the contribution description changes, but mark the attestation as potentially needing renewed review if material details change.

### 12.4 Attestation workflow

- An owner can request confirmation from a specific collaborator.
- The request shows the exact contribution description and evidence shared.
- The collaborator must authenticate before submitting an attestation.
- The collaborator can choose Confirmed, Partially Confirmed, or Disputed.
- The collaborator can explain the basis and scope of the response.
- The system stores the attester identity and timestamp.
- The owner can see the response and its context.
- The owner cannot silently rewrite the collaborator's attestation.
- The owner can request a new review after materially editing the contribution.

### 12.5 Portfolio and sharing

- The owner can select individual contribution records.
- The owner can preview the exact content visible to recipients.
- Private records are excluded unless the owner explicitly shares them.
- The application offers a read-only view.
- The owner can revoke or expire a share where supported by the chosen authorization mechanism.
- The app clearly explains that recipients may retain copies of information they already viewed or downloaded.

---

## 13. Non-Functional Requirements

### 13.1 Privacy by default

- New projects and contributions are private by default.
- The app requests the minimum permissions needed.
- The app does not publish a contribution or profile automatically.
- The app explains what the recipient will see before sharing.
- The application does not expose the user's Pod URL or WebID as a public profile detail unless the user chooses to display it.

### 13.2 Security

- Use HTTPS in deployed environments.
- Use established Solid authentication libraries rather than implementing OIDC manually.
- Do not store Solid access tokens in application databases or logs.
- Treat evidence links and uploaded files as potentially sensitive.
- Validate file types and file sizes.
- Avoid rendering user-provided HTML or untrusted embed code.
- Validate all input before writing data to a Pod.
- Do not put private Pod URLs, tokens, or secrets in public client-side configuration.

### 13.3 Reliability

- Handle Pod unavailability and network failures.
- Distinguish between “no records found” and “could not load records.”
- Do not display stale data as if it were freshly saved.
- Show whether an item is saved, saving, or failed to save.
- Consider retry behavior for transient network errors.

### 13.4 Accessibility

- Meet WCAG 2.2 AA as a design target.
- Use sufficient text contrast.
- Do not use color as the only indicator of status.
- Support keyboard navigation and visible focus.
- Use labels and accessible names for form controls.
- Provide meaningful error messages.
- Respect browser zoom and responsive text sizing.

Reference: [W3C Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/).

---

## 14. Why Solid Is Appropriate for TRACE

### 14.1 The product problem is partly a data ownership and portability problem

If all contribution records live only in TRACE's private database, users may build a useful history but remain dependent on TRACE to keep and serve it. If the product succeeds, users may want to use their records in another portfolio builder, application tool, or compatible service.

Solid offers an architecture where the user stores information in a Pod and applications access it according to permissions. The Solid FAQ distinguishes a Pod as a storage location and a WebID as a user identifier. See [Solid FAQ](https://solidproject.org/faq).

### 14.2 What Solid contributes to this product

| Solid concept | Role in TRACE |
|---|---|
| Pod | Stores the user's contribution records, project metadata, evidence resources, and selected portfolio data. |
| WebID | Identifies the person or agent involved in a contribution or attestation. |
| Solid-OIDC | Supports authentication to a Solid identity provider. |
| Authorization / access control | Lets the Pod owner decide which application or person can access specific resources, depending on the server's supported authorization mechanism. |
| Linked Data / RDF-compatible data | Supports a shared, machine-readable data model for contribution records. |
| HTTP-based resource access | Allows compatible applications to interact with resources in a Pod through web protocols. |

The Solid Protocol describes specifications for secure, permissioned access to externally stored data in an interoperable way. Its ecosystem covers identity, authentication, authorization, formats, and querying. See the [Solid Protocol](https://solidproject.org/TR/protocol).

### 14.3 What Solid does not do

Solid does not:

- Automatically discover all the user's projects.
- Import work from Google Drive, GitHub, Notion, or WhatsApp without integrations and permissions.
- Verify that an uploaded file is authentic.
- Prove that a person personally completed the work.
- Decide whether a peer's attestation is honest.
- Guarantee that every Pod provider has identical operational behavior.
- Guarantee that data can never be lost or that a Pod provider will operate forever.
- Automatically make an app interoperable merely because it uses a Pod.

TRACE still needs a clear data schema, permission model, good UX, and compatible applications. Solid is infrastructure for ownership and access, not a substitute for product design.

### 14.4 Solid's relevance must be visible in the product demo

A weak implementation would use a Solid login button but save all meaningful data in a normal centralized database. That would make Solid decorative rather than fundamental.

The demo should make these facts visible:

1. A contribution record is stored in the user's Pod.
2. The user can inspect or locate the resource in that Pod.
3. A separate authenticated user can receive access to only the relevant record or attestation flow.
4. The user can revoke access where supported.
5. A second compatible TRACE viewer or small reader page can interpret the same data model from a Pod.

This is the minimum credible story for using Solid as more than a login feature.

### 14.5 Current maturity caveat

The Solid Protocol page currently identifies its published specification as a Draft Community Group Report, version 0.11.0, and explicitly states that the document is not a W3C Standard nor on the W3C Standards Track. The team must describe Solid accurately as an evolving specification ecosystem and not claim that every part is a finalized W3C standard. Check the [latest published protocol page](https://solidproject.org/TR/protocol) and [editor's draft](https://solidproject.org/ED/protocol) before implementation because protocol details can evolve.

---

## 15. Proposed Technical Architecture

### 15.1 Recommended implementation style

For a two-person student team, start with a browser-based single-page application. Keep the architecture small and make the Solid data flow visible. Do not introduce a complex backend unless a concrete requirement demands it.

**Recommended stack:**

| Layer | Recommendation | Reason |
|---|---|---|
| Front end | React + TypeScript + Vite | Small, fast development setup for a browser-based Solid client. |
| Styling | Tailwind CSS | Consistent design tokens and fast responsive UI implementation. |
| Components | shadcn/ui or Radix-based components, used selectively | Accessible primitives without building every component from zero. |
| Icons | Lucide | Consistent interface icons. |
| Solid authentication | `@inrupt/solid-client-authn-browser` | Browser authentication through a Solid identity provider. |
| Solid data access | `@inrupt/solid-client` | Read/write resources and manage Pod data. |
| Validation | Zod or equivalent | Validate user input before writing records. |
| Local development | Vite dev server over an appropriate secure/local setup | Simplifies front-end iteration; validate redirect and HTTPS requirements for the selected provider. |
| Hosting | Static front-end hosting with HTTPS | Keeps deployment simple. |

Inrupt documents separate libraries for browser authentication and Solid Pod data access. The Solid Project also maintains an overview of developer tools and libraries. See [Inrupt JavaScript SDK](https://docs.inrupt.com/sdk/javascript-sdk) and [Solid developer tools](https://solidproject.org/for_developers/tools).

**Do not copy package versions from an old tutorial.** Confirm the current stable package versions and compatibility with the chosen Pod provider when installing dependencies.

### 15.2 High-level architecture

```text
+-----------------------------+
|          TRACE UI            |
| React / TypeScript / Tailwind|
+--------------+--------------+
               |
               | User action
               v
+-----------------------------+
|       TRACE Application      |
|                              |
| - Authentication state       |
| - Project service            |
| - Contribution service       |
| - Evidence service           |
| - Attestation service        |
| - Portfolio / sharing        |
+--------------+--------------+
               |
               | Solid client libraries
               v
+-----------------------------+
|       Solid Authentication   |
|   Solid-OIDC / WebID session |
+--------------+--------------+
               |
               | Authorized HTTP requests
               v
+-----------------------------+
|         User's Solid Pod     |
|                              |
| /trace/                      |
|   /profile                   |
|   /projects/                 |
|   /contributions/            |
|   /evidence/                 |
|   /attestations/             |
|   /portfolio/                |
+-----------------------------+
```

This is a logical diagram, not a guarantee that every resource should be stored in exactly this folder structure. The actual resource layout must be tested with the Pod provider and selected SDK.

### 15.3 Data ownership principle

**The personal contribution record belongs to the contributor.** TRACE is an application that helps the user create, organize, and share it.

For the MVP:

- Store each user's own contribution entries in their Pod.
- Store the user's personal project metadata in their Pod.
- Store uploaded evidence files in a designated area of their Pod, or keep a link to an external artifact when the user chooses.
- Keep application configuration minimal.
- Avoid storing a centralized copy of all personal contribution content.

A small application service may later be used for invitation delivery, abuse controls, or notification relays. If introduced, it should not silently become the authoritative owner of all contribution data.

### 15.4 Cross-Pod attestation options

Cross-Pod collaboration requires careful design. Consider these approaches:

**Option A: Attestation stored in the contributor's Pod.**

The contributor creates a dedicated attestation resource or request area and grants a specific collaborator the required permission. The collaborator authenticates and writes a response. This can keep the attestation close to the contribution, but the exact permission granularity and write behavior must be tested against the chosen Pod server.

**Option B: Attestation stored in the verifier's Pod.**

The verifier creates an attestation resource in their own Pod, referencing the contribution URI and the scope of their confirmation. The verifier then grants the contribution owner permission to read the attestation. This preserves the verifier as the source of their statement, but discovery and permission handling add UX complexity.

**Recommended engineering approach:** prototype Option A and Option B with two real test accounts before committing to one. Use the simplest approach that works reliably with the actual provider. Document the trade-off. Do not claim full interoperability after testing only one Pod implementation.

### 15.5 Data format

TRACE stores all personal records in RDF Turtle (`text/turtle`) on the user's Solid Pod using **100% standard `https://schema.org/` classes and properties** (canonical HTTPS IRIs), with direct JSON-LD export (`"@context": "https://schema.org"`) for portability and validation at [validator.schema.org](https://validator.schema.org/).

Core Schema.org types used by TRACE:

- **Project:** `schema:Project` (wrapped with `#doc` `schema:DigitalDocument` via `schema:mainEntity`, and role via `schema:OrganizationRole`)
- **Contribution:** `schema:CreativeWork` (`schema:about` → Project, `schema:temporalCoverage`, `schema:hasPart` → Evidence, `schema:review` → Attestation)
- **Evidence:** `schema:MediaObject` (binary file stored in Pod via `schema:contentUrl`) or `schema:DigitalDocument` (external link via `schema:url`)
- **Attestation (Option B — Attester-Owned):** `schema:Review` + `schema:Rating` (stored on the collaborator's own Pod; `schema:ratingValue` stores structured text `confirmed | partially-confirmed | disputed`, never numeric rankings)
- **Portfolio:** `schema:Collection` (`schema:hasPart` → selected Contribution URIs)

Each entity is stored as **one dedicated `.ttl` resource** so Solid Access Control (WAC/ACP via `universalAccess`) can be enforced per contribution, per evidence file, and per portfolio without leaking private data.

### 15.6 Conceptual data model

```text
Person
- webId
- displayName (optional)
- profileReference (optional)

Project
- id
- title
- category
- description
- startedAt
- endedAt
- role
- organizationName (optional)
- visibility
- ownerWebId

Contribution
- id
- projectId
- contributorWebId
- title
- description
- category
- startedAt
- endedAt
- outputSummary
- outcomeSummary (optional)
- evidenceReferences[]
- attestationReferences[]
- createdAt
- updatedAt
- visibility
- schemaVersion

Evidence
- id
- contributionId
- resourceUri or externalUrl
- fileName (optional)
- mediaType (optional)
- description
- uploadedAt or linkedAt
- visibility

Attestation
- id
- contributionUri
- attesterWebId
- response: confirmed | partially-confirmed | disputed
- scopeDescription
- comment (optional)
- createdAt
- schemaVersion
```

The model above is conceptual. The team must decide whether to represent relationships as RDF triples, JSON-LD references, or another Solid-compatible format after testing the SDK and provider.

### 15.7 Implemented Schema.org JSON-LD shape

The following matches TRACE's implemented `https://schema.org/` mapping (also stored natively as RDF Turtle on the Solid Pod):

```json
{
  "@context": "https://schema.org",
  "@type": "CreativeWork",
  "@id": "https://pod.example/trace/contributions/example-001.ttl#it",
  "identifier": "example-001",
  "name": "Prepared the workshop registration workflow",
  "description": "Designed the registration form, structured participant data, and tested the confirmation flow.",
  "abstract": "Registration form, participant spreadsheet, and post-event attendance recap.",
  "author": {
    "@type": "Person",
    "@id": "https://person.example/profile/card#me"
  },
  "about": {
    "@type": "Project",
    "@id": "https://pod.example/trace/projects/project-001.ttl#it"
  },
  "keywords": "operations",
  "temporalCoverage": "2026-08-01/2026-08-12",
  "hasPart": [
    {
      "@type": "MediaObject",
      "@id": "https://pod.example/trace/evidence/ev-001.ttl#it",
      "name": "registration-form.pdf",
      "contentUrl": "https://pod.example/trace/evidence/files/ev-001-registration-form.pdf",
      "encodingFormat": "application/pdf"
    }
  ],
  "review": [
    "https://collaborator.example/trace/attestations/att-001.ttl#it"
  ],
  "creativeWorkStatus": "Recorded",
  "dateCreated": "2026-08-12T10:00:00.000Z",
  "dateModified": "2026-08-12T10:00:00.000Z",
  "schemaVersion": "https://schema.org/version/latest/",
  "audience": {
    "@type": "Audience",
    "audienceType": "collaborator"
  }
}
```

---

## 16. Information Architecture

Recommended top-level navigation:

1. **Overview** — summary of current projects, recent contributions, and pending confirmation requests.
2. **Projects** — list and detail pages for projects.
3. **Contributions** — searchable personal contribution timeline.
4. **Portfolio** — selected records and read-only presentation.
5. **Requests** — confirmation requests sent and received.
6. **Settings** — Pod connection, privacy, account preferences, and data controls.

Avoid adding separate top-level pages for every small feature. Keep the core actions visible and the navigation predictable.

---

## 17. Key Screens and Their Purpose

### 17.1 Landing / product introduction

Explain the problem and show a real contribution card. The page should not overemphasize decentralization before explaining the user's benefit. A first-time visitor should understand the value in a few seconds.

### 17.2 Connect Pod / authentication

- Explain what connecting a Pod means.
- State that the user remains the data owner.
- Explain what resource area TRACE needs.
- Provide a clear privacy note.
- Show login failure and retry states.

### 17.3 Overview dashboard

Show:

- Active projects.
- Recent contribution records.
- Pending confirmation requests.
- A clear **Add contribution** action.
- A short prompt to complete incomplete records.

Do not turn the dashboard into a vanity scoreboard. “Total contribution points” should not exist.

### 17.4 Project list and project detail

Project cards should show the title, type, role, date range, and number of contribution records. Project detail should show the description, personal role, contribution timeline, and collaborators where available.

### 17.5 Add contribution form

Keep the first step short:

- What did you do?
- Which project was it for?
- When did it happen?
- What evidence can support it?

Put optional context in an expandable section. Use autosave or clear save status. Do not force the user to invent an impact metric when none exists.

### 17.6 Contribution detail

Display the record in a readable narrative hierarchy:

- Contribution title and project.
- Work description.
- Role and date.
- Output or outcome.
- Evidence gallery/list.
- Attestation status and details.
- Sharing controls.
- Edit history or update note, where implemented.

### 17.7 Attestation request and reviewer screen

A reviewer must understand:

- Who is requesting the confirmation.
- What exact work is being described.
- Which evidence is visible.
- What their response means.
- Whether they are confirming the full scope or only part of it.

Avoid a single ambiguous button labelled “Verify.” Prefer explicit choices: **Confirm this description**, **Partially confirm**, or **I cannot confirm / Dispute**.

### 17.8 Portfolio builder

Let the user select contributions, write a short introduction, preview the page, and choose a sharing mode. The portfolio should not expose all projects or records by default.

### 17.9 Privacy and data settings

Show the connected WebID / Pod identity, resources created by TRACE, active shares or grants where retrievable, and available revoke/disconnect controls. Explain what revoking access can and cannot do: it can stop future authorized access, but cannot erase copies already downloaded by a recipient.

---

## 18. Trust, Safety, and Integrity Model

TRACE handles claims about people's work. That creates social and reputational risk. The product must not create false certainty.

### 18.1 Do not create a universal contribution score

A contribution's value depends on context. A short but critical task can matter more than many trivial tasks. Hours, number of logs, and quantity of attachments are not reliable measures of impact. Avoid a single numeric score.

### 18.2 Use precise status language

Recommended labels:

- **Self-reported:** The owner has recorded the contribution.
- **Evidence attached:** The record includes one or more supporting artifacts.
- **Confirmation pending:** A collaborator has been asked to respond.
- **Peer-confirmed:** A named collaborator confirmed the described scope.
- **Partially confirmed:** The collaborator confirmed only part of the description.
- **Disputed:** A collaborator disagreed with the described scope.

Never use “officially verified,” “proven,” or “fraud-proof” unless a separate, credible verification process actually exists.

### 18.3 Protect against fabricated or inflated records

Potential safeguards:

- Record creation and update timestamps.
- Separate author identity from attester identity.
- Preserve the exact attestation statement and timestamp.
- Show if the owner materially changes a contribution after confirmation.
- Allow a collaborator to withdraw or correct an attestation where appropriate.
- Keep evidence links and descriptions visible to reviewers, subject to the owner's permission.
- Maintain a clear distinction between owner-authored content and collaborator-authored content.

These safeguards improve traceability. They still do not constitute independent proof of the underlying work.

### 18.4 Avoid harmful social dynamics

- Do not publish rankings of students or committee members.
- Do not allow a project lead to silently rewrite another person's contribution.
- Do not make peer confirmation mandatory for every record.
- Do not equate a lack of confirmation with lack of contribution.
- Allow users to record work even if the collaborator has left the organization.
- Make disagreement and partial confirmation explainable rather than humiliating.

### 18.5 Sensitive and confidential projects

Users may work with internal documents, personal information, budgets, or unreleased projects. TRACE should support:

- Private-by-default records.
- Evidence links that are not automatically public.
- Redacted or sanitized evidence copies.
- Text-only summaries when the source document cannot be shared.
- Per-record sharing controls.
- A clear warning before a user publishes a potentially confidential record.

---

## 19. Privacy and Permission Strategy

### 19.1 Default policy

Private by default. Sharing should be explicit, scoped, and understandable.

### 19.2 Proposed visibility levels

| Level | Meaning | Intended use |
|---|---|---|
| Private | Only the owner and applications with existing permission can access it. | Drafts and personal records. |
| Selected collaborator | Specific collaborators receive access to a particular record or evidence resource. | Peer attestation. |
| Share link / read-only portfolio | A selected record or portfolio view is made available to a recipient through an explicit access mechanism. | CV, application, or interview. |
| Public | Anyone with the public URI can access the intentionally published material. | Optional public portfolio only. |

The interface should distinguish a public URI from an authenticated share. A URL is not automatically private merely because it is difficult to guess.

### 19.3 Permission principles

- Grant the minimum permission needed.
- Scope access to a specific resource or folder where possible.
- Explain read, write, and control permissions in plain language.
- Avoid giving a reviewer control over the user's entire contribution folder.
- Provide an accessible way to review and revoke permissions.
- Test permissions with at least two separate Pod accounts.

### 19.4 Data portability

The user should be able to export a readable copy of selected records. A future version should document the data schema so another application can consume it. Portability should not depend on a TRACE-only proprietary export format.

---

## 20. User Research and Validation Plan

Do not spend the entire development period building from assumptions. Run short discovery interviews before committing to detailed implementation.

### 20.1 Interview sample

Suggested initial sample:

- 4–5 students who recently completed group assignments.
- 4–5 active organization or committee members.
- 2–3 students with internship, competition, research, or volunteer experience.

These are suggested interview targets, not a statistically representative sample.

### 20.2 Interview questions

Ask about past behavior, not hypothetical interest:

1. Tell me about the last project or committee activity you joined.
2. What specific work did you personally handle?
3. Where are the files, links, and messages related to that work now?
4. Have you ever needed to explain or prove your individual contribution afterward? What happened?
5. How did you prepare your CV, portfolio, report, or application evidence?
6. What information was difficult to remember or retrieve?
7. Did anyone else confirm or evaluate your work? How?
8. What system do you currently use to track experience or project outputs?
9. What would make you stop using another tracking tool?
10. Would you record a contribution during an active project? What would make that take less than a minute?

Avoid leading questions such as “Wouldn't it be useful if all your contributions were stored in one app?”

### 20.3 Validation experiments

**Experiment A: Manual prototype**

Give users a clickable design prototype and ask them to create a contribution record based on a real recent project. Observe where they hesitate.

**Experiment B: Real project pilot**

Ask a small number of students to use TRACE for two weeks during an actual project or committee activity. Observe whether they add records without a researcher reminding them each time.

**Experiment C: Portfolio usefulness test**

Ask users to prepare a CV bullet or portfolio entry using TRACE records. Compare the time and quality of the result with their normal process.

**Experiment D: Peer attestation test**

Ask one collaborator to review a real contribution. Check whether the request is understandable, whether the person is comfortable responding, and whether the result is useful to the record owner.

### 20.4 Decision gate

Continue expanding the product only if users demonstrate at least one of these behaviors:

- They voluntarily record multiple contributions during active work.
- They return to retrieve records for a real application or evaluation.
- They ask collaborators to confirm records without being forced by the research team.
- They report that the structured record is meaningfully better than their existing personal document or folder.

If they do not, the team should reconsider the problem, not add more features.

---

## 21. Product Metrics

Use metrics that describe product value rather than vanity.

| Metric | Definition | Why it matters |
|---|---|---|
| Pod connection completion | Users who complete Pod connection divided by users who start it. | Shows whether the Solid onboarding is workable. |
| First contribution completion | Users who create a first contribution after setup. | Measures core activation. |
| Time to first contribution | Time between successful connection and first saved record. | Indicates logging friction. |
| Evidence attachment rate | Contribution records with at least one evidence item. | Indicates whether users are building evidence-backed records. |
| Attestation request rate | Eligible records for which owners request confirmation. | Shows whether the trust feature is useful. |
| Attestation completion rate | Requests receiving a response. | Shows whether collaborators understand and accept the workflow. |
| Portfolio share rate | Users who share or export selected records. | Tests whether records become useful outside the app. |
| Repeat contribution activity | Users who create records in more than one session or project. | Tests whether the product forms a sustainable habit. |
| Retrieval success | Users who can locate a relevant record during a task test. | Tests organization and search quality. |

Do not optimize the raw number of contribution entries. That can encourage low-value logging.

---

## 22. Roadmap and Implementation Sequence

The roadmap below is an order of work, not a guaranteed calendar estimate. The team should adapt it to the course deadline and technical learning curve.

### Phase 0 — Validate the problem and test Solid feasibility

- Interview students and committee members.
- Map current behavior and failed workarounds.
- Select a Solid Pod provider for testing.
- Create two test identities and two Pods.
- Test login, read, write, file storage, and resource permissions.
- Prototype one contribution resource.

**Exit condition:** The team can authenticate two users and demonstrate a real resource permission flow on the chosen provider.

### Phase 1 — Build the personal record loop

- Set up React, TypeScript, Vite, and Tailwind.
- Build authentication and Pod connection.
- Initialize the TRACE resource container.
- Implement project CRUD.
- Implement contribution CRUD.
- Implement evidence links and file upload.
- Build dashboard and contribution detail.

**Exit condition:** One user can create, edit, retrieve, and delete/archive records stored in their Pod.

### Phase 2 — Build peer attestation

- Choose the cross-Pod attestation model.
- Build request flow and reviewer screen.
- Store attestation with attester WebID and timestamp.
- Display clear attestation states.
- Test revoked and insufficient permissions.

**Exit condition:** A second user can respond to a specific request without receiving unnecessary access.

### Phase 3 — Portfolio and selective sharing

- Build portfolio selection.
- Build read-only share view.
- Add basic PDF export if time permits.
- Test private/public boundaries.
- Add a small reader page that can interpret the shared data model.

**Exit condition:** A user can show selected records without exposing the rest of their Pod data.

### Phase 4 — Pilot, fix, and document

- Run usability sessions.
- Test on desktop and mobile browsers.
- Fix permission and error-state problems.
- Document architecture and Solid interactions.
- Prepare a demo scenario with two users and two Pods.

**Exit condition:** The team can explain and demonstrate the end-to-end flow, including where the data lives and how sharing is controlled.

---

## 23. Work Split for a Two-Person Team

Avoid splitting work into “one person makes all the front end” and “one person makes all the backend” if both need to understand Solid. A vertical split with joint integration is safer.

| Responsibility | Person A | Person B |
|---|---|---|
| Product discovery and interview synthesis | Lead | Support |
| Design system and UX flows | Lead | Review |
| React UI and navigation | Lead | Pair on integration |
| Solid authentication | Pair | Lead |
| Pod structure and data schema | Review | Lead |
| Project and contribution data services | Pair | Lead |
| Attestation permission flow | Pair | Lead |
| Portfolio and sharing UI | Lead | Pair |
| Accessibility and responsive testing | Lead | Review |
| End-to-end testing and documentation | Pair | Pair |

Both team members must be able to explain:

- Why data is stored in a Pod.
- How a user authenticates.
- How a contribution resource is created and read.
- How access is granted and revoked.
- What is and is not verified by peer attestation.

---

## 24. Main Risks and Mitigations

| Risk | Severity | Why it matters | Mitigation |
|---|---|---|---|
| Users do not log contributions consistently. | High | Without records, the product has no useful data. | Make the first entry fast, use optional details, and test during real projects. |
| Cross-Pod authorization becomes too complex. | High | It can consume the entire course project. | Prototype with two accounts before building the full UI; use a simpler attestation storage approach if needed. |
| Solid providers behave differently. | High | A flow that works on one provider may fail elsewhere. | Test more than one provider if feasible and document the tested compatibility. |
| Users misunderstand peer confirmation as proof. | High | It creates false trust and reputational harm. | Use precise labels and explain the limits of attestation. |
| Evidence contains confidential information. | High | Accidental disclosure can harm users or organizations. | Private-by-default, scoped sharing, redaction guidance, explicit preview. |
| Product becomes another task manager. | Medium | Scope expands and core differentiation disappears. | Keep task assignment and team planning outside MVP. |
| Data schema is app-specific and hard to reuse. | Medium | Solid adds little if only TRACE understands the data. | Publish a documented, versioned schema and build a second reader. |
| Users only use it once for a demo. | High | One-time setup does not establish product value. | Measure repeat use and portfolio retrieval in the pilot. |
| Team overbuilds before validating the problem. | High | Time is spent on features users may not need. | Run interviews and prototype tests before advanced development. |

---

## 25. What TRACE Should Never Become

To protect the product's focus, TRACE should avoid becoming:

- A surveillance tool that records every action a student takes.
- A public leaderboard that ranks people's worth by activity volume.
- A forced peer-rating system that creates social pressure.
- A task manager that competes feature-for-feature with established products.
- A credential issuer that claims to certify skills without a credible assessment process.
- A centralized data hoard that uses Solid only as a marketing label.
- An AI-generated CV machine that exaggerates outcomes or fabricates impact.

TRACE should preserve truthful context and give users control over how that context is shared.

---

## 26. Suggested Product Copy

**Hero headline**  
Your work should not disappear when a project ends.

**Hero subheadline**  
Record what you contributed, keep the evidence together, and share the work that represents you.

**Primary CTA**  
Start your contribution record

**Secondary CTA**  
See how TRACE works

**Core feature summaries**

- **Record your work** — Capture the specific work you handled across projects, organizations, and experiences.
- **Keep the evidence** — Connect your contribution to files, links, and deliverables.
- **Request context** — Let collaborators confirm the scope of your work.
- **Share selectively** — Present only the records relevant to the opportunity.
- **Own your data** — Keep your contribution records in your Solid Pod and grant access intentionally.

---

## 27. Demo Scenario for the PBSE Presentation

Use a believable example rather than a generic test record.

**Scenario:** A student named Nara is a member of the organizing committee for a campus seminar.

1. Nara connects a Solid Pod.
2. Nara creates a project called “Campus Technology Seminar.”
3. Nara records a contribution: “Coordinated speaker requirements and prepared the session brief.”
4. Nara attaches a session brief and a redacted email summary.
5. Nara requests confirmation from the event lead.
6. The event lead signs in with a separate Solid identity, reviews the record, and confirms the described scope.
7. Nara's contribution now shows “Peer-confirmed by [WebID/display name]” with a timestamp.
8. Nara selects this record and another contribution to create a read-only portfolio view.
9. A separate viewer reads the shared data.
10. The presenter shows that the data resides in the Pod and that the user controls the selected access.

The presentation should explicitly show:

- Authentication through Solid.
- The Pod resource containing the contribution.
- The second identity's attestation.
- The read-only portfolio view.
- The permission boundary.

Do not spend the entire presentation explaining decentralization in abstract terms. Demonstrate the actual user value and then explain why Solid supports it.

---

## 28. Open Questions Before Implementation

The team must resolve these questions during Phase 0:

1. Which Solid Pod provider will be used for development and demonstration?
2. Does that provider support the access-control behavior needed for the attestation workflow?
3. Will uploaded evidence be stored in the Pod, linked externally, or support both?
4. Which cross-Pod attestation option is simplest and secure enough for the prototype?
5. What data format and vocabulary will be used for contribution records?
6. Will the first share view require recipient authentication or be an explicitly public, revocable resource?
7. What is the maximum evidence file size for the prototype?
8. Which parts of the product are necessary for the course assessment, and which are optional product ideas?

Do not proceed with a complex UI for the attestation workflow until the permission model has been proven with two separate accounts.

---

## 29. Final Product Recommendation

Build TRACE as a **personal, evidence-backed contribution record for university students**, starting with group projects and student organizations.

Do not pitch it as a universal work platform. Do not say it eliminates free riding. Do not claim that Solid verifies someone's work. Do not build a full task manager.

The strongest product promise is narrower and more credible:

> When a project ends, your contribution history should not disappear with it. TRACE helps you preserve what you did, connect it to evidence, receive contextual confirmation, and carry selected records into your next opportunity.

For a two-person PBSE team, success is not the number of screens built. Success is a working end-to-end flow where a user's contribution record lives in their Pod, a second identity can provide a scoped attestation, and a separate reader can consume the selected record.

---

## 30. References

1. Solid Project. [Solid FAQ](https://solidproject.org/faq). Accessed 12 November 2026.
2. Solid Community Group. [Solid Protocol](https://solidproject.org/TR/protocol). Published specification page currently identifies version 0.11.0 as a Draft Community Group Report and notes that it is not a W3C Standard. Accessed 12 November 2026.
3. Solid Project. [Tools and Libraries Overview](https://solidproject.org/for_developers/tools). Accessed 12 November 2026.
4. Inrupt. [JavaScript SDK](https://docs.inrupt.com/sdk/javascript-sdk). Accessed 12 November 2026.
5. Cornell University Center for Teaching Innovation. [How to Evaluate Group Work](https://teaching.cornell.edu/teaching-resources/active-collaborative-learning/collaborative-learning/how-evaluate-group-work). Accessed 12 November 2026.
6. GitHub Docs. [About Your Profile](https://docs.github.com/en/account-and-profile/concepts/personal-profile). Accessed 12 November 2026.
7. GitHub Docs. [Managing Contribution Settings on Your Profile](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings). Accessed 12 November 2026.
8. Atlassian Support. [What Are the Different Types of Activity on a Work Item?](https://support.atlassian.com/jira-software-cloud/docs/what-are-the-different-types-of-activity-on-an-issue/). Accessed 12 November 2026.
9. W3C. [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/). Accessed 12 November 2026.

---

**Document note:** This is a product and engineering proposal for a student prototype. Product-market fit, provider compatibility, permission behavior, and the effectiveness of the attestation workflow must be validated through implementation and user testing.
