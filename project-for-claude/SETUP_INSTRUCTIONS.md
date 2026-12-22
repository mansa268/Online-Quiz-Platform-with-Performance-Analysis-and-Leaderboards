# AI Quiz Platform - Complete Setup Instructions

## 📋 Project Overview
This is a full-stack AI-powered quiz platform with adaptive learning, gamification, multiplayer features, and AI proctoring.

## 🏗️ Architecture
- **Frontend**: React + TypeScript + Vite
- **Backend**: Node.js + Express + TypeScript  
- **AI Service**: Python + FastAPI + scikit-learn
- **Database**: PostgreSQL (Supabase)
- **Containerization**: Docker + Docker Compose

---

## ✅ Prerequisites

### Required Software
1. **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
2. **Python** (v3.9 or higher) - [Download](https://www.python.org/)
3. **Docker & Docker Compose** (for containerized deployment) - [Download](https://www.docker.com/)
4. **Git** - [Download](https://git-scm.com/)

---

## 🚀 Quick Start (Docker - Recommended)

### 1. Set Up Environment Variables

#### Backend
```bash
cd backend
cp .env.example .env
```
Edit `backend/.env` with your Supabase credentials:
```env
PORT=3000
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_KEY=your_service_role_key
AI_SERVICE_URL=http://ai-service:8000
NODE_ENV=development
```

#### Frontend
```bash
cd frontend
cp .env.example .env
```
Edit `frontend/.env`:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_anon_public_key
VITE_API_URL=http://localhost:3000
```

#### AI Service
```bash
cd ai-service
cp .env.example .env
```

### 2. Start All Services with Docker
```bash
# From project root
docker-compose up --build
```

**Services will be available at:**
- 🌐 Frontend: http://localhost:5173
- 🔌 Backend API: http://localhost:3000
- 🤖 AI Service: http://localhost:8000
- 📊 AI Service Docs: http://localhost:8000/docs

---

## 🛠️ Manual Setup (Without Docker)

### 1. Database Setup
You need a Supabase account or local PostgreSQL database.

**Option A: Using Supabase (Recommended)**
1. Create account at [supabase.com](https://supabase.com)
2. Create a new project
3. Run the SQL from `backup.sql` in Supabase SQL Editor

**Option B: Local PostgreSQL**
```bash
psql -U your_user -d your_database -f backup.sql
```

### 2. Backend Setup
```bash
cd backend

# Install dependencies (this will take a few minutes)
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your credentials

# Build TypeScript
npm run build

# Start development server (with hot reload)
npm run dev

# Or start production server
npm start
```

**Backend runs on:** http://localhost:3000

**Available scripts:**
- `npm run dev` - Development mode with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server
- `npm test` - Run tests

### 3. Frontend Setup
```bash
cd frontend

# Install dependencies (this will take a few minutes)
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your credentials

# Start development server (with hot reload)
npm run dev

# Or build for production
npm run build
npm run preview
```

**Frontend runs on:** http://localhost:5173

**Available scripts:**
- `npm run dev` - Development mode with hot reload
- `npm run build` - Build for production
- `npm run preview` - Preview production build

### 4. AI Service Setup
```bash
cd ai-service

# Create virtual environment
python -m venv .venv

# Activate virtual environment
# On Windows:
.venv\Scripts\activate
# On Linux/Mac:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env

# Train the ML model (IMPORTANT - first time only)
python training/train_performance_model.py

# Start the service
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**AI Service runs on:** http://localhost:8000
**API Documentation:** http://localhost:8000/docs

---

## 📁 Project Structure

```
ai_quiz_platform/
├── frontend/                  # React frontend application
│   ├── src/
│   │   ├── pages/            # Page components (Dashboard, Quiz, etc.)
│   │   ├── components/       # Reusable UI components
│   │   ├── context/          # React context (Auth)
│   │   ├── lib/              # API client and Supabase setup
│   │   └── assets/           # Images and static files
│   ├── package.json          # Frontend dependencies
│   └── Dockerfile            # Frontend Docker config
│
├── backend/                   # Express backend API
│   ├── src/
│   │   ├── routes/           # API route handlers
│   │   ├── services/         # Business logic (AI client, question gen)
│   │   ├── utils/            # Utilities (quiz, gamification engines)
│   │   ├── middleware/       # Auth and error handling
│   │   └── config/           # Configuration (env, supabase)
│   ├── package.json          # Backend dependencies
│   └── Dockerfile            # Backend Docker config
│
├── ai-service/               # Python AI/ML service
│   ├── app/
│   │   ├── main.py          # FastAPI application
│   │   ├── engines.py       # ML engines (prediction, recommendations)
│   │   └── schemas.py       # Pydantic models
│   ├── models/              # Trained ML models (*.joblib)
│   ├── training/            # Model training scripts
│   ├── tests/               # Pytest tests
│   ├── requirements.txt     # Python dependencies
│   └── Dockerfile           # AI service Docker config
│
├── docs/                     # Project documentation
│   ├── API.md               # API documentation
│   ├── ARCHITECTURE.md      # System architecture
│   ├── DATABASE.md          # Database schema
│   ├── PHASE*.md            # Phase-wise documentation
│   └── PROJECT_SCOPE.md     # Project scope and features
│
├── backup.sql               # Database schema and seed data
├── docker-compose.yml       # Docker orchestration
└── SETUP_INSTRUCTIONS.md    # This file
```

---

## 🎯 Key Features by Phase

### Phase 1-2: Core Platform ✅
- User authentication and authorization (Supabase Auth)
- Subject and topic management (CRUD operations)
- Question bank with multiple choice questions
- Quiz engine with time tracking and scoring
- Student and admin dashboards

### Phase 3: AI & Adaptive Learning 🤖
- Performance prediction ML model (scikit-learn)
- Adaptive question difficulty adjustment
- Personalized topic recommendations
- AI-generated revision plans
- Performance analytics

### Phase 4: Gamification 🎮
- Points, levels, and XP system
- Badges and achievements (unlock system)
- Daily challenges
- Global and topic-wise leaderboards
- Streak tracking

### Phase 5: Multiplayer 🏆
- Real-time quiz rooms (WebSocket)
- Room creation with custom settings
- Room joining with codes
- Live scoring and rankings
- Multiplayer leaderboards

### Phase 6: Advanced Features 🔒
- AI proctoring with risk scoring
- Advanced analytics and insights
- Notifications system
- Comprehensive admin dashboard
- Exam management with proctoring

---

## 🔧 Configuration Files

### Backend package.json
Key dependencies:
- `express` - Web framework
- `@supabase/supabase-js` - Database client
- `typescript` - Type safety
- `jest` - Testing framework

### Frontend package.json
Key dependencies:
- `react` - UI library
- `react-router-dom` - Routing
- `@supabase/supabase-js` - Auth & DB client
- `lucide-react` - Icons
- `recharts` - Charts

### AI Service requirements.txt
Key dependencies:
- `fastapi` - Web framework
- `scikit-learn` - Machine learning
- `pandas` - Data manipulation
- `numpy` - Numerical computing
- `uvicorn` - ASGI server

---

## 🧪 Running Tests

### Backend Tests
```bash
cd backend
npm test

# Run specific test file
npm test -- authMiddleware.test.ts

# Run with coverage
npm test -- --coverage
```

### AI Service Tests
```bash
cd ai-service

# Activate virtual environment first
# Windows: .venv\Scripts\activate
# Linux/Mac: source .venv/bin/activate

# Run all tests
pytest

# Run with verbose output
pytest -v

# Run specific test file
pytest tests/test_engines.py
```

---

## 📊 Database Schema

The database includes these main tables:
- `profiles` - User profiles
- `subjects` - Subject management
- `topics` - Topic organization
- `questions` - Question bank
- `quiz_attempts` - Quiz history
- `quiz_responses` - Individual question responses
- `badges` - Achievement badges
- `user_badges` - User badge unlocks
- `multiplayer_rooms` - Multiplayer game rooms
- `multiplayer_participants` - Room participants
- `notifications` - User notifications
- `proctoring_logs` - Exam proctoring data

See `docs/DATABASE.md` for complete schema documentation.

---

## 🌐 API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - User login

### Subjects & Topics
- `GET /subjects` - List all subjects
- `POST /subjects` - Create subject (admin)
- `GET /topics/:subjectId` - Get topics by subject

### Questions
- `GET /questions` - List questions (with filters)
- `POST /questions` - Create question (admin)
- `PUT /questions/:id` - Update question (admin)

### Quiz
- `POST /quiz/start` - Start a quiz session
- `POST /quiz/submit` - Submit quiz answers
- `GET /quiz/results/:attemptId` - Get quiz results

### AI Features
- `POST /recommendations` - Get personalized recommendations
- `POST /predictions` - Get performance predictions
- `POST /adaptive/next-question` - Get adaptive question

### Gamification
- `GET /gamification/profile/:userId` - Get user gamification stats
- `GET /leaderboard` - Get global leaderboard
- `GET /badges` - List all badges

### Multiplayer
- `POST /multiplayer/create` - Create multiplayer room
- `POST /multiplayer/join` - Join room with code
- `GET /multiplayer/room/:roomId` - Get room details

See `docs/API.md` for complete API documentation.

---

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Windows - Check what's using the port
netstat -ano | findstr :3000

# Kill the process
taskkill /PID <process_id> /F

# Linux/Mac - Check and kill
lsof -i :3000
kill -9 <PID>
```

### Database Connection Issues
1. Verify Supabase URL and keys in .env files
2. Check if database schema is imported (backup.sql)
3. Ensure network connectivity to Supabase
4. Check Supabase project is active (not paused)

### Docker Issues
```bash
# Clean rebuild
docker-compose down -v
docker-compose up --build

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
```

### Python Virtual Environment Issues
```bash
# If activation fails
python -m venv .venv --clear

# Or use specific Python version
python3.9 -m venv .venv

# Windows: If script execution is disabled
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Node Module Issues
```bash
# Clear npm cache and reinstall
rm -rf node_modules package-lock.json
npm cache clean --force
npm install
```

### AI Service Model Not Found
```bash
# Train the model first
cd ai-service
python training/train_performance_model.py

# This creates:
# - models/performance_model.joblib
# - models/feature_metadata.json
# - models/evaluation_metrics.json
```

---

## 🚢 Production Deployment

### Environment Variables for Production
Update all `.env` files with production values:
- Change `NODE_ENV=production`
- Use production database URLs
- Use strong secret keys
- Enable HTTPS
- Configure CORS properly

### Build All Services
```bash
# Frontend
cd frontend
npm run build
# Output: dist/

# Backend
cd backend
npm run build
# Output: dist/

# AI Service (runs from source)
cd ai-service
pip install -r requirements.txt
python training/train_performance_model.py
```

### Deploy with Docker (Production)
```bash
# Build and start in detached mode
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Manual Production Deployment
1. Set up reverse proxy (Nginx/Apache)
2. Configure SSL certificates (Let's Encrypt)
3. Set up process manager (PM2 for Node.js)
4. Configure firewall rules
5. Set up monitoring and logging

---

## 📚 Additional Documentation

- **System Architecture**: `docs/ARCHITECTURE.md`
- **Database Schema**: `docs/DATABASE.md`
- **API Reference**: `docs/API.md`
- **Phase 3 - Algorithms**: `docs/PHASE3_ALGORITHMS.md`
- **Phase 4 - Gamification**: `docs/PHASE4_GAMIFICATION.md`
- **Phase 5 - Multiplayer**: `docs/PHASE5_MULTIPLAYER.md`
- **Phase 6 - Final**: `docs/PHASE6_FINAL.md`
- **Project Scope**: `docs/PROJECT_SCOPE.md`

---

## 🤖 Notes for Claude AI

This project is **complete and fully functional**. All source code is included.

### What Was Excluded (Can Be Regenerated)
- ❌ `node_modules/` - Run `npm install` to regenerate
- ❌ `.venv/` and `.venv-win/` - Run `python -m venv .venv` to regenerate
- ❌ `dist/` and `build/` - Run `npm run build` to regenerate
- ❌ `__pycache__/` - Auto-generated by Python
- ❌ `.pytest_cache/` - Auto-generated by pytest
- ❌ `.env` files (kept `.env.example` for reference)

### Dependencies Are Locked
All dependencies are specified with exact versions in:
- `frontend/package-lock.json` - Frontend deps (npm)
- `backend/package-lock.json` - Backend deps (npm)
- `ai-service/requirements.txt` - Python deps (pip)

### To Get Started
1. Install Node.js and Python
2. Run `npm install` in `frontend/` and `backend/`
3. Run `pip install -r requirements.txt` in `ai-service/`
4. Set up Supabase account and configure `.env` files
5. Run `python training/train_performance_model.py` to train ML model
6. Start services using Docker or manually

### Technology Stack
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **AI**: Python + FastAPI + scikit-learn + pandas
- **Database**: PostgreSQL (Supabase)
- **Auth**: Supabase Auth
- **Real-time**: WebSockets for multiplayer
- **Testing**: Jest (Backend), Pytest (AI Service)
- **Containerization**: Docker + Docker Compose

### Project Size
- **Original**: ~1,135 MB
- **Cleaned**: ~6-10 MB (excludes node_modules and venvs)
- **Reduction**: ~99% smaller

This cleaned version contains all source code, configurations, documentation, and dependency manifests needed to fully rebuild and run the project.

---

## 💡 Tips

1. **Start with Docker** - Easiest way to get everything running
2. **Train ML Model First** - Required for AI features to work
3. **Use Supabase** - Easier than setting up local PostgreSQL
4. **Check Logs** - Most issues can be diagnosed from service logs
5. **Hot Reload** - Dev servers auto-reload on file changes

---

## 📧 Support

For issues or questions about the project:
1. Check this documentation
2. Review service logs for error messages
3. Verify environment variables are correctly set
4. Check the phase-specific documentation in `docs/`

---

**Last Updated**: December 2026
**Project Status**: Complete ✅
**Phases Completed**: 1-6 (All phases)
