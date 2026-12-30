
# 🍲 FoodRescue – Connecting Surplus Food with Those in Need

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=nodedotjs)
![Express.js](https://img.shields.io/badge/Express.js-API-000000?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb)
![Vercel](https://img.shields.io/badge/Vercel-Deployment-black?logo=vercel)
![Render](https://img.shields.io/badge/Render-Hosting-46E3B7?logo=render)

## 📌 Project Overview

FoodRescue is a full-stack MERN application designed to reduce food waste by connecting food donors with volunteers and communities in need.

The platform provides a centralized community board where surplus food can be listed, discovered, reserved, and collected. It aims to simplify food redistribution through technology while promoting sustainability and social responsibility.

This project was developed as part of the Software Developer Intern technical assessment for **Frigga Cloud Labs**.

## 🌐 Live Demonstration

- **Live Application:** https://food-rescue-vert.vercel.app/
- **GitHub Repository:** https://github.com/PrabhjotKaur023/FoodRescue

## 🎯 Problem Statement

Large quantities of edible food are wasted every day while many communities struggle with food insecurity.

The lack of a centralized coordination platform makes it difficult for food donors and volunteers to communicate and distribute surplus food efficiently.

FoodRescue addresses this problem by providing a digital platform that simplifies food donation, discovery, reservation, and pickup coordination.

## ✨ Key Features

### Food Donation Management

- Create and manage surplus food listings.
- Provide food details, quantity, and pickup information.
- Track donation availability and status.
- Manage existing donations.

### Community Food Board

- Discover available food donations.
- Browse donation details.
- Reserve food for collection.
- Coordinate food pickup.

### User Management

- User registration and login.
- User profile management.
- Donor and volunteer workflows.
- Donation and pickup history.

### Impact Tracking

- Track completed food pickups.
- Monitor donation activity.
- Encourage community participation and food waste reduction.

### AI Integration

- Google Gemini API integration.
- AI-assisted functionality within the application.

### Notifications

- Direct signup with email and password. Optional Brevo pickup notifications only for previously verified addresses.
- Communication related to donation and pickup activities.

## 🛠️ Technology Stack

| Category | Technology |
|----------|------------|
| Frontend | React.js |
| Build Tool | Vite |
| Backend | Node.js |
| API Framework | Express.js |
| Database | MongoDB Atlas |
| AI Integration | Google Gemini API |
| Email Service | Brevo API |
| Frontend Hosting | Vercel |
| Server Hosting | Render |
| Version Control | Git and GitHub |
| Development Environment | Visual Studio Code |

## 🏗️ Application Architecture

The application follows a client-server architecture with separate frontend, backend, and database layers.

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B -->|HTTP Requests| C[Express REST API]
    C --> D[Node.js Backend]
    D --> E[(MongoDB Atlas)]
    D --> F[Google Gemini API]
    D --> G[Brevo Email API]
    E --> D
    D --> C
    C -->|JSON Response| B
```

### Architecture Responsibilities

- **Presentation Layer:** React components handle user interactions and application interfaces.
- **Application Layer:** Node.js and Express handle business logic, API requests, and responses.
- **Data Layer:** MongoDB Atlas provides cloud-based persistent data storage.
- **Integration Layer:** Gemini and Brevo provide external AI and email capabilities.

## 📂 Project Structure

```text
FoodRescue/
│
├── public/              # Public assets
├── src/                 # React frontend source code
├── server/              # Backend application
│   └── start.js         # Server entry point
├── .env.example         # Environment variable template
├── .gitignore           # Git exclusion rules
├── board.png            # Application screenshot
├── index.html           # HTML entry point
├── package.json         # Dependencies and scripts
├── package-lock.json    # Dependency lock file
└── README.md            # Project documentation
```

## 🔄 Application Workflow

```mermaid
flowchart LR
    A[User Registration] --> B[Login]
    B --> C[Create Food Donation]
    C --> D[Community Board]
    D --> E[Reserve Food]
    E --> F[Coordinate Pickup]
    F --> G[Complete Collection]
    G --> H[Track Impact]
```

## ⚙️ Installation and Setup

### Prerequisites

Make sure the following tools are installed:

- Node.js
- npm
- Git
- Visual Studio Code
- MongoDB Atlas account

### 1. Clone the Repository

```bash
git clone https://github.com/PrabhjotKaur023/FoodRescue.git
cd FoodRescue
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory using `.env.example` as a reference.

```env
MONGODB_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_gemini_api_key
BREVO_API_KEY=your_brevo_api_key
```

Configure any additional variables required by `.env.example`.

Never commit actual API keys, database passwords, or other credentials to GitHub.

### 4. Build the Application

```bash
npm run build
```

### 5. Start the Application

```bash
npm run start
```

Open the local URL displayed in the terminal.

## 🗄️ Database Integration

MongoDB Atlas is used as the cloud database for the application.

The database supports persistent storage of application information, including user records, food donations, reservations, and related activity.

The backend connects to MongoDB using the connection string stored in the `MONGODB_URI` environment variable.

## 🔐 Security and Development Practices

- Environment variables for sensitive credentials.
- `.gitignore` configuration to exclude secret files.
- Separation of frontend and backend responsibilities.
- Structured API request and response handling.
- Input validation and error handling.
- Git-based version control.
- Restricted MongoDB network access.
- Cloud-based deployment configuration.

## 🧪 Testing and Debugging

Testing focuses on validating major application workflows, API behavior, and database operations.

| Test Scenario | Expected Outcome |
|---------------|------------------|
| User registration | User account is created successfully |
| User login | Valid credentials allow access |
| Invalid login | Appropriate error is displayed |
| Food donation | Donation is stored in the database |
| Food reservation | Available food can be reserved |
| Pickup completion | Donation status is updated |
| Invalid input | Invalid data is handled appropriately |
| Database connection | Backend connects to MongoDB Atlas |
| AI integration | Gemini requests return appropriate responses |
| Email integration | Unverified addresses receive no notifications |

The table describes expected behavior. Final execution results should be recorded after testing.

### Deployment Debugging

During cloud deployment, the application encountered a MongoDB connection failure.

The frontend build completed successfully, but the backend could not establish a database connection.

The issue was addressed by:

1. Configuring the MongoDB Atlas connection string.
2. Adding environment variables to Render.
3. Identifying the MongoDB network access restriction.
4. Allowlisting Render outbound IP ranges.
5. Redeploying the application.

**Outcome:** The Render deployment completed successfully, and the Node.js server started listening on port 10000.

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

## 📸 Application Screenshot

### Community Food Board

![FoodRescue Community Board](./board.png)

For an interactive demonstration, visit the live application:

https://food-rescue-vert.vercel.app/

## 🚀 Cloud Deployment

### Deployment Platforms

- **Vercel:** Frontend deployment.
- **Render:** Node.js web service.
- **MongoDB Atlas:** Cloud database.

### Render Configuration

| Configuration | Value |
|--------------|-------|
| Runtime | Node.js |
| Branch | main |
| Build Command | npm install && npm run build |
| Start Command | npm run start |
| Instance Type | Free |

Sensitive environment variables are configured through the hosting platform rather than committed to the repository.

## ⚠️ Known Limitations

- Render free instances may experience cold-start delays.
- AI functionality depends on Gemini API availability and usage limits.
- New accounts do not verify email ownership and receive no emails. Pickup codes remain required.
- Internet connectivity is required for cloud-based functionality.
- Food quality and safety require verification by donors and recipients.

## 🔮 Future Enhancements

- Real-time donation and pickup tracking.
- Location-based food discovery.
- Map-based donor and volunteer coordination.
- Food expiry reminders.
- Advanced impact analytics dashboard.
- NGO and community organization integration.
- Enhanced accessibility and mobile experience.
- Expanded automated testing and CI/CD workflows.

## 🌱 Social Impact

FoodRescue contributes towards the United Nations Sustainable Development Goals:

- **SDG 2:** Zero Hunger.
- **SDG 12:** Responsible Consumption and Production.
- **SDG 13:** Climate Action.

The project demonstrates how software engineering can address practical social and environmental challenges.

## 👩‍💻 Developer

**Prabhjot Kaur**

Master of Computer Applications (MCA)

- GitHub: https://github.com/PrabhjotKaur023
- LinkedIn: https://www.linkedin.com/in/prabhjotkaur32/

## 🙏 Acknowledgements

- Frigga Cloud Labs — Software Developer Intern Technical Assessment
- MongoDB Atlas
- Google Gemini
- Brevo
- Vercel
- Render
- React and Node.js communities

---

<p align="center">
  <b>Rescue Food. Reduce Waste. Create Impact.</b>
</p>

<p align="center">
  Developed by Prabhjot Kaur
</p>
