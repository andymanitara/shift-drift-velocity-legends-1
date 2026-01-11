# Shift & Drift: Velocity Legends
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/andymanitara/shift-drift-velocity-legends-1)
**Velocity Legends** is a high-octane, portrait-mode mobile drag racing game built for the Aurelia platform (Cloudflare Workers + Durable Objects). The game prioritizes skill-based mechanics over pay-to-win upgrades, featuring a deterministic physics engine where player input (throttle control and shift timing) directly dictates performance.
Designed for one-thumb play, this PWA-friendly game offers high replayability through instant restarts, competitive global leaderboards, and asynchronous ghost racing.
## 🚀 Key Features
*   **Skill-Based Gameplay:** No auto-acceleration. Master the "Hold Gas" to build RPM and "Tap Shift" mechanics to dominate the track.
*   **2D Top-Down Retro View:** A nostalgic, high-performance visual style that runs smoothly on all devices.
*   **Portrait-First Design:** Optimized for mobile devices with a vertical track layout and ergonomic controls.
*   **Global Leaderboards:** Compete in Daily and Weekly challenges. Rankings are managed by high-performance sorted sets via Cloudflare Durable Objects.
*   **Ghost Replays:** Race against your Personal Best or Top Ghosts. The server records and validates deterministic telemetry for accurate visual replays.
*   **Edge-Native Architecture:** Powered by Cloudflare Workers and Hono, ensuring low-latency interactions and instant load times.
*   **Visual Excellence:** A "Neon-Noir" aesthetic with smooth 60fps animations, dynamic camera shakes, and reactive UI elements.
## �� Controls
*   **Hold Gas (Right Side):** Press and hold the bottom-right area of the screen to rev the engine and accelerate.
*   **Tap Shift (Left Side):** Tap anywhere on the left side of the screen to shift gears. Time your shifts when the RPM bar is in the green zone for a speed boost!
## 🛠��� Technology Stack
This project is built on the Aurelia platform using a modern, type-safe stack:
**Frontend:**
*   **React 18** with **Vite**
*   **TypeScript**
*   **Tailwind CSS** & **Shadcn UI** for styling
*   **Zustand** for state management
*   **Framer Motion** for UI animations
**Backend (Edge):**
*   **Cloudflare Workers**
*   **Hono** (Web framework)
*   **Durable Objects** (State & Storage)
*   **Zod** for validation
**Tooling:**
*   **Bun** (Package Manager)
*   **Wrangler** (Cloudflare CLI)
## 🏁 Getting Started
Follow these instructions to set up the project locally for development.
### Prerequisites
*   **Bun**: This project uses Bun as the package manager.
*   **Node.js**: Required for some build tools.
*   **Wrangler**: Install globally via `npm install -g wrangler` or `bun add -g wrangler`.
### Installation
1.  Clone the repository:
    ```bash
    git clone <repository-url>
    cd velocity-legends
    ```
2.  Install dependencies:
    ```bash
    bun install
    ```
### Local Development
To run the frontend and the backend worker locally:
```bash
bun run dev
```
This command starts the Vite development server (usually at `http://localhost:5173`) and the Wrangler worker proxy. The frontend is configured to proxy API requests to the local worker instance.
## 📂 Project Structure
*   **`src/`**: React frontend application.
    *   `components/`: Reusable UI components (Shadcn/Tailwind).
    *   `pages/`: Application views (Garage, Race, Results).
    *   `hooks/`: Custom React hooks.
    *   `lib/`: Utilities and API clients.
*   **`worker/`**: Cloudflare Worker backend.
    *   `index.ts`: Entry point.
    *   `user-routes.ts`: API route definitions.
    *   `entities.ts`: Durable Object entity definitions (User, Leaderboard, Ghost).
    *   `core-utils.ts`: Core storage and entity logic.
*   **`shared/`**: Types and constants shared between frontend and backend.
## 🚀 Deployment
This project is designed to be deployed to Cloudflare Workers.
### One-Click Deployment
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/andymanitara/shift-drift-velocity-legends-1)
### Manual Deployment
1.  Build the project:
    ```bash
    bun run build
    ```
2.  Deploy to Cloudflare:
    ```bash
    bun run deploy
    ```
*Note: You must be logged into your Cloudflare account via Wrangler (`wrangler login`) before deploying.*
## 🤝 Contributing
Contributions are welcome! Please feel free to submit a Pull Request.
1.  Fork the project
2.  Create your feature branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request
## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.