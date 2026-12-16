# TaskFlow – Frontend

TaskFlow is a web-based project and task management application designed to help teams organize their work, coordinate responsibilities, and track progress in one centralized workspace.

It provides tools for managing projects, assigning tasks, collaborating with team members, and monitoring project activities through real-time updates.

## Features

- **Authentication** – Secure user authentication with JWT and HTTP-only cookies.
- **Project Management** – Create, update, archive, restore, and manage projects, including team membership and ownership transfer.
- **Task Management** – Create and organize tasks, assign team members, manage task statuses, and track progress.
- **Team Collaboration** – Manage project members, distribute workloads, and monitor task distribution across the team.
- **Comments & Mentions** – Discuss tasks through comments and mention project members to bring their attention to specific discussions.
- **File Attachments** – Upload and share files related to tasks.
- **Notifications** – Receive real-time updates about task assignments, mentions, and project activities.
- **Activity Logs** – Keep track of important changes and activities within projects.
- **Dashboard** – View project summaries, task statistics, and progress at a glance.

## Tech Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Data Fetching & Server State:** TanStack Query
- **Real-time Communication:** WebSocket
- **Authentication:** JWT with HTTP-only cookies

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

1. Clone the repository:

   ```bash
   git clone <repository-url>
   ```

2. Navigate to the project directory:

   ```bash
   cd <project-directory>
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Create a `.env.local` file and configure the required environment variables:

   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3000/api
   NEXT_PUBLIC_TURNSTILE_SITE_KEY=your-turnstile-site-key
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open [http://localhost:3001](http://localhost:3001) in your browser.

## Project Structure

```text
src/
├── app/            # Application routes and pages
├── components/     # Reusable UI components
├── context/        # React contexts and providers
├── hooks/          # Custom React hooks
├── lib/            # API functions and utilities
└── types/          # TypeScript type definitions
```

## Screenshots

### Dashboard (Homepage)
![Dashboard](public/screenshots/taskflow-homepage.png)

### Project Detail
![Projects](public/screenshots/taskflow-project-detail.png)

### Project Tasks
![Projects](public/screenshots/taskflow-project-tasks.png)

### Task Details
![Task Details](public/screenshots/taskflow-project-detail.png)


## Backend

TaskFlow Frontend communicates with a separate backend service responsible for API operations, authentication, data persistence, and real-time event processing.

## License

Developed as a personal portfolio project.