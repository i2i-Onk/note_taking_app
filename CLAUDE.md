# Note-Taking App — Midterm Project

## What this is
A multi-user note-taking web app for a software-development bootcamp midterm
(30% of final grade). Server-rendered EJS + Express + MongoDB. The developer is a
post-grad beginner who must UNDERSTAND every part, so build **incrementally** and
keep the code **clean and conventional, not clever**.

## Tech stack (do NOT substitute)
- Node.js + Express (JavaScript, CommonJS: `require` / `module.exports` — NOT `import`)
- EJS templates + plain CSS (the brief specifies "HTML and CSS" — no React/SPA)
- MongoDB Atlas via Mongoose
- `express-session` + `connect-mongo` (store sessions in Mongo so they persist)
- `bcryptjs` for password hashing (pure-JS — avoids native build issues on Windows)
- `method-override` for PUT/DELETE from HTML forms (reads a `_method` field)
- `express-validator` for server-side validation
- `dotenv` for secrets

## Architecture — strict MVC
```
├── index.js          # entry: dotenv, express, mongoose.connect, middleware, mount routers
├── .env              # secrets (gitignored): MONGODB_URI, SESSION_SECRET
├── .env.example      # same keys, no values (committed)
├── .gitignore        # node_modules, .env
├── models/           # Mongoose schemas: User.js, Note.js
├── controllers/      # noteController.js, authController.js
├── routes/           # noteRoutes.js, authRoutes.js
├── middleware/       # auth.js (requireLogin)
├── views/            # EJS: notes list, note form, login, register
├── public/css/       # styles
└── README.md
```
Request flow: **route → controller → model → view.** Routes are thin signposts that
point to controller functions. Controllers hold logic and talk to models. Models own
all DB access. Keep the layers separate.

## Data models
- **User**: `{ username (unique, required), passwordHash (required) }` + timestamps
- **Note**: `{ title (required), body, owner (ref: User, required) }` + timestamps

Every note belongs to a user via `owner`. **All note queries MUST be scoped to the
logged-in user** (`req.session.userId`) so users only see/modify their own notes.

## RESTful routes (use method-override for PUT/DELETE)
- `GET    /notes`           list the current user's notes
- `GET    /notes/new`       new-note form
- `POST   /notes`           create
- `GET    /notes/:id/edit`  edit form (pre-filled)
- `PUT    /notes/:id`       update
- `DELETE /notes/:id`       delete
- Auth: `GET/POST /register`, `GET/POST /login`, `POST /logout`

Forms use a hidden `<input type="hidden" name="_method" value="PUT">` (or DELETE),
and `app.use(methodOverride('_method'))`.

## Conventions
- camelCase variables/functions, PascalCase models, lowercase-plural folders, American spelling.
- Secrets ONLY in `.env` (gitignored). Never hardcode them.
- Hash passwords with bcryptjs; never store plaintext.
- Server-side validation on every write; return CLEAR error messages to the UI.
- `async`/`await` for all DB calls, with error handling.
- Add concise comments explaining WHY, not just what.

## How to build (IMPORTANT — one feature per step)
Build in THIS order, stopping after each so the developer can read and understand
the diff before continuing:
1. Scaffold (package.json, installs, folder structure, index.js, .env.example, .gitignore)
2. DB connection (mongoose.connect via process.env.MONGODB_URI)
3. Note model + full CRUD (no auth yet) with EJS views and method-override
4. Auth (User model, register/login/logout, requireLogin middleware, sessions)
5. Scope notes to the logged-in user; protect note routes with requireLogin
6. Server-side validation + error handling (clear messages, proper status codes)
7. Front-end CSS polish
8. README (setup, dependencies, env vars, full API endpoint docs)

## Do NOT
- Do NOT switch the stack or introduce React / TypeScript / a JSON-API front-end.
- Do NOT build everything in one pass — one feature per step.
- Do NOT store plaintext passwords or hardcode secrets.
- Do NOT write the developer's personal reflection or "what I learned" notes.
- Do NOT add a testing framework unless explicitly asked (optional for this project).

## Rubric targets (aim for Level 4 on each)
1. **Express & CRUD (25):** efficient server, all note CRUD fully functional.
2. **DB (15):** Atlas connected; Mongoose models used effectively.
3. **REST & errors (15):** GET/POST/PUT/DELETE + validation + clear error messages.
4. **Front-end (20):** clean, user-friendly EJS/CSS; all CRUD usable from the UI.
5. **Reflection (25):** generate a detailed README. The developer writes the reflection themselves.
