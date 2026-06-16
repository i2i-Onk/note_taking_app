# Note-Taking App

A multi-user note-taking web application built with Node.js, Express, MongoDB, and
server-rendered EJS templates. Each user has a private, isolated set of notes — no
user can read, edit, or delete another user's data.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Prerequisites](#prerequisites)
4. [Setup & Run](#setup--run)
5. [Environment Variables](#environment-variables)
6. [API Reference](#api-reference)
7. [Data Models](#data-models)
8. [Validation Rules](#validation-rules)

---

## Tech Stack

| Package | Version | Purpose |
|---|---|---|
| `express` | ^5.2.1 | Web framework |
| `mongoose` | ^9.7.0 | MongoDB ODM |
| `ejs` | ^6.0.1 | Server-rendered HTML templates |
| `express-session` | ^1.19.0 | Cookie-based sessions |
| `connect-mongo` | ^6.0.0 | Persists sessions in MongoDB |
| `bcryptjs` | ^3.0.3 | Password hashing (pure JS, no native build required) |
| `method-override` | ^3.0.0 | Lets HTML forms send PUT and DELETE requests |
| `express-validator` | ^7.3.2 | Server-side input validation |
| `dotenv` | ^17.4.2 | Loads `.env` into `process.env` |

---

## Project Structure

```
├── index.js                  # Entry point: middleware, DB connection, route mounting
├── .env                      # Secrets — gitignored, never committed
├── .env.example              # Template showing required keys (no values)
├── .gitignore
├── package.json
│
├── models/
│   ├── User.js               # username + passwordHash schema
│   └── Note.js               # title, body, owner (ref: User) schema
│
├── controllers/
│   ├── authController.js     # register, login, logout handlers
│   └── noteController.js     # CRUD handlers, all queries scoped to session user
│
├── routes/
│   ├── authRoutes.js         # GET/POST /register, /login, /logout
│   └── noteRoutes.js         # Full CRUD under /notes, all behind requireLogin
│
├── middleware/
│   ├── auth.js               # requireLogin — redirects to /login if no session
│   └── validators.js         # express-validator chains for auth and note forms
│
├── views/
│   ├── login.ejs
│   ├── register.ejs
│   ├── error.ejs             # Shared error page (404, 500)
│   └── notes/
│       ├── index.ejs         # Notes list
│       ├── new.ejs           # New note form
│       └── edit.ejs          # Edit + delete form
│
└── public/
    └── css/
        └── style.css
```

---

## Prerequisites

- **Node.js** v18 or later
- **npm** v9 or later
- A **MongoDB Atlas** cluster (or a local MongoDB instance)

---

## Setup & Run

### 1. Install dependencies

```bash
npm install
```

### 2. Create your `.env` file

```bash
cp .env.example .env
```

Open `.env` and fill in both values (see [Environment Variables](#environment-variables) below).

### 3. Start the server

```bash
npm start
```

The server starts on `http://localhost:3000` by default.  
Opening `/` redirects to `/notes` if you are logged in, or `/login` if not.

---

## Environment Variables

Both variables are required. The app will fail to connect to the database or sign
sessions if either is missing.

| Variable | Description |
|---|---|
| `MONGODB_URI` | Full MongoDB connection string, e.g. `mongodb+srv://user:pass@cluster.mongodb.net/notes` |
| `SESSION_SECRET` | A long, random string used to sign session cookies — keep this secret |

**Generating a session secret (macOS / Linux / Git Bash):**

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## API Reference

All routes that render a form respond with `200 OK` on success and `400 Bad Request`
when validation fails, re-rendering the form with error messages. All note routes
redirect to `/login` if no active session exists.

HTML forms only support GET and POST. The `method-override` middleware reads a
`_method` query parameter on form submissions (e.g. `action="/notes/123?_method=PUT"`)
and rewrites the request method before Express routes it — this is how the app
achieves true PUT and DELETE from the browser.

---

### Authentication

#### `GET /register`

Renders the registration form.

- **Auth required:** No
- **Response:** `200` — renders `register.ejs`

---

#### `POST /register`

Creates a new user account, starts a session, and redirects to the notes list.

- **Auth required:** No
- **Request body (form-encoded):**

  | Field | Type | Constraints |
  |---|---|---|
  | `username` | string | Required, 3–20 chars, letters/numbers/underscores only |
  | `password` | string | Required, min 6 chars |
  | `confirmPassword` | string | Required, must match `password` |

- **Success response:** `302` redirect to `/notes`
- **Failure response:** `400` re-renders `register.ejs` with error messages

---

#### `GET /login`

Renders the login form.

- **Auth required:** No
- **Response:** `200` — renders `login.ejs`

---

#### `POST /login`

Authenticates an existing user, starts a session, and redirects to the notes list.

- **Auth required:** No
- **Request body (form-encoded):**

  | Field | Type | Constraints |
  |---|---|---|
  | `username` | string | Required |
  | `password` | string | Required |

- **Success response:** `302` redirect to `/notes`
- **Failure response:** `400` re-renders `login.ejs` with a generic error (`"Invalid username or password."` — same message for both bad username and bad password to prevent user enumeration)

---

#### `POST /logout`

Destroys the current session and redirects to the login page.

- **Auth required:** No (a logged-out user submitting this is harmless)
- **Request body:** None
- **Response:** `302` redirect to `/login`

---

### Notes

All note routes require an active session. Unauthenticated requests are redirected
to `/login`.

Every query filters by `owner: req.session.userId` so users can only access their
own notes. Single-note lookups use `Note.findOne({ _id, owner })` — if a user
guesses another user's note ID, the query returns `null` and a 404 is rendered.

---

#### `GET /notes`

Lists all notes belonging to the logged-in user, sorted by most recently updated.

- **Auth required:** Yes
- **Response:** `200` — renders `notes/index.ejs` with the notes array

---

#### `GET /notes/new`

Renders the new note form with empty fields.

- **Auth required:** Yes
- **Response:** `200` — renders `notes/new.ejs`

---

#### `POST /notes`

Creates a new note owned by the logged-in user.

- **Auth required:** Yes
- **Request body (form-encoded):**

  | Field | Type | Constraints |
  |---|---|---|
  | `title` | string | Required, max 100 chars |
  | `body` | string | Optional, max 5000 chars |

- **Success response:** `302` redirect to `/notes`
- **Failure response:** `400` re-renders `notes/new.ejs` with error messages and the submitted values pre-filled

---

#### `GET /notes/:id/edit`

Renders the edit form pre-filled with the note's current title and body.

- **Auth required:** Yes
- **URL parameter:** `:id` — MongoDB ObjectId of the note
- **Response:** `200` — renders `notes/edit.ejs`
- **Not found / wrong owner:** `404` — renders `error.ejs`

---

#### `PUT /notes/:id`

Updates the title and/or body of an existing note.

Submitted via a POST form with `?_method=PUT` in the action URL.

- **Auth required:** Yes
- **URL parameter:** `:id` — MongoDB ObjectId of the note
- **Request body (form-encoded):**

  | Field | Type | Constraints |
  |---|---|---|
  | `title` | string | Required, max 100 chars |
  | `body` | string | Optional, max 5000 chars |

- **Success response:** `302` redirect to `/notes`
- **Failure response:** `400` re-renders `notes/edit.ejs` with error messages and submitted values
- **Not found / wrong owner:** `404` — renders `error.ejs`

---

#### `DELETE /notes/:id`

Permanently deletes a note.

Submitted via a POST form with `?_method=DELETE` in the action URL.

- **Auth required:** Yes
- **URL parameter:** `:id` — MongoDB ObjectId of the note
- **Response:** `302` redirect to `/notes`
- **Not found / wrong owner:** silently redirects (the `findOneAndDelete` with owner filter returns `null` but the outcome for the user is the same — the note is gone from their list)

---

## Data Models

### User

| Field | Type | Notes |
|---|---|---|
| `username` | String | Required, unique, trimmed |
| `passwordHash` | String | Required — bcrypt hash of the password, never the plaintext |
| `createdAt` | Date | Auto-set by Mongoose timestamps |
| `updatedAt` | Date | Auto-set by Mongoose timestamps |

### Note

| Field | Type | Notes |
|---|---|---|
| `title` | String | Required, trimmed |
| `body` | String | Optional, defaults to `""` |
| `owner` | ObjectId | Required — ref to `User`; every query scopes on this field |
| `createdAt` | Date | Auto-set by Mongoose timestamps |
| `updatedAt` | Date | Auto-set by Mongoose timestamps |

---

## Validation Rules

Validation runs as Express middleware before every write handler, using
`express-validator`. The controller reads `validationResult(req)` and re-renders
the form with all error messages if any checks fail.

### Register

| Field | Rule |
|---|---|
| `username` | Required · 3–20 characters · letters, numbers, and underscores only |
| `password` | Required · minimum 6 characters |
| `confirmPassword` | Must match `password` |

### Login

| Field | Rule |
|---|---|
| `username` | Required, not empty |
| `password` | Required, not empty |

### Note (create and update)

| Field | Rule |
|---|---|
| `title` | Required, not empty, max 100 characters |
| `body` | Max 5000 characters |
