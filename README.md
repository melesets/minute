# 🏥 Hospital Digital Minute Book System
## የስብሰባ ደቂቃ ዲጂታል ስርዓት

### Adare General Hospital, Hawassa, Ethiopia
### አዳሬ ጠቅላላ ሆስፒታል, ሐዋሳ, ኢትዮጵያ

A digital meeting minute book system that replicates the traditional Ethiopian hospital paper minute book with real-time Amharic speech-to-text transcription.

## Features
- 📝 Digital minute book with ruled lines matching paper format
- 🎙️ Real-time Amharic speech-to-text (Whisper AI)
- 🖨️ Print-ready PDF generation
- ✍️ Digital signatures
- 🔍 Full-text search (Amharic & English)
- 👥 Multi-user with role-based access
- 🏥 10+ hospital service unit support
- 📱 Mobile-friendly

## Tech Stack
- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- Speech: Python + FastAPI + faster-whisper
- Database: PostgreSQL 15
- Infrastructure: Docker Compose + Nginx

## Quick Start
### Prerequisites
- Docker Desktop (Windows 10/11)
- At least 8GB RAM (16GB recommended for Whisper large-v3)
- NVIDIA GPU (optional, for faster transcription)

### Installation
1. Clone the repository
2. Copy environment files
   ```bash
   cp .env.example .env
   ```
3. Run `docker-compose up -d`
4. Access at http://localhost
5. Login: admin / Admin@123

### Development

To run each service locally without Docker:

**Database:**
Ensure PostgreSQL is installed and running on port 5432. Create a database named `minute_book` and run the scripts in `database/schema.sql` and `database/seed.sql`.

**Backend:**
```bash
cd backend
npm install
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

**Speech Service:**
```bash
cd speech-service
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Default Credentials
- Username: admin
- Password: Admin@123
- ⚠️ Change password on first login

## API Documentation

- `POST /api/auth/login` - User login
- `GET /api/users` - Get list of users (Admin only)
- `POST /api/users` - Create a user (Admin only)
- `GET /api/meetings` - Get all meetings
- `POST /api/meetings` - Create a new meeting
- `GET /api/meetings/:id` - Get specific meeting details
- `PUT /api/meetings/:id` - Update meeting details
- `POST /api/meetings/:id/sign` - Digitally sign a meeting minute
- `GET /api/units` - Get all hospital service units

## License
Proprietary - Adare General Hospital
