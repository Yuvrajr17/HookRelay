# HookRelay — System Architecture

## Component architecture

```mermaid
flowchart LR
    U[Developer / Operator] --> UI[React + Vite Client]
    UI -->|REST / JSON| API[Express API]
    API -->|Read / write| DB[(MongoDB)]
    API -->|Create / inspect| EV[Event documents]
    DB --> WORKER[Delivery Worker]
    WORKER -->|Claim eligible event| DB
    WORKER --> RECEIVER[Simulated Receiver]
    RECEIVER -->|Scenario outcome| WORKER
    WORKER -->|Persist attempt and status| DB
    DB -->|Events, attempts, destinations| API
    API -->|JSON response| UI
```

## Main components

| Component | Responsibility |
|---|---|
| React client | Dashboard, destination management, event publishing/listing, event detail and attempt timeline, DLQ recovery |
| Express API | Validates requests and exposes destination, event, attempt, replay, DLQ, and health endpoints |
| MongoDB / Mongoose | Persists destinations, events, delivery attempts, and simulator idempotency records |
| Delivery worker | Polls for eligible events, atomically claims one, invokes the receiver simulator, records the outcome, and schedules a retry or DLQ transition |
| Receiver simulator | Produces deterministic success/failure/timeout scenarios for testing delivery behavior |

## Event delivery lifecycle

```mermaid
stateDiagram-v2
    [*] --> queued: Event created
    queued --> processing: Worker claims event
    retry_scheduled --> processing: Retry becomes due
    processing --> delivered: Receiver succeeds
    processing --> retry_scheduled: Failure / timeout and attempts remain
    processing --> dead_lettered: Attempts exhausted
    dead_lettered --> queued: Manual retry
    delivered --> [*]
```

Replay is a separate API operation: it creates a new queued event with the same destination, event type, and payload, and stores a reference to the original event.

## Retry and worker behavior

1. The worker polls MongoDB approximately once per second.
2. It atomically claims an eligible queued/retry-scheduled event, or a processing event whose lease has expired.
3. A 30-second lease is set while the event is processing.
4. The receiver simulator returns a success, failure, or timeout outcome according to the destination scenario.
5. A `DeliveryAttempt` record is stored for each completed simulator invocation.
6. If another attempt is allowed, the worker schedules the next attempt using exponential backoff:

   `delaySeconds = min(baseDelaySeconds × 2^(attemptNumber - 1), maxDelaySeconds)`

7. If no attempts remain, the event is marked `dead_lettered`.
8. A manual DLQ retry adds another retry allowance based on the destination's configured `maxAttempts`, queues the event immediately, and preserves its earlier attempt history.

## Receiver scenarios

| Scenario | Simulated behavior |
|---|---|
| `always_success` | Returns success |
| `always_fail` | Returns a simulated server failure |
| `fail_first_n` | Fails the configured initial attempts, then succeeds |
| `process_then_timeout` | Records the business operation, then simulates a lost acknowledgement; a unique `(destinationId, eventId)` index detects the duplicate on redelivery |

## Persistence model

```mermaid
erDiagram
    DESTINATION ||--o{ EVENT : receives
    EVENT ||--o{ DELIVERY_ATTEMPT : records
    DESTINATION ||--o{ PROCESSED_EVENT : deduplicates

    DESTINATION {
      ObjectId _id
      string name
      string scenario
      boolean isEnabled
      int maxAttempts
      int baseDelaySeconds
      int maxDelaySeconds
    }
    EVENT {
      ObjectId _id
      string eventId
      ObjectId destinationId
      string eventType
      object payload
      string status
      int attemptsMade
      int maxAttempts
      datetime nextAttemptAt
      string lastError
      ObjectId originalEventId
    }
    DELIVERY_ATTEMPT {
      ObjectId _id
      ObjectId eventId
      int attemptNumber
      string trigger
      string outcome
      int statusCode
      int responseTimeMs
    }
    PROCESSED_EVENT {
      ObjectId _id
      ObjectId destinationId
      string eventId
      string payloadHash
      boolean effectApplied
    }
```

### Important indexes

- `Event`: unique `eventId`; compound `{ status, nextAttemptAt }`; indexed `destinationId`.
- `DeliveryAttempt`: unique `{ eventId, attemptNumber }`.
- `ProcessedEvent`: unique `{ destinationId, eventId }`.
- `Destination`: `{ isEnabled, createdAt }`.

## API surface

All routes are mounted under `/api`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| GET / POST | `/destinations` | List / create destinations |
| GET / POST | `/events` | List / create events |
| GET | `/events/:id` | Event details |
| GET | `/events/:id/attempts` | Event attempt history |
| POST | `/events/:id/replay` | Create a replay event |
| GET | `/dlq` | List dead-lettered events |
| GET | `/dlq/:id/attempts` | DLQ attempt history |
| POST | `/dlq/:id/retry` | Manually retry a DLQ event |

## Architecture boundaries and current MVP limitations

- The receiver is simulated; the app does not currently make outbound HTTP requests to arbitrary webhook URLs.
- The worker runs in the API process and uses MongoDB polling rather than a dedicated message broker.
- There is no authentication or tenant isolation in this assessment MVP.
- The processing lease helps recover stale `processing` records, but this implementation is not presented as a fully distributed, exactly-once delivery system. The simulator's unique processed-event key demonstrates duplicate-effect protection for its own scenario.
