# Deployment Guide for Adare General Hospital
# የመጫኛ እና አጠቃቀም መመሪያ - አዳሬ ጠቅላላ ሆስፒታል

This document provides a comprehensive guide for deploying the Hospital Digital Minute Book System on a local network using a Windows server.

## 1. System Requirements

- **Operating System:** Windows 10 Pro / Enterprise or Windows 11 Pro / Enterprise (Required for Docker Desktop)
- **RAM:** Minimum 8GB (16GB+ highly recommended due to the heavy Whisper AI model)
- **CPU:** Modern multi-core processor (Intel i5/i7/i9 10th Gen+ or AMD Ryzen 5/7/9)
- **Storage:** At least 50GB of free SSD space
- **GPU:** (Optional but recommended) NVIDIA GPU with at least 8GB VRAM (e.g., RTX 3060 or better) for accelerated speech-to-text.

## 2. Docker Desktop Installation

Docker is the easiest way to deploy all the components.

1. Download [Docker Desktop for Windows](https://docs.docker.com/desktop/install/windows-install/).
2. Run the installer. Ensure "Use WSL 2 instead of Hyper-V" is checked during installation.
3. Restart your computer if prompted.
4. Open Docker Desktop and accept the terms. Ensure the Docker engine is running (green icon in the system tray).

## 3. Project Setup

1. Open PowerShell or Command Prompt.
2. Navigate to where you want to store the system (e.g., `C:\MinuteBook`).
3. Clone or copy the project files to this directory.
4. Copy the environment configuration:
   ```cmd
   copy .env.example .env
   ```
5. Modify the `.env` file if necessary (e.g., changing default passwords for production).

## 4. Docker Compose Deployment

Once Docker is running and the `.env` file is set up:

1. Open PowerShell in the project directory.
2. Build and start the containers:
   ```cmd
   docker-compose up -d --build
   ```
3. The system will download necessary images and build the local services. **Note:** The first run will take a significant amount of time as it downloads the large Whisper AI model.
4. Verify all containers are running:
   ```cmd
   docker-compose ps
   ```
   You should see `postgres`, `backend`, `speech-service`, and `frontend` all listed as `Up`.

## 5. Without Docker (Manual Setup)

If you cannot use Docker, follow these steps to run services directly on Windows.

### Prerequisites Installation
1. Install [Node.js 20 LTS](https://nodejs.org/).
2. Install [Python 3.11](https://www.python.org/downloads/windows/) (Check "Add Python to PATH" during installation).
3. Install [PostgreSQL 15](https://www.postgresql.org/download/windows/). During installation, remember the `postgres` user password.

### Database Setup
1. Open pgAdmin (installed with PostgreSQL).
2. Create a new database named `minute_book`.
3. Open the Query Tool for `minute_book` and execute the contents of `database/schema.sql` followed by `database/seed.sql`.

### Process Management using PM2
1. Install PM2 globally: `npm install -g pm2`

**Backend:**
```cmd
cd backend
npm install
pm2 start index.js --name "minute-backend"
```

**Frontend:**
```cmd
cd frontend
npm install
npm run build
pm2 serve dist 80 --name "minute-frontend" --spa
```

**Speech Service:**
```cmd
cd speech-service
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```
To run as a service, we recommend using [NSSM (Non-Sucking Service Manager)](https://nssm.cc/).
1. Download NSSM, run `nssm install MinuteSpeechService`.
2. Path: `C:\path\to\speech-service\venv\Scripts\python.exe`
3. Arguments: `-m uvicorn app.main:app --host 0.0.0.0 --port 8000`
4. Directory: `C:\path\to\speech-service`
5. Click "Install service" and start it from Windows Services.

## 6. Nginx Reverse Proxy (Production Manual Setup)

If running manually (Without Docker), you need a web server to proxy requests:
1. Download [Nginx for Windows](http://nginx.org/en/download.html).
2. Extract to `C:\nginx`.
3. Replace `conf\nginx.conf` with the project's `nginx.conf` file, updating paths accordingly (e.g., `root C:/path/to/frontend/dist;`).
4. Start Nginx: `cd C:\nginx && start nginx`

## 7. Network Configuration

To make the system accessible to other computers and mobile devices on the hospital LAN:

1. **Static IP**: Ensure the server PC has a static IP assigned by the router/IT department (e.g., `192.168.1.100`).
2. **Firewall**: 
   - Open the "Windows Defender Firewall with Advanced Security".
   - Create a New Inbound Rule.
   - Select "Port", TCP, Specific local ports: 80.
   - Allow the connection. Name it "Minute Book Web Server".
3. **Client Access**: Other devices can now access the system by typing `http://192.168.1.100` into their web browser.

## 8. GPU Setup (Optional but Recommended)

If the server has an NVIDIA GPU:
1. Install the latest NVIDIA drivers.
2. Install [CUDA Toolkit](https://developer.nvidia.com/cuda-downloads).
3. If using Docker, install the [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html).
4. Uncomment the `deploy` section in `docker-compose.yml` under the `speech-service`.
5. Run `docker-compose up -d --force-recreate speech-service`.

## 9. Backup Strategy

Data loss in a hospital setting is unacceptable. Implement these backups:

1. **Database**: Use Windows Task Scheduler to run a daily pg_dump script.
   ```bat
   @echo off
   set PGPASSWORD=postgres
   pg_dump -U postgres -h localhost minute_book > C:\Backups\db_backup_%date:~-4,4%%date:~-10,2%%date:~-7,2%.sql
   ```
2. **Audio/Uploads**: Ensure the `backend_uploads` volume (or manual `uploads` folder) is backed up daily to an external drive or network attached storage.

## 10. Troubleshooting

- **Containers won't start:** Run `docker-compose logs` to see error messages. Often this is due to port conflicts (e.g., port 80 is already in use by IIS or Skype).
- **Speech service is very slow:** The CPU is handling the AI models. Consider installing a GPU or switching to a smaller Whisper model by changing `WHISPER_MODEL=base` in the `docker-compose.yml` or `.env` file.
- **Microphone not working on clients:** Browsers block microphone access on insecure connections (HTTP). Since this is a local LAN setup, you may need to either:
  - Generate a self-signed SSL certificate for HTTPS.
  - Or go to `chrome://flags/#unsafely-treat-insecure-origin-as-secure` on client browsers and add the server's IP address.

## 11. Android Access

1. Connect the Android device to the Hospital Wi-Fi network.
2. Open Chrome or Firefox.
3. Enter the server's IP address (e.g., `http://192.168.1.100`).
4. To allow microphone access over HTTP on Android Chrome, you must enable the flag mentioned in Troubleshooting.
5. Tap "Add to Home screen" in the browser menu for quick access like a native app.
