# Krikbuzz Live – Frontend

A mobile-first real-time cricket match centre built with React.js and Vite. It connects to the Krikbuzz backend using REST APIs and Socket.IO for live cricket updates.

## Tech Stack

- React.js
- Vite
- JavaScript
- Tailwind CSS
- Axios
- Socket.IO Client
- React Router
- Lucide React

## Features

- User registration and login.
- JWT-based authentication.
- Live cricket match scoreboard.
- Real-time ball-by-ball score updates.
- Socket.IO connection and reconnect support.
- Fan predictions.
- Leaderboard.
- Fan chat.
- AI-generated cricket commentary.
- Ask-the-match functionality.
- Responsive, mobile-first interface.

## Project Setup

### 1. Clone the repository

```bash
git clone https://github.com/Rajeswarandev5/krikbuzz-live-client.git
cd krikbuzz-live-client
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the frontend root directory.

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

For production, configure the deployed backend URLs:

```env
VITE_API_URL=https://krikbuzz-live-server-36km.onrender.com/api
VITE_SOCKET_URL=https://krikbuzz-live-server-36km.onrender.com

```

### 4. Start the development server

```bash
npm run dev
```

Open:

`http://localhost:5173`

### 5. Create production build

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Backend Integration

The frontend communicates with the backend using Axios and Socket.IO.

### REST API

Axios is used for:

- User signup and login.
- Fetching match information.
- Retrieving ball history.
- Submitting predictions.
- Loading leaderboard data.
- Sending and retrieving fan chat messages.
- Asking AI-powered match questions.

### Authentication

The application uses JWT authentication.

Protected API requests include:

```http
Authorization: Bearer <token>
```

The token is retrieved from browser localStorage and attached using an Axios request interceptor.

### Real-Time Updates

Socket.IO Client connects to the backend using:

- Socket path: `/ws`
- Match ID: `demo`
- Last received sequence number: `since`
- JWT token: `auth.token`

Example:

```javascript
const socket = io(import.meta.env.VITE_SOCKET_URL, {
  path: "/ws",
  auth: {
    token,
  },
  query: {
    matchId: "demo",
    since: lastSequence,
  },
});
```

The frontend listens for live delivery events and updates the scoreboard without requiring a page refresh.

## Deployment – Vercel

1. Import the frontend GitHub repository into Vercel.
2. Select Vite as the framework preset.
3. Set Root Directory to `frontend` if deploying from a monorepo.
4. Set Build Command:

```bash
npm run build
```

5. Set Output Directory:

```text
dist
```

6. Add environment variables:

| Variable | Value |
|---|---|
| `VITE_API_URL` | `https://krikbuzz-live-server-36km.onrender.com/api` |
| `VITE_SOCKET_URL` | `https://krikbuzz-live-server-36km.onrender.com` |

7. Deploy the application.

**Important:** After changing Vite environment variables in Vercel, trigger a new deployment because these values are included in the frontend build.

## Live Application

Frontend: https://krikbuzz-live-client-hdc2.vercel.app

Backend: https://krikbuzz-live-server-36km.onrender.com

## Repository

[GitHub – Krikbuzz Live Frontend](https://github.com/Rajeswarandev5/krikbuzz-live-client)
