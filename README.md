# Food Rescue

A neighbourhood pickup board for surplus food. A donor shares a public meeting point and a deadline. Volunteers see what is still available and can reserve a pickup without duplicating a trip.

## Short interactive demo

1. Choose Donor, register with your email and profile, then enter the emailed six-digit code, then click **Share food**. If Gemini is configured, open **Draft with Gemini**, enter “12 wrapped sandwiches containing wheat” and generate a draft. Review all fields or enter them manually.
2. Add a public pickup point, city and a time an hour from now. Publish and search by city.
3. Use a separate browser to register as Volunteer and reserve the listing. Refresh the donor board and check Reserved. Only the reserving volunteer can confirm or release it.
4. Release the reservation, reserve again and enter the pickup code shown to the donor under Reserved at handover. Open **History**. Completed pickups remain after the deadline. Expired listings appear separately and do not count toward impact.

## Dashboard

- Search by food or city and filter by Veg or Non-Veg. Existing unclassified listings appear under All food. The countdown turns red during the last hour.
- Edit or delete your own available donations. A reservation locks both operations. Deleting a listing requires confirmation.
- The history tab shows personal completed pickups and expired listings you owned or still held at expiry. The counters count confirmed handovers and sum their portions. Older collections without a stored volunteer ID cannot be attributed to a volunteer.
- My profile updates name, phone, city, account type within the same role and optional organization. The verified address and role stay fixed. Reservation contact details are snapshots.
- Brevo sends separate reservation and collection messages to the donor and volunteer. Delivery is best effort. A failure is logged and does not reverse a saved pickup. Tests use a fake mailbox.

## Run locally

Use Node.js 22.13+ and MongoDB running locally or a dedicated Atlas database. From the project root:

```sh
npm ci
npm run build
npm start
```

Open http://localhost:3000. Configure Brevo before signing up. The default database is mongodb://127.0.0.1:27017/food_rescue. For custom settings copy .env.example to .env before starting. Rebuild after frontend edits.

## Deploy as one Node web service

Push the project files to GitHub with package.json at the root. Connect the repository to a Node web service such as Render. Use Node 22.13+ and the following settings.

| Setting | Value |
| --- | --- |
| Build | npm ci && npm run build |
| Start | npm start |
| MONGODB_URI | Atlas connection string with database name and database user credentials |
| BREVO_API_KEY | Required server secret for signup email |
| BREVO_SENDER_EMAIL | Sender address verified in Brevo |
| GEMINI_API_KEY | Optional server secret from Google AI Studio |
| GEMINI_MODEL | A model available to your key that supports generateContent and JSON output |

Allow the hosting service's outbound addresses in Atlas. Leave PORT to the host. Keep secrets out of Git, browser code and screenshots. Run the demo above on the deployed host.

## How it works

- React and Vite render a responsive board with search and 15-second refreshes. Express serves the production files and JSON routes from one origin.
- POST /api/auth/register sends a [Brevo transactional email](https://developers.brevo.com/reference/send-transac-email). POST /api/auth/verify and /api/auth/login issue a 24-hour session. The server verifies the X-Session header and reads the role from MongoDB. Passwords use salted scrypt. Signing in replaces the previous session. POST /api/logout revokes it.
- GET /api/donations returns up to 200 active records plus personal history, earliest deadline first. Donors see only their own listings. Volunteers see the community board. POST /api/donations validates strings, whole portions from 1 to 1000 and future deadlines.
- POST /api/donations/:id/reserve uses a conditional MongoDB update through Mongoose. Two simultaneous attempts cannot both move the same listing from Available to Reserved.
- Reservations store a volunteer account ID. Only that volunteer can release or collect. A stale claim returns HTTP 409.
- Donor-only POST /api/draft sends only the notes to Gemini. The server selects three editable fields from the result. Neither pickup location nor deadline is inferred. The form remains usable when AI is unavailable.

## Testing and limitations

Run npm test with MongoDB on localhost port 27017 or set TEST_URI in the shell for a dedicated test server. The suite creates and removes a randomly named test database. It covers invalid dates and quantities, concurrent reservations, wrong tokens, release, collection, persistence and malformed AI output. Gemini tests use simulated responses. A real API key is needed for a live smoke test.

This is a demo for public listings. Roles are self-selected at registration. Email verification checks inbox access only. NGO membership and phone numbers are self-declared. There is no identity verification, password reset, donor moderation or food safety check. Expired records remain in MongoDB. AI requests have a shared six-per-minute process limit. Configure provider quotas before public use.

## AI development notes

Codex assisted with implementation and tests. Code0 Chat reported a missing Copilot CLI during setup. No successful Code0 development activity is claimed.

## Board preview

![Food Rescue landing page](board.png)

The canvas intro plays on each signed-out home page load unless reduced motion is requested. Click or tap the paper to start the burn immediately, or wait three seconds.

Landing page [food photograph](https://images.unsplash.com/photo-1512621776951-a57141f2eefd) from [Unsplash](https://unsplash.com/license).

## Email and pickup codes

Set BREVO_API_KEY and BREVO_SENDER_EMAIL in the server environment or local .env and restart. Never prefix them with VITE_. Without both settings new signup is unavailable. No real messages are sent during tests.

The signup code expires after ten minutes or five incorrect attempts. Resending after 60 seconds replaces the earlier code. Pending registrations and throttling are held in memory for a single server process. Restarting invalidates pending codes. Old username-only accounts need to register with email.

Only the owning donor sees the reserving volunteer's name, phone, city, self-declared affiliation and handover code. Release or collection removes those details from the listing. After five failed pickup attempts, release and reserve again. The pickup code confirms handover, not identity. Use HTTPS, keep database access private and restrict provider quotas before public deployment.

## Donation photos

Donors can preview, replace or remove one optional JPEG, PNG or WebP up to 5 MB before posting. The browser resizes it and sends a JPEG. Sharp validates and re-encodes the image before MongoDB storage. The authenticated photo endpoint serves unexpired listings to volunteers and the owning donor. Photos are excluded from board polling and Gemini drafts.
