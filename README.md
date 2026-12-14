# MuiStream · Movie rental API

[Frontend repository](https://github.com/Melanie-Goodluck/muistream-frontend) · [Open the live app](https://movie-stream-frontend.vercel.app) · [Browse API routes](routes) · [View the database schema](prisma/schema.prisma)

MuiStream's Express API connects a React movie rental app to PostgreSQL and external services. It handles account verification, catalogue searches, reviews, rental payments and administrative requests.

## How the API works

A search starts in the React app. Vercel forwards requests under `/api` to the API on Render. Express routes each request to a controller, and the [TMDB service](services/tmdb.service.js) handles catalogue lookups. The application uses Prisma to work with PostgreSQL for persistent data such as users and rentals.

The backend keeps the TMDB API key, Flutterwave secret and mail credentials out of the browser. It uses bcryptjs for password hashing, JSON Web Tokens for authentication and Nodemailer for account email.

## Explore the implementation

| Feature | Route definitions | Implementation |
| --- | --- | --- |
| Accounts and authentication | [Auth](routes/auth.route.js) | [Account controller](controllers/auth.controller.js) and [mail configuration](config/nodemailer.js) |
| Movie and TV discovery | [Movies](routes/movie.route.js), [TV](routes/tv.route.js) | [TMDB integration](services/tmdb.service.js) |
| Search and history | [Search](routes/search.route.js) | [Search controller](controllers/search.controller.js) |
| Reviews | [Reviews](routes/reviews.route.js) | [Review controller](controllers/reviews.controller.js) |
| Rental payments | [Payments](routes/payment.route.js) | [Flutterwave integration](controllers/payment.controller.js) |
| Administration | [Admin](routes/admin.route.js) | [Admin controller](controllers/admin.controller.js) |

See [server.js](server.js) for route prefixes and middleware, and [Prisma migrations](prisma/migrations) for the database changes.

## Run locally

Use Node.js 20 or newer, npm and a separate PostgreSQL development database. Run these commands in PowerShell from the backend repository root:

```powershell
npm ci
Copy-Item .env.example .env
```

Edit `.env` before starting the server. Use development credentials and Flutterwave test keys.

| Variable | Local configuration |
| --- | --- |
| `NODE_ENV` | `development` |
| `PORT` | Choose a free port, e.g. `4000` |
| `FRONTEND_URL` | The Vite origin, usually `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string for the development database |
| `JWT_SECRET` | A private signing secret for local sessions |
| `TMDB_API_KEY` | TMDB catalogue access |
| `FLW_SECRET_KEY` | Flutterwave test secret for payments |
| `EMAIL_USER`, `EMAIL_PASS` | Credentials for the mail transport in [config/nodemailer.js](config/nodemailer.js) |
| `COMPANY_LOGO_URL` | Public URL for the application logo |

Check that `DATABASE_URL` points to your own empty development database. The migration command below changes that database.

```powershell
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Set the frontend's `VITE_BACKEND_URL` to the local API origin, for example `http://localhost:4000`. Start the frontend in another terminal.

## Verify the integration

Try a catalogue search, then register a test account and check the verification email. These exercise different services: a successful search checks catalogue access, while email delivery depends on the configured mail transport. Use Flutterwave test mode for any checkout checks.

For a quick syntax check, run `node --check server.js`. To review dependencies, run `npm audit`. Neither check requires a live payment or an email.
