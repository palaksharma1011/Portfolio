# Run
Needs Go 1.22+, Node 18+, MongoDB on localhost:27017.
1. `cd backend && go mod tidy && go run .`
2. `cd frontend && npm install && npm run dev`, then open the printed URL.

Edit `backend/seed.json` (email, links). Seeding only fills empty collections, so after edits drop the `portfolio` database and restart.
Put your photo at `frontend/public/me.jpg`.
