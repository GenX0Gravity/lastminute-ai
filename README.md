# LastMinute AI - Proactive Plan & Prepare

**LastMinute AI** is an advanced, AI-driven task management and crisis rescue workspace designed to help users never miss critical deadlines, exams, commitments, or assignments. Instead of sending passive notifications, it uses generative AI to actively plan schedule slots, predict delays, block distractions, and calibrate recovery procedures in real-time.

---

## 🗺️ System Architecture

```mermaid
graph TD
  User[👤 Client Web UI] --> Auth[Firebase Authentication]
  User --> Db[Firestore Database]
  User --> Next[Next.js Server API Routes]
  
  Next --> Gemini[Gemini 2.5 Flash API]
  Next --> GCal[Google Calendar Sync Client]
  
  subgraph AI Engine Modules
    direction LR
    Matrix[Eisenhower Classifier]
    Roadmap[Roadmap Generator]
    Rescue[Emergency Rescue]
    Coach[AI Productivity Coach]
  end

  Next --> Matrix
  Next --> Roadmap
  Next --> Rescue
  Next --> Coach
```

---

## 🚀 Quick Start & Installation

### 1. Prerequisites
- **Node.js** version 20+
- **Firebase Account** with a Firestore database and Authentication enabled.
- **Google AI Studio Key** for Gemini models.

### 2. Configuration Setup
Clone the repository and create an `.env.local` file in the root using the template:

```bash
cp .env.example .env.local
```

Fill in your client Firebase configs and Google Generative API credentials:
```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_key
GEMINI_API_KEY=your_gemini_api_key
```

### 3. Install & Start Development
Install the package dependencies:
```bash
npm install
```

Start the local development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📡 API Documentation

LastMinute AI registers 11 server API routes under `/api/ai/*`:

| Route | Method | Payload | Output Description |
|---|---|---|---|
| `/api/ai/plan` | `POST` | `{ commitment }` | Generates a multi-phase milestone action plan and strategic analysis roadmap. |
| `/api/ai/decide-tasks` | `POST` | `{ tasks }` | Classifies active tasks into Eisenhower matrix quadrants with confidence ratings and reasoning chains. |
| `/api/ai/rescue-task` | `POST` | `{ task, allTasks }` | Formulates Emergency Rescue Plans: splits tasks, postpones low-priority work, and sets hourly agendas. |
| `/api/ai/weekly-insights` | `POST` | `{ tasks, onboarding }` | Analyzes historical logs to calculate delay rates and suggest slot optimizations. |
| `/api/ai/learn-patterns` | `POST` | `{ tasks, profile }` | Synthesizes user work patterns and commits rules to the AI memory bank. |
| `/api/ai/chat` | `POST` | `{ message, history }` | Standard chat assistant for planning workspace support. |
| `/api/ai/coach` | `POST` | `{ message, history, stressLevel }` | Adaptive coach supporting Strict Mentor, Supporter, or Analyst personas. |
| `/api/ai/estimate-task` | `POST` | `{ task }` | Estimates difficulty, focus minutes, and urgencies for newly created tasks. |
| `/api/ai/predict-risk` | `POST` | `{ task }` | Evaluates deadline risk probabilities and failure factors. |
| `/api/ai/recommend-habits` | `POST` | `{ onboarding }` | Suggests routine habits matching user schedules. |
| `/api/ai/voice-assistant` | `POST` | `{ transcript }` | Parses verbal instructions into database commands (ADD_TASK, etc.). |

---

## 🔒 Security Best Practices

- **Firebase Firestore Security Rules**: Enforces user authentication checks on `/users/{userId}` directories so users only access their own tasks or milestones. Rules are defined in `firestore.rules`.
- **Environment variables**: Server-side API keys (`GEMINI_API_KEY`) are kept on the server and never exposed to the client side.
- **Client Fallbacks**: A global React `ErrorBoundary` wraps the layout body, isolating layout exceptions and showing recovery prompts.

---

## ☁️ Deployment Instructions

### Deploy to Google Cloud Run
LastMinute AI is dockerized and ready for Google Cloud Run deployment:

1. Build the Docker container:
   ```bash
   docker build -t gcr.io/[PROJECT_ID]/lastminute-service .
   ```
2. Push container to Google Artifact Registry:
   ```bash
   docker push gcr.io/[PROJECT_ID]/lastminute-service
   ```
3. Deploy to Cloud Run:
   ```bash
   gcloud run deploy lastminute-service \
     --image gcr.io/[PROJECT_ID]/lastminute-service \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated
   ```

### CI/CD Pipeline via GitHub Actions
A pipeline is configured in `.github/workflows/deploy.yml` which triggers on push to the `main` branch. It installs dependencies, verifies production build compilation, builds the container, and deploys it automatically to Google Cloud Run. Set the required secrets (`GCP_PROJECT_ID`, `GCP_SA_KEY`, `GEMINI_API_KEY`) in your GitHub repository settings.
