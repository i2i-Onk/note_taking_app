# Project Reflection — Note-Taking App

---

## 1. Project Summary

A multi-user note-taking web app built with Node.js, Express, MongoDB, and
server-rendered EJS. Each user registers an account, logs in via sessions
stored in MongoDB, and manages a private collection of notes — full CRUD,
with every note scoped to its owner so users can never see or modify each
other's data. Server-side validation (express-validator) and centralized
error handling cover invalid input, missing resources, and unexpected
failures. The app is covered by a 60-test Mocha/Chai/Supertest suite running
against an in-memory MongoDB instance.

---

## 2. Architecture & Key Decisions

This app follows the MVC pattern: routes point to controllers, controllers
handle the logic and talk to the database through models, and views display
the result. I kept everything server-rendered with EJS rather than building
a separate front-end, since that's what the project called for.

For login, I used sessions instead of something like tokens — once you log
in, the server remembers you through a cookie, and that session is stored in
MongoDB so it survives a server restart. Passwords are hashed with bcrypt
before they're ever saved, so the real password is never sitting in the
database.

The most important rule in the whole app is that every note is tied to the
user who created it, and every database lookup checks for that ownership.
That's what stops one user from ever seeing or editing someone else's notes.

---

## 3. Challenges & How They Were Solved

A few real issues came up while building this:

- Right after logging in or registering, I'd get bounced back to the login
  page instead of staying logged in. It turned out to be a timing issue with
  how a newer version of Express handles redirects, fixed by explicitly
  saving the session before redirecting.
- My tests kept failing validation for no obvious reason — the testing tool
  was sending data as JSON by default instead of the plain form format the
  app actually expects from a real browser.

---

## 4. What I Learned

By using Claude Code, I learned how to properly set up a project's folder
structure, the purpose of each folder, and how to build something that's
easy for anyone to navigate. Express and Mongoose were well taught in class,
so implementing them was straightforward. Testing was a completely new
concept for me, and learning how to use AI to scaffold tests was a great
learning experience — something I can already see myself using in my future
work.

Before this project, I didn't realize a session cookie was what kept you
logged in across an app. Learning how bcrypt hashing works was a new concept
for me, and it was interesting to learn a different method than Google OAuth
for handling authentication securely.

After doing this project, I feel confident explaining how controllers,
models, and routes work and how they relate to each other, along with
understanding the purpose of index.js.

---

## 5. What I Would Do Differently / Future Improvements

I'd like to add a small preview of each note, or let a note be opened
without going straight into edit mode. A future version of this app could
also include folders or tags to help organize notes.

I'd also like to incorporate a password recovery / forgot-password flow so
users can recover their accounts, and I think another important thing for
me to learn and implement next is multi-factor authentication (MFA).
