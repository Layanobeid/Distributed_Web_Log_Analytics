# WebGuard — Distributed Web Log Analytics with Hadoop

WebGuard is a distributed web log analytics project that processes large-scale web server logs using **Apache Hadoop (HDFS + MapReduce)** with **Python Streaming**, a **Flask REST API**, and a **React dashboard**.

## Highlights

- Processed **3.3 GB** of web access logs containing approximately **10.37 million HTTP requests**.
- Implemented **4 MapReduce jobs** covering traffic, security, and performance analysis.
- Applied **Combiner optimization**, reducing shuffle data by approximately **97% (316 MB → 9.6 MB)**.
- Enriched IP addresses with hostname and provider information.
- Built a **React dashboard** with 5 pages.
- Deployed a Docker-based Hadoop cluster consisting of 5 containers.

## Architecture

```text
Web Logs (3.3 GB)
       |
       v
      HDFS
       |
       v
  MapReduce Jobs
       |
       v
     Results
       |
       v
   Flask REST API
       |
       v
  React Dashboard

client_hostname.csv (12.8 MB)
       |
       v
      HDFS
       |
       v
   IP Enrichment
```

## Project Structure

```text
webguard/
├── docker-compose.yml       # 5-container Hadoop cluster
├── data/                    # Dataset files (excluded from Git)
├── jobs/                    # Python MapReduce scripts
├── scripts/                 # Helper scripts
├── backend/                 # Flask REST API
├── frontend/                # React dashboard
└── docs/                    # Documentation
```

## Quick Start

### 1. Start the Hadoop Cluster

```bash
docker compose up -d
```

### 2. Upload Data to HDFS

Open a shell inside the Hadoop client container:

```bash
docker exec -it client bash
```

Create the required HDFS directories:

```bash
hdfs dfs -mkdir -p /data/logs /data/hostnames /jobs /results
```

Upload the access log:

```bash
hdfs dfs -put /data/logs/access.log /data/logs/
```

Upload the hostname dataset:

```bash
hdfs dfs -put /data/hostnames/client_hostname.csv /data/hostnames/
```

Upload the MapReduce scripts:

```bash
hdfs dfs -put /jobs/*.py /jobs/
```

### 3. Run MapReduce Jobs

See [`jobs/README.md`](jobs/README.md) for the complete execution instructions and available MapReduce jobs.

### 4. Start the Backend

```bash
cd backend
pip install -r requirements.txt
python app.py
```

### 5. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the dashboard at:

```text
http://localhost:5173/
```

## Dataset

The project requires two dataset files:

| File | Size | Description |
|---|---:|---|
| `access.log` | 3.3 GB | Web server access logs containing approximately 10.37 million HTTP requests |
| `client_hostname.csv` | 12.8 MB | IP address, hostname, and provider information |

These files are excluded from GitHub because of their large size.

**Download:** The original dataset download links must be provided here.https://www.kaggle.com/datasets/eliasdabbas/web-server-access-logs?resource=download

After downloading, place the files in the following structure:

```text
data/
├── logs/
│   └── access.log
└── hostnames/
    └── client_hostname.csv
```

## Tech Stack

| Component | Technology |
|---|---|
| Distributed Storage | Apache Hadoop HDFS |
| Data Processing | Hadoop MapReduce |
| Processing Interface | Python Streaming |
| Backend | Flask, Flask-CORS |
| Frontend | React, Vite |
| Data Visualization | Recharts |
| HTTP Requests | Axios |
| Containerization | Docker, Docker Compose |

## Compatibility

The Hadoop environment uses a Debian Stretch-based image with Java 8.

Python scripts are designed to be compatible with **Python 3.5** in the Hadoop container environment.

## Notes

- The dataset files are not included in the Git repository.
- Ensure Docker Desktop is running before starting the Hadoop cluster.
- Verify that HDFS is available before uploading data or running MapReduce jobs.
- Refer to the documentation for detailed job execution and benchmark instructions.

