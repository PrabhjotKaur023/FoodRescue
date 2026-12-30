<div align="center">

# 🌱 Food Rescue

### From extra plates to fuller tables.

A community pickup board where donors share surplus food and volunteers arrange collection before the deadline.

[![Open Food Rescue](https://img.shields.io/badge/Open_live_app-106047?style=for-the-badge&logo=vercel&logoColor=white)](https://food-rescue-vert.vercel.app/)

[Try a pickup](#try-a-pickup) · [Run locally](#run-locally) · [Architecture](#architecture) · [Tests](#tests) · [Limitations](#limitations)

</div>

![Food Rescue community board](./board.png)

## Try a pickup

Imagine a kitchen has **20 extra portions of rice and roti** after lunch. The kitchen needs to know who is coming, and volunteers need to know whether the food is still available.

| Step | Donor | Volunteer |
| :--- | :--- | :--- |
| **1 · Available** | Post the portions, public pickup point, deadline and up to four photos. | Search by food or city, filter by diet and check the time left. |
| **2 · Reserved** | Review the volunteer’s contact details and keep the pickup code private. | Reserve the listing or release it if plans change. |
| **3 · Collected** | Share the six-digit code at handover. | Enter the code to confirm collection. Both dashboards update their totals. |

> **Local demo tip** — Open two browser windows with separate accounts, one per role. Use a future deadline and try releasing a reservation before completing it. Keep test listings off the public board.

### What else can you do?

- **Draft a listing** — Enter a note such as “Rice and roti for 20 people.” Gemini suggests a title, description and portion count. Review the fields before publishing or fill them manually.
- **Manage photos** — Preview, add or remove JPG, PNG and WebP files up to 5 MB each. Browse the gallery with the previous and next buttons.
- **Track impact** — See completed pickups and portions rescued. Expired listings appear in History without counting as collections.
- **Manage your account** — Edit contact and affiliation details or change your password using your current password.

## Run locally

Use Node.js 22.12+ or 24 LTS, npm and a running MongoDB instance. The default connection uses a local database named `food_rescue`.

```sh
git clone https://github.com/PrabhjotKaur023/FoodRescue.git
cd FoodRescue
npm ci
```

Copy [.env.example](.env.example) to `.env` in the project root. In PowerShell, run `Copy-Item .env.example .env`. On macOS or Linux, run `cp .env.example .env`. Skip this step if you already have a configured file.

```sh
npm run build
npm start
```

Open [localhost:3000](http://localhost:3000). Express serves the built React app and the API together. Rebuild after frontend edits and restart the server after backend or environment changes.

<details>
<summary><strong>Environment variables</strong></summary>

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Defaults to `mongodb://127.0.0.1:27017/food_rescue`. Replace it with an Atlas URI for a hosted database. |
| `PORT` | Local HTTP port, default `3000`. |
| `GEMINI_API_KEY` | Optional. Enables drafting and sends submitted notes to Google. Keep personal information out of notes. |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-flash-lite-latest`. |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | Optional pickup notifications for previously verified addresses. Signup works without Brevo. |

Keep secrets on the server. Never commit your `.env` file.

</details>

## Architecture

```mermaid
flowchart LR
    UI["React + Vite · Vercel"] -->|/api| API["Express + Node.js · Render"]
    API -->|Mongoose| DB[("MongoDB Atlas")]
    API -->|Listing notes| AI["Gemini"]
    API -->|Optional notifications| Mail["Brevo"]
    style UI fill:#e5f3da,stroke:#146046,color:#103e32
    style API fill:#103e32,stroke:#103e32,color:#ffffff
    style DB fill:#fff4d7,stroke:#b98128,color:#533510
```

| Component | Implementation |
| --- | --- |
| [React dashboard](src/main.jsx) | Role-specific forms, search, filters and board refresh every 15 seconds. |
| [Accounts](server/auth.js) | Role checks, salted scrypt password hashes and expiring sessions. Changing the password rotates the session token. |
| [Donation API](server/app.js) | Validates listings, processes photos with Sharp and checks ownership on edits. A conditional MongoDB update prevents two volunteers from reserving the same listing. |
| [Gemini adapter](server/gemini.js) | Limits generated output to editable listing fields. Pickup location and deadline stay under donor control. |

### Deployment

The [Vercel rewrite](vercel.json) forwards `/api/*` to the Render service. On Render, use `npm ci && npm run build` as the build command and `npm start` as the start command. Configure database and provider credentials there. For a fork, update the rewrite destination to your backend URL.

## Tests

With MongoDB running locally, run the [Node.js test suite](server/test.js).

```sh
npm test
```

The suite creates a temporary database and drops it after the run. To use another MongoDB instance, set `TEST_URI` in the shell to a dedicated test connection. Gemini responses are mocked.

| Area | Checks |
| --- | --- |
| Accounts | Direct signup, duplicate email, wrong role, password change and old-session rejection |
| Listings | Invalid photos, gallery edits, owner permissions and authenticated photo access |
| Pickup | Reservation conflicts, release, pickup code validation and collection history |
| Drafting | Invalid responses, unexpected fields and out-of-range portions |

## Limitations

- New accounts use email and password without email verification. NGO affiliations are self-declared.
- The board refreshes periodically. A listing can be reserved by someone else between refreshes.
- The free backend may take time to wake up after inactivity. If Gemini is unavailable, donors can still publish manually.
- Food condition and allergen details are donor-reported. The app cannot independently verify them.

## 🤖 AI-Assisted Development — Code0

Code0 is a VS Code extension provided by Frigga Cloud for AI-assisted software development.

- Extension: https://marketplace.visualstudio.com/items?itemName=frigga.code0

The intended approach is to use AI as a development assistant while independently reviewing, understanding, and validating its suggestions.

### Code0 Development Activities

The following activities are planned for Code0-assisted development and verification. Actual observations and outcomes will be recorded after completion.

| Activity | Intended Code0 Assistance | Independent Verification | Status |
|----------|---------------------------|--------------------------|--------|
| Architecture analysis | Understand application structure and data flow | Review source files and trace application workflow | Completed |
| API review | Review backend API implementation | Validate request and response behavior | Completed |
| Input validation | Identify missing validation and edge cases | Test valid and invalid inputs | Completed |
| Database debugging | Review MongoDB connection configuration | Verify database connectivity and deployment logs | Completed |
| Testing and refactoring | Identify potential bugs and improvements | Execute tests and review code changes | Completed |

### Independent Engineering Responsibility

AI-generated suggestions are not accepted blindly. Development decisions should be supported by source code review, manual testing, debugging, and an understanding of the underlying implementation.

---

<div align="center">

**Prabhjot Kaur** · Master of Computer Applications (MCA)

[GitHub](https://github.com/PrabhjotKaur023) · [LinkedIn](https://www.linkedin.com/in/prabhjotkaur32/) · [Open Food Rescue](https://food-rescue-vert.vercel.app/)

</div>
