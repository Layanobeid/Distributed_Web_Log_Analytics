# WebGuard — Distributed Web Log Analytics Platform

**Hadoop MapReduce · Python Streaming · Flask · React · Docker**

A distributed web log analytics platform designed to process large-scale HTTP access logs, analyze website traffic and performance, detect suspicious activity, and optimize distributed processing through Hadoop Combiner.

---

##  Project Overview

Web servers generate millions of HTTP requests, producing large volumes of log data that contain valuable information about website traffic, performance, and potential security threats.

**WebGuard** transforms raw web server logs into meaningful analytics through a distributed processing pipeline powered by Apache Hadoop.

The platform provides:

- Distributed processing of **3.3 GB** of web access logs containing **10.37 million HTTP requests**.
- Four MapReduce jobs covering Traffic, Security, Performance, and Combiner optimization.
- IP enrichment through hostname lookup and provider classification.
- Rule-based security detection and suspicious IP classification.
- Combiner optimization achieving **96.96% reduction in shuffle data**.
- Validation against an independent single-machine Python research baseline.
- An interactive React dashboard with live pipeline logs and analysis history.

---

## System Architecture

```text
                 WebGuard Command Center
                  React + Vite + Recharts
                           |
                      HTTP / Axios
                           |
                           v
                    Flask REST API
                    Backend Services
                           |
                    Hadoop Runner
                           |
                           v
                 Hadoop Docker Cluster
                           |
                  HDFS Distributed Storage
                           |
                  Python MapReduce Jobs
                           |
          +----------------+----------------+
          |                |                |
      Traffic          Security        Performance
      Analysis         Detection        Analysis
          |                |                |
          +----------------+----------------+
                           |
                    Results in HDFS
                           |
                    Flask REST API
                           |
                    React Dashboard
```

### Main Components

| Component | Responsibility |
|---|---|
| Hadoop HDFS | Distributed data storage |
| Hadoop MapReduce | Large-scale log processing |
| Python Streaming | Mapper, Reducer, and Combiner execution |
| Flask | REST API and pipeline orchestration |
| React + Vite | Interactive dashboard |
| SQLite | Dataset and analysis history |
| Docker Compose | Hadoop cluster deployment |

---

## ⚙️ Main Features

### 1. Traffic Analytics

Analyzes HTTP access logs to extract website traffic information.

- Total HTTP requests.
- Most requested URLs.
- HTTP status code distribution.
- Hourly traffic statistics.
- Successful and failed request rates.

### 2. Security Detection

Identifies suspicious IP activity using predefined security rules.

The security pipeline:

1. Extracts client IP addresses from access logs.
2. Counts total requests per IP.
3. Counts failed HTTP requests (401 and 403).
4. Enriches IPs using hostname lookup data.
5. Classifies providers based on hostname patterns.
6. Assigns a security severity level.

**Provider Classification**

| Provider | Description |
|---|---|
| Crawler | Recognized search engine crawlers |
| Cloud | Recognized cloud and hosting providers |
| Iran | Recognized Iranian provider patterns |
| Unknown | Missing or unresolved hostname |
| Other | Other identified providers |

**Severity Classification**

| Severity | Rule |
|---|---|
| IGNORE | Recognized crawler |
| HIGH | Cloud provider with at least 5 failed requests |
| MEDIUM | At least 5 failed requests or 100 total requests |
| LOW | Remaining IPs |

*These are rule-based heuristics, not verified malicious-IP labels.*

### 3. Performance Analytics

Analyzes endpoint performance using HTTP request information.

- Unique endpoints.
- Most frequently requested paths.
- HTTP status distribution per endpoint.
- Error rates per path.
- Identification of frequently failing endpoints.

### 4. Combiner Optimization

Evaluates the effect of Hadoop Combiner on intermediate data transfer.

The Security MapReduce job is executed with and without a Combiner to compare processing metrics.

**Measured Results**

| Metric | Without Combiner | With Combiner |
|---|---:|---:|
| Map output records | 10,371,065 | 10,371,065 |
| Map output bytes | 310.6 MB | 310.6 MB |
| Map output materialized | 331.4 MB | 10.1 MB |
| Combine input records | 0 | 10,371,065 |
| Combine output records | 0 | 315,494 |
| Reduce input records | 10,371,065 | 315,494 |
| Reduce shuffle bytes | 331.4 MB | 10.1 MB |
| Reduce output records | 258,600 | 258,600 |

**Key Findings**

- 96.96% reduction in shuffle data.
- 96.96% reduction in reducer input records.
- 96.99% reduction in spilled records.
- Identical final output, preserving analytical correctness.

---

## 📊 Results

### Traffic Analysis

| Metric | Result |
|---|---:|
| Input size | 3.3 GB |
| Total requests | 10,365,152 |
| Success rate (HTTP 200) | 98.29% |
| Error rate (4xx + 5xx) | 1.71% |
| Unique URLs | 893,086 |

### Security Analysis

| Metric | Result |
|---|---:|
| Unique IPs | 258,594 |
| Recognized crawlers | Classified as IGNORE |
| Port scanner example (zmap) | MEDIUM |
| Failed-login IPs | Classified using rules |
| HIGH severity | 0 |

### Performance Analysis

- 893,065 unique endpoints.
- Endpoint request frequency.
- HTTP error distribution.
- Error rate per endpoint.

---

## 🧪 Research Validation

To validate the correctness of the distributed implementation, WebGuard includes an independent single-machine Python baseline.

The baseline processes the same input dataset using equivalent parsing, aggregation, provider classification, and severity rules, without Hadoop.

**Validation Dataset**

- File: `sample_suspicious.log`
- HTTP requests: 48
- Unique IPs: 13

**Validation Results**

| IP | WebGuard | Python Baseline | Match |
|---|---|---|---|
| 10.0.0.7 | MEDIUM | MEDIUM | ✅ |
| 151.239.241.163 | MEDIUM | MEDIUM | ✅ |
| 195.181.168.181 | LOW | LOW | ✅ |
| 91.99.72.15 | LOW | LOW | ✅ |
| 40.77.167.156 | IGNORE | IGNORE | ✅ |
| 104.222.32.91 | LOW | LOW | ✅ |
| 66.249.66.194 | IGNORE | IGNORE | ✅ |

**Overall result: 13/13 IPs matched (100%).**

This validates that the Hadoop implementation produces the same results as the independent Python implementation on the validation dataset.

Run the baseline:

```bash
python scripts/research_baseline.py \
  data/logs/sample_suspicious.log \
  data/hostnames/sample_suspicious_hostnames.csv
```

---

##  Command Center Dashboard

WebGuard provides an interactive dashboard with six main sections:

| Section | Description |
|---|---|
| Overview | Pipeline overview and key metrics |
| Console | Live pipeline execution logs |
| Traffic | URL analytics and HTTP status distribution |
| Security | Suspicious IPs and severity classification |
| Performance | Endpoint analytics and error rates |
| Optimization | Combiner comparison and Hadoop counters |

Additional capabilities:

- Dataset upload and management.
- Multiple dataset analyses.
- Analysis history.
- Cached analysis results.
- Pipeline execution visibility.

---

##  Project Structure

```text
webguard/
│
├── docker-compose.yml
├── README.md
│
├── data/
│   ├── logs/
│   │   ├── access.log
│   │   └── sample_suspicious.log
│   │
│   └── hostnames/
│       ├── client_hostname.csv
│       └── sample_suspicious_hostnames.csv
│
├── jobs/
│   ├── log_parser.py
│   ├── traffic_mapper.py
│   ├── traffic_reducer.py
│   ├── security_mapper.py
│   ├── security_reducer.py
│   ├── security_combiner.py
│   ├── perf_mapper.py
│   └── perf_reducer.py
│
├── backend/
│   ├── app.py
│   ├── hadoop_runner.py
│   ├── hdfs_reader.py
│   ├── schema.sql
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── api.js
│   │   ├── index.css
│   │   └── components/
│   │       ├── CommandCenter.jsx
│   │       ├── PipelineOverview.jsx
│   │       ├── Overview.jsx
│   │       ├── Traffic.jsx
│   │       ├── Security.jsx
│   │       ├── Performance.jsx
│   │       ├── Optimization.jsx
│   │       ├── Datasets.jsx
│   │       └── Analyses.jsx
│   │
│   ├── package.json
│   └── vite.config.js
│
└── scripts/
    └── research_baseline.py
```

---

## 🚀 Getting Started

### Prerequisites

- Docker Desktop
- Python
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/webguard.git
cd webguard
```

### 2. Start the Hadoop Cluster

```bash
docker compose up -d
docker compose ps
```

### 3. Prepare HDFS

Enter the Hadoop client container:

```bash
docker exec -it client bash
```

Create the required HDFS directories:

```bash
hdfs dfs -mkdir -p /data/logs /data/hostnames /jobs /results
```

Upload the datasets and MapReduce scripts:

```bash
hdfs dfs -put /data/logs/access.log /data/logs/
hdfs dfs -put /data/hostnames/client_hostname.csv /data/hostnames/
hdfs dfs -put /jobs/*.py /jobs/
```

### 4. Start the Flask Backend

```bash
cd backend
pip install -r requirements.txt
python app.py
```

Backend address:

```text
http://localhost:5000
```

### 5. Start the React Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Dashboard address:

```text
http://localhost:5173
```

---

##  Dataset

The primary dataset consists of large-scale web server access logs.

| File | Description |
|---|---|
| `access.log` | Main web access log dataset (3.3 GB) |
| `client_hostname.csv` | IP-to-hostname lookup dataset (12.8 MB) |
| `sample_suspicious.log` | Small validation dataset |
| `sample_suspicious_hostnames.csv` | Hostname information for validation IPs |

The large datasets are excluded from GitHub because of their size.

**Dataset download:** [Add your Google Drive link here]

---

## Technology Stack

| Layer | Technology |
|---|---|
| Distributed Storage | Hadoop HDFS 3.2.1 |
| Distributed Processing | Hadoop MapReduce |
| Processing Interface | Python Streaming |
| Backend | Flask 3.0 |
| Frontend | React 18 |
| Build Tool | Vite |
| Visualization | Recharts |
| Database | SQLite |
| HTTP Client | Axios |
| Containerization | Docker Compose |



---

## Academic Context

Developed as part of the **IN401 — Cloud Computing** course.

The project demonstrates:

- Distributed storage and processing.
- Hadoop MapReduce programming.
- Python Streaming integration.
- Combiner optimization.
- Large-scale web log analytics.
- Backend and frontend integration.
- Research-based validation of distributed results.

---

##  Documentation

Additional technical documentation:

- `jobs/README.md` — MapReduce job details.
- `docs/combiner_comparison.md` — Combiner optimization study.
- `backend/README.md` — Backend API documentation.
- `frontend/README.md` — Frontend implementation.

---

## Acknowledgments

- Apache Hadoop
- Hadoop Streaming
- Flask
- React
- Vite
- Recharts
- Docker

---

**WebGuard — Turning large-scale web logs into actionable insights.**
