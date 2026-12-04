# Elite Miles — Full Stack Bus Booking Website

Frontend: HTML, CSS and JavaScript  
Backend: Node.js + Express  
Database: MongoDB Atlas
<img width="1672" height="941" alt="redbus pic 1" src="https://github.com/user-attachments/assets/7c6e85b6-81c9-4bf2-9b0b-067f78569403" />


## Requirements
- Node.js 18 or newer
- MongoDB Atlas account and a database user

## 1. Configure MongoDB Atlas
1. Create a free MongoDB Atlas cluster.
2. In **Database Access**, create a database username and password.
3. In **Network Access**, add your current IP address (for local testing).
4. Open **Connect → Drivers**, choose Node.js, and copy the connection string.
5. In this project folder, copy `.env.example` and rename the copy to `.env`.
6. Open `.env` and replace the sample `MONGODB_URI` with your Atlas URI. URL-encode special characters in the password (for example `@` becomes `%40`). Keep the URI private; do not upload `.env` to GitHub.

Example:
`MONGODB_URI=mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
`DB_NAME=elite_miles`

## 2. Install and run
Open Command Prompt or PowerShell in the folder containing `package.json`, then run:

```bash
npm install
npm start
```

Open **http://localhost:3000** in your browser.

## 3. Verify MongoDB connection
Open **http://localhost:3000/api/health**. A successful response contains:
`"ok": true` and `"database": "connected"`.

## 4. Booking data
When a passenger completes the booking form, the backend validates the details and stores the booking in the MongoDB Atlas database `elite_miles`, collection `bookings`. The Profile/Tickets page reads bookings from the backend. API endpoints:

- `GET /api/health` — backend/database health
- `GET /api/bookings` — list bookings
- `GET /api/bookings?email=person@example.com` — filter by email
- `POST /api/bookings` — save a booking
- `DELETE /api/bookings/:bookingId` — delete a booking

## Notes
- Bus names, schedules, fares and seat availability are demonstration data.
- No real payment is processed.
- This is a college/demo project, not a production ticketing/payment platform.
- Do not share your MongoDB password or `.env` file.

<img width="1672" height="941" alt="redbus2" src="https://github.com/user-attachments/assets/7439d183-231f-4730-844d-61d986b9e4e4" />

## Account pages added
- Sign up: `/auth/signup.html`
- Sign in: `/auth/signin.html`
- Sign out: `/auth/signout.html`

Authentication is stored in MongoDB Atlas (`users` and `sessions` collections). Passwords are salted and hashed with Node.js scrypt; raw passwords are never stored. The existing booking API and booking UI are retained.
