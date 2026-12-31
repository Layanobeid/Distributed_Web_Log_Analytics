# WebGuard — Distributed Web Log Analytics with Hadoop

Distributed analysis of large-scale web server logs using **Apache Hadoop (HDFS + MapReduce)** with **Python Streaming**, **Flask** REST API, and a **React** dashboard.

##  Highlights

- **3.3 GB** access log → **10.37M HTTP requests** processed
- **4 MapReduce jobs** (traffic, security, performance)
- **Combiner optimization** — **-97% shuffle reduction** (316 MB → 9.6 MB)
- **IP enrichment** with hostname/provider lookup
- **React dashboard** with 5 pages
- **Docker-based** 5-container Hadoop cluster

## Architecture
Web Logs (3.3 GB) ──▶ HDFS ──▶ MapReduce Jobs ──▶ Results ──▶ Flask API ──▶ React Dashboard
▲
│
client_hostname.csv (12.8 MB)

##  Project Structure
webguard/
├── docker-compose.yml # 5-container Hadoop cluster
├── data/ # (gitignored — see Data section)
├── jobs/ # Python MapReduce scripts
├── scripts/ # Helper scripts
├── backend/ # Flask API
├── frontend/ # React dashboard
└── docs/ # Documentation

##  Quick Start

### 1. Start the Hadoop cluster
```bash
docker compose up -d

### 2. Upload data to HDFS
bash 
docker exec -it client bash
hdfs dfs -mkdir -p /data/logs /data/hostnames /jobs /results
hdfs dfs -put /data/logs/access.log /data/logs/
hdfs dfs -put /data/hostnames/client_hostname.csv /data/hostnames/
hdfs dfs -put /jobs/*.py /jobs/

3. Run MapReduce jobs
See jobs/README.md for full commands.

4. Start backend
bash
cd backend
pip install -r requirements.txt
python app.py

5. Start frontend
bash
cd frontend
npm install
npm run dev
Open http://localhost:5173/

 Data
The 3.3 GB access.log and 12.8 MB client_hostname.csv are too large for GitHub.
Download them from: 

 Tech Stack
Storage: HDFS

Processing: Hadoop MapReduce (Python Streaming)

Backend: Flask + flask-cors

Frontend: React + Vite + Recharts + Axios

Orchestration: Docker Compose

Language: Python 3.5 compatible (Debian Stretch)

