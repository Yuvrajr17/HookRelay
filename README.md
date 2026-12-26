# HookRelay

**A webhook delivery management and observability platform.**

HookRelay lets developers configure webhook destinations, publish events, observe delivery attempts, simulate receiver failures, and recover failed deliveries through retries, replay, and a dead-letter queue (DLQ).

## Features

- **Destination management** — create and list destinations with a receiver scenario and configurable retry policy.
- **Event publishing** — submit an event with a destination, event type, JSON payload, and optional client-supplied idempotency-key field (stored as event metadata; it is not currently enforced as a uniqueness constraint).
- **Delivery processing** — a background worker polls MongoDB for eligible events and claims work using an atomic update with a time-limited processing lease.
- **Retry with exponential backoff** — transient failures are rescheduled using `baseDelaySeconds × 2^(attemptNumber - 1)`, capped by `maxDelaySeconds`.
- **Attempt history** — inspect each delivery attempt, including outcome, HTTP-like status code, response time, trigger, and error message.
- **Dead-letter queue** — events that exhaust their configured attempts move to `dead_lettered`; inspect their history and manually retry them.
- **Replay** — create a fresh event from an existing event while retaining a reference to the original.
- **Receiver simulation** — test success, persistent failure, fail-first-N, and process-then-timeout scenarios without requiring an external webhook service.
- **Duplicate-processing protection in the simulator** — a unique `(destinationId, eventId)` record prevents the simulated business operation from being applied twice in the process-then-timeout scenario.
- **Dashboard and UI** — view delivery activity, manage destinations, browse events, inspect event timelines, and recover DLQ items.

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React 19, React Router, Vite, Tailwind CSS 4, Axios, Lucide React |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB |
| Backend middleware | Helmet, CORS, dotenv |
| Development / quality | Nodemon, Oxlint |

## Application architecture

The React client communicates with the Express REST API. The API persists destinations and events in MongoDB. A background delivery worker runs alongside the API process, claims eligible events, invokes the simulated receiver, records attempts, and schedules retries or moves exhausted events to the DLQ.

See [docs/architecture.md](docs/architecture.md) for the component diagram, event lifecycle, and data model.

## Project structure

```text
HookRelay/
├── client/
│   ├── src/
│   │   ├── api/              # Axios client and API modules
│   │   ├── components/       # Shared layout and UI components
│   │   ├── features/         # Destination and event forms/tables
│   │   └── pages/            # Dashboard, destinations, events, detail, DLQ
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/           # MongoDB connection
│   │   ├── controllers/      # Request handlers
│   │   ├── models/           # Mongoose models
│   │   ├── routes/           # REST routes
│   │   ├── services/         # Simulated receiver
│   │   ├── utils/            # Retry delay calculation
│   │   └── workers/          # Background delivery worker
│   └── package.json
├── docs/
│   ├── architecture.md
│   └── screenshots/            # Application and Code0 evidence screenshots
└── README.md
```

## Prerequisites

- Node.js 22 LTS (or a version supported by the installed Vite release)
- npm
- MongoDB running locally, or a MongoDB connection string

## Setup and installation

1. Clone the repository:

   ```bash
   git clone https://github.com/Yuvrajr17/HookRelay.git
   cd HookRelay
   ```

2. Install backend dependencies:

   ```bash
   cd server
   npm install
   ```

3. Create `server/.env` from the example:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Edit `server/.env` and set `MONGODB_URI` to your MongoDB connection string. For a local MongoDB instance, the example URI is suitable if MongoDB is listening on the default port.

5. Install frontend dependencies in a second terminal:

   ```bash
   cd client
   npm install
   ```

6. Create `client/.env` from its example if you need to override the API URL:

   ```bash
   cp .env.example .env
   ```

   The default frontend API URL is `http://localhost:5000/api`, so this file is optional for local development.

## Environment variables

### Backend — `server/.env`

| Variable | Description | Example |
|---|---|---|
| `PORT` | Express API port | `5000` |
| `NODE_ENV` | Runtime environment | `development` |
| `MONGODB_URI` | MongoDB connection URI | `mongodb://127.0.0.1:27017/hookrelay` |
| `CLIENT_URL` | Allowed frontend origin for CORS | `http://localhost:5173` |

### Frontend — `client/.env`

| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL for the API; `/api` is included | `http://localhost:5000/api` |

Do not commit real `.env` files, database credentials, or other secrets.

## Run the application

Start the backend (it connects to MongoDB, starts the HTTP server, and starts the delivery worker):

```bash
cd server
npm run dev
```

Start the frontend in another terminal:

```bash
cd client
npm run dev
```

Open the Vite URL printed in the frontend terminal (normally `http://localhost:5173`).

For a production frontend build:

```bash
cd client
npm run build
```

For frontend linting:

```bash
cd client
npm run lint
```

The backend has `start` and `dev` scripts. The frontend has `dev`, `build`, `lint`, and `preview` scripts.

## API reference

All endpoints are prefixed with `/api`. Successful responses use a JSON envelope containing `success` and, where applicable, `data`.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | API health check |
| `GET` | `/destinations` | List destinations |
| `POST` | `/destinations` | Create a destination |
| `GET` | `/events` | List the latest events (up to 100) |
| `POST` | `/events` | Create and queue an event |
| `GET` | `/events/:id` | Get event details |
| `GET` | `/events/:id/attempts` | Get an event's delivery attempts |
| `POST` | `/events/:id/replay` | Replay an event as a new event |
| `GET` | `/dlq` | List dead-lettered events |
| `GET` | `/dlq/:id/attempts` | Get attempts for a dead-lettered event |
| `POST` | `/dlq/:id/retry` | Queue a dead-lettered event for another retry cycle |

### Destination scenario values

- `always_success`
- `fail_first_n`
- `always_fail`
- `process_then_timeout`

A destination also stores `retryPolicy.maxAttempts`, `retryPolicy.baseDelaySeconds`, and `retryPolicy.maxDelaySeconds`.

### Event creation payload

```json
{
  "destinationId": "<destination MongoDB ObjectId>",
  "eventType": "order.created",
  "payload": {
    "orderId": "order_123",
    "amount": 1499
  },
  "idempotencyKey": "optional-client-key"
}
```

`destinationId`, `eventType`, and `payload` are required. The payload must be a JSON object, and the destination must exist and be enabled. The optional `idempotencyKey` is stored on the event; duplicate event creation is not currently rejected based on this field.

## Screenshots and demonstration

The following screenshots were captured from the running HookRelay application.

### Dashboard overview
![HookRelay dashboard overview](docs/screenshots/dashboard.webp)

### Destination management
![HookRelay destination management](docs/screenshots/destinations.webp)

### Event creation
![HookRelay event creation form](docs/screenshots/events.webp)

### Event details and delivery attempt history
![HookRelay event details and delivery timeline](docs/screenshots/event-detail.webp)

### Dead-letter queue
![HookRelay dead-letter queue](docs/screenshots/dlq.webp)

### DLQ attempt inspection
![HookRelay DLQ attempt history](docs/screenshots/dlq-attempts.webp)

**Live demo:** No hosted demonstration URL has been provided yet. The application can be run locally using the instructions above.

## AI-assisted development experience — Code0

Code0 was used as an engineering assistant during repository exploration, backend investigation, and frontend implementation planning. I used its repository-aware capabilities to inspect project structure and dependencies, investigate existing backend workflows, and organise the frontend MVP into manageable tasks. Code0 suggestions were treated as assistance and were checked against the source code and running application.

### 1. Repository architecture exploration

**Code0 capability:** Code Graph — Modules view.

I used the module-level graph to inspect the separation between the `client/` and `server/` packages and identify the main backend areas, including configuration, routes, controllers, models, services, workers, and utilities.

**How it helped:** It gave me an initial map of the repository and helped me locate the parts of the codebase relevant to the frontend work.

**Independent verification:** I checked the corresponding directories and source files in the repository.

**Outcome:** I had a clearer understanding of the project's high-level structure before making frontend changes.

### 2. File-level dependency analysis

**Code0 capability:** Code Graph — Files view.

I used the file-level graph to explore relationships between files such as `server.js`, `deliveryWorker.js`, `receiverSimulator.js`, `retryDelay.js`, route files, controllers, and models.

**How it helped:** It made cross-file relationships easier to navigate and helped me identify which files to inspect when following backend behaviour.

**Independent verification:** I reviewed the relevant imports, route registrations, controller functions, and worker implementation in the source code.

**Outcome:** I developed a more concrete understanding of the backend's file dependencies and component boundaries.

### 3. Backend workflow investigation

**Code0 capability:** Repository Chat and source-code investigation.

I asked Code0 to investigate the event lifecycle, including destination creation, event processing, background delivery, retry scheduling, simulator idempotency, Dead Letter Queue handling, manual retry, and event replay. The prompt explicitly asked it to identify actual file paths and functions and distinguish verified behaviour from assumptions.

**How it helped:** It organised the investigation around the main backend workflows and directed attention to the source files involved in each stage.

**Independent verification:** I inspected the relevant backend files and exercised the application workflows, including delivery processing, retry behaviour, destination configuration, and DLQ recovery.

**Outcome:** I gained a clearer understanding of the existing backend before integrating the frontend. The investigation was used for understanding and planning; it was not treated as proof that every described behaviour worked.

### 4. Frontend MVP planning and task breakdown

**Code0 capability:** Repository Chat and Tasks.

I used Code0 to plan a frontend MVP around the existing backend APIs and the assessment time constraint. The proposed plan covered the React application shell, routing, shared styling, Axios configuration, API modules, destination and event workflows, event details, attempt history, and DLQ operations. It also grouped the work into foundation, core delivery workflows, and finishing tasks.

**How it helped:** It provided an implementation sequence and helped keep the frontend scope aligned with the existing API rather than introducing unnecessary backend changes or extra dependencies.

**Independent verification:** I checked the existing API endpoints and response structures, then tested the implemented frontend workflows against the running backend.

**Outcome:** The plan served as a development guide for building the frontend around the existing HookRelay backend. The task screenshot records the proposed breakdown, not a claim that every task was executed by Code0.

### Code0 evidence

The following screenshots document the Code0 workflows described above:

| Evidence | What it demonstrates |
|---|---|
| Module-level Code Graph | High-level separation of client and server modules. |
| File-level Code Graph | Relationships between frontend and backend source files. |
| Backend investigation prompt | The scope and constraints of the repository investigation. |
| Investigation response | Code0's source-exploration activity and architecture findings. |
| Frontend MVP plan | Proposed frontend architecture and implementation approach. |
| Task breakdown | Decomposition of the frontend work into phases and tasks. |

![Code0 module-level graph](docs/screenshots/code0-module-graph.webp)

![Code0 file-level graph](docs/screenshots/code0-file-graph.webp)

![Code0 backend investigation prompt](docs/screenshots/code0-investigation-prompt.webp)

![Code0 investigation response](docs/screenshots/code0-investigation-result.webp)

![Code0 frontend MVP plan](docs/screenshots/code0-frontend-plan.webp)

![Code0 task breakdown](docs/screenshots/code0-task-breakdown.webp)

### Independent validation

The resulting application was checked separately from Code0's explanations and plans. Reported regression checks covered backend/API health, MongoDB connectivity, worker execution, frontend loading, destination listing and creation, required-field validation, retry-policy validation, and persistence after refresh. Manual workflow checks also covered event delivery, delivery-attempt history, retry/replay, and DLQ recovery.

Code0 helped me navigate the repository and structure the investigation and implementation plan. I remained responsible for reviewing the source code, making implementation decisions, resolving issues, and validating application behaviour.

## Testing notes

The project regression checks reported during development covered backend/API health, MongoDB connectivity, worker execution, frontend loading, destination listing/creation, required-field validation, retry-policy validation, and persistence after refresh. Re-run the checks from a clean local setup before relying on these results in another environment.

## Known scope and limitations

- The receiver is a **simulator**, not an outbound HTTP webhook client.
- The delivery worker is started by the API server process and polls MongoDB on an interval; this MVP is not a distributed queue deployment.
- The current API does not implement authentication or user/tenant isolation.
- No hosted live demo URL is currently provided; run the application locally using the instructions above.

## Repository

[https://github.com/Yuvrajr17/HookRelay]
