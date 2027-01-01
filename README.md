<div align="center">

<img src="docs/banner-en.webp" alt="Mumkin: the organizer, participant, sponsor and evaluator screens" width="100%">

**🔗 Live demo: [mumkin-platform.vercel.app](https://mumkin-platform.vercel.app/Prototype/)**

Jawaher Alsharif · Ruba Kaabi · Jouri Almutairi · Refal Alsolami

React 18 · TypeScript · Vite · Tailwind CSS · Node.js · Express · MySQL · Vercel · TiDB Cloud · 45 tests

> 🌐 **لقراءة وصف المشروع وتعليمات التشغيل بالعربية [اضغط هنا](README.ar.md)**

</div>

# Mumkin Platform

**Hackathon Management and Platform Customization through SaaS Architecture**

Mumkin is a unified Arabic SaaS platform that manages the full hackathon lifecycle, from setup to published results, for organizers, participants, sponsors, and evaluators in one system.

Hackathons in the Arab region are often run with scattered tools: sign-up forms, spreadsheets, chat apps, and temporary websites built from scratch for each event. Participants re-enter their details every time, and sponsors struggle to find events that suit them.

With Mumkin, organizers customize their own hackathon platform without writing any code: branding, timeline, registration rules, and evaluation criteria. Participants use one profile across many hackathons, sponsors negotiate and sign contracts inside the platform, and evaluators score projects against clear criteria.

## Screenshots

<div align="center"><img src="docs/screenshots/home.webp" alt="Home page" width="85%"></div>

| **Organizer:** hackathon setup and branding | **Organizer:** hackathon management center |
|---|---|
| ![Branding](docs/screenshots/organizer-customize.webp) | ![Management center](docs/screenshots/organizer-manage.webp) |
| **Participant:** browse and register | **Participant:** workspaces for joined hackathons |
| ![Hackathons](docs/screenshots/participant-hackathons.webp) | ![Workspaces](docs/screenshots/participant-workspaces.webp) |
| **Sponsor:** sponsorship opportunities | **Sponsor:** contracts |
| ![Opportunities](docs/screenshots/sponsor-opportunities.webp) | ![Contracts](docs/screenshots/sponsor-contracts.webp) |
| **Evaluator:** assigned projects | **Evaluator:** score by criteria |
| ![Projects](docs/screenshots/evaluator-projects.webp) | ![Score](docs/screenshots/evaluator-score.webp) |

## Features

### Organizer

- **Create and customize hackathons** through 8 sections: basic information, organizers, registration, branding, projects, evaluation, prizes, and sponsors and packages.
- **Own branding:** upload a logo and cover or pick a ready-made pattern, with a color palette.
- **Draft and publish:** save as a draft, preview before publishing, publish or return to draft, with a public page on its own link.
- **Organizing team:** invite section managers and staff by email and set each one's permissions.
- **Registrations:** review, accept, or reject applications, email the decision, and export participant data (CSV).
- **Projects and evaluators:** follow submitted projects, invite and remind evaluators, and distribute projects to them automatically.
- **Evaluation and results:** set criteria and weights, follow scores, and control when participants see results and notes.
- **Sponsorships:** publish packages, review sponsor applications, negotiate by chat, set contract terms, and sign digitally.

### Participant

- **Unified profile** with personal details and skills, reused in every hackathon, plus participation statistics.
- **Hackathon discovery** with search and filters, and full details of tracks and prizes.
- **Registration** as an individual or a team, with application status tracking.
- **Team formation** by email invitations, or with the Smart Matchmaking Algorithm, which suggests balanced teams based on complementary skills.
- **Team management:** add members, cancel invitations, transfer leadership, or withdraw.
- **Workspaces:** every hackathon they registered for in one place, each with a timeline, countdown, and team chat.
- **Project submission** with a description, links, and files, editable until the submission is confirmed.
- **Evaluation results:** view scores and evaluators' feedback.

### Sponsor

- **Sponsor profile** with company details, logo, and industry.
- **Sponsorship opportunities:** browse hackathons with search and filters, and compare packages and their benefits.
- **Applications:** apply to a package and track its status.
- **Negotiation** with the organizer through platform chat, with attachments.
- **Digital contracts:** review and accept the terms, then sign digitally.
- **Sponsorship tracking:** the status and value of each contract, and sponsorships broken down by organizer, package, and status.

### Evaluator

- **Joins by email invitation** from the organizer.
- **Assigned projects only,** with their files and links.
- **Scoring** against the organizer's criteria and weights, with written notes.
- **Progress tracking:** evaluated and remaining projects, and details of their own evaluations.

### Across the Platform

- Full Arabic right-to-left interface.
- Sign-in with a verification code sent by email, and password recovery.
- In-platform notifications, and emails at key stages.
- Role-based permissions, and files that open only for the people they belong to.

## Tech Stack

| Area | Tools |
|---|---|
| Frontend | React 18 · TypeScript · Vite · Tailwind CSS · React Router |
| Backend | Node.js · Express 5 · TypeScript · JWT · bcrypt · Multer · Nodemailer |
| Database | MySQL 8 locally, TiDB Cloud (MySQL-compatible) for the live site |
| Hosting | Vercel (website and API) · Vercel Blob (uploaded files) |
| Testing | Vitest · Supertest · React Testing Library |
| Tools | Git · GitHub · npm |

## Prerequisites

Before running the project, make sure you have the following installed:

- Node.js (v18 or higher)
- MySQL (v8 or higher)
- npm

## Database Setup

1. Open MySQL and create the database:

```sql
CREATE DATABASE mumkin_db;
```

2. Import the provided SQL file:

```bash
mysql -u root -p mumkin_db < backend/dump/schema.sql
```

## Environment Variables

Create a `.env` file inside the `backend/` folder with the following:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=mumkin_db

JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d

GMAIL_USER=your_gmail@gmail.com
GMAIL_APP_PASSWORD=your_gmail_app_password

FRONTEND_URL=http://localhost:5173/Prototype
```

Note: For Gmail, you need to enable 2-Step Verification and generate an App Password.

## Installation & Running

### Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs on: http://localhost:3000

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: http://localhost:5173/Prototype

## Running Tests

```bash
cd backend
npm test
```

To run a specific test file:

```bash
npm test -- tests/organizer/organizer.unit.test.ts
```

## Deployment

The live site runs on **Vercel** with a **TiDB Cloud** database:

- Every change on `main` is published automatically.
- `deploy/migrate.mjs` updates the database first, applying each new file in `backend/migrations` once.
- `api/` runs the backend on Vercel, and `vercel.json` routes requests to it.
- `deploy/env.example` lists the settings the Vercel project needs.

## Project Structure

```
Prototype/
├── frontend/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── lib/
│   │   └── config/
│   ├── dump/
│   │   └── schema.sql
│   ├── migrations/
│   └── tests/
│       ├── organizer/
│       ├── sponsor/
│       └── participant/
├── api/
├── deploy/
└── docs/
```

## Team Members

- Jawaher Adnan Alsharif
- Ruba Ahmad Kaabi
- Jouri Ibraheem Almutairi
- Refal Hamad Alsolami

**Supervised by:** Dr. Fatimah Bamashmoos<br>
**Department of Information Technology — King Abdulaziz University**

## License

This project was developed as a graduation project (CPIT499) at King Abdulaziz University — 2026.
