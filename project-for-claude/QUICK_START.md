# ⚡ Quick Start Guide

## Fastest Way to Run the Project

### Option 1: Docker (Recommended - 5 minutes)

```bash
# 1. Set up environment files
cd backend && cp .env.example .env     # Edit with your Supabase credentials
cd ../frontend && cp .env.example .env # Edit with your Supabase credentials
cd ../ai-service && cp .env.example .env

# 2. Start everything
cd ..
docker-compose up --build
```

**Done!** Visit http://localhost:5173

---

### Option 2: Manual Setup (15 minutes)

#### Prerequisites
- Node.js v18+
- Python 3.9+
- Supabase account

#### Steps

**1. Backend**
```bash
cd backend
npm install
cp .env.example .env  # Edit with your credentials
npm run dev
```

**2. Frontend** (new terminal)
```bash
cd frontend
npm install
cp .env.example .env  # Edit with your credentials
npm run dev
```

**3. AI Service** (new terminal)
```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate  # Windows
# source .venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
python training/train_performance_model.py  # Train ML model
uvicorn app.main:app --reload
```

**Done!** Visit http://localhost:5173

---

## Essential Environment Variables

### backend/.env
```env
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_KEY=your_service_role_key
AI_SERVICE_URL=http://localhost:8000
PORT=3000
```

### frontend/.env
```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_API_URL=http://localhost:3000
```

---

## Get Supabase Credentials

1. Go to [supabase.com](https://supabase.com)
2. Create account & new project
3. Go to **Project Settings** → **API**
4. Copy:
   - Project URL → `SUPABASE_URL`
   - `anon public` key → `VITE_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_KEY`
5. Go to **SQL Editor** and run the SQL from `backup.sql`

---

## URLs After Starting

- 🌐 **Frontend**: http://localhost:5173
- 🔌 **Backend API**: http://localhost:3000
- 🤖 **AI Service**: http://localhost:8000
- 📊 **AI Docs**: http://localhost:8000/docs

---

## Default Admin Login

After importing `backup.sql`, you can create an admin user via the Supabase Dashboard or use the registration flow in the app.

---

## Common Issues

**Port already in use?**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

**Docker not working?**
```bash
docker-compose down -v
docker-compose up --build
```

**AI Service model not found?**
```bash
cd ai-service
python training/train_performance_model.py
```

---

## Project Structure

```
📁 frontend/     → React app (localhost:5173)
📁 backend/      → Express API (localhost:3000)
📁 ai-service/   → Python ML service (localhost:8000)
📁 docs/         → Documentation
📄 backup.sql    → Database schema
```

---

## Next Steps

1. ✅ Start the services
2. 📖 Read `SETUP_INSTRUCTIONS.md` for detailed docs
3. 🗄️ Check `docs/DATABASE.md` for schema
4. 🔌 Check `docs/API.md` for API endpoints
5. 🏗️ Check `docs/ARCHITECTURE.md` for system design

---

**Need help?** Check `SETUP_INSTRUCTIONS.md` for detailed troubleshooting.
