# AI-powered CRM CSV Importer (GrowEasy Assignment Solution)

A production-ready, highly scalable monorepo implementing an AI-driven CRM CSV Importer. It enables sales teams to upload any contact spreadsheet, preview key statistics, customize AI-detected mappings to match a standard CRM schema, view real-time import progress via Server-Sent Events, and review results on a professional dashboard featuring global search, sorting, filtering, and row expansion panels.

---

## 🛠️ Technology Stack

### Frontend
*   **Core**: Next.js 15 (App Router), React 19, TypeScript
*   **Styling**: Tailwind CSS v4, Lucide React (Icons)
*   **Data Parsing**: PapaParse (Client-side fast preview parsing)
*   **Tables**: TanStack Table v8 (`@tanstack/react-table` for clean sorting, global filtering, pagination, and row expansion)
*   **Context & Theme**: Context-driven Light/Dark mode toggles with local storage sync

### Backend
*   **Core**: Node.js, Express, TypeScript (`NodeNext` compilation)
*   **Security & Loggers**: Helmet (HTTP security headers), Morgan (Standard HTTP request logs)
*   **File Uploads**: Multer (10MB size limit, CSV extensions only)
*   **Stream Parsing**: csv-parser (High performance memory-safe streaming)
*   **AI Integration**: Google Gemini API (`@google/generative-ai`)
*   **Request Validations**: Zod (Clean request body schema definitions)

---

## 📁 Repository Directory Structure

```text
ai-crm-csv-importer/
├── backend/
│   ├── src/
│   │   ├── controllers/      # Express request controllers (Upload, SSE Progress, Results)
│   │   ├── routes/           # Router registrations (Health, Upload, Analyze, Extract)
│   │   ├── services/         # CSV streaming, Gemini mappings, CRM validations, JobStore
│   │   ├── middlewares/      # Multer, request validation, global error handler
│   │   ├── validators/       # Zod schemas for request payloads
│   │   ├── prompts/          # Optimized Gemini system & user prompts
│   │   ├── types/            # Central TypeScript definitions
│   │   ├── utils/            # Winston logger config
│   │   ├── app.ts            # App middlewares
│   │   └── server.ts         # Server listener
│   ├── tsconfig.json         # TS configurations (NodeNext resolution)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/              # Next.js App Router pages, layout, and global themes
│   │   ├── api/              # Fetch client wrapper and importer endpoints mappings
│   │   ├── context/          # Theme context provider (Dark/Light mode)
│   │   ├── types/            # Frontend TS interfaces
│   │   └── components/
│   │       ├── ui/           # Reusable component kit (Button, Card, Badge, Dialog, Skeleton)
│   │       ├── shared/       # Global Navbar and CRM Sidebar
│   │       ├── upload/       # Drag-drop selection cards
│   │       ├── table/        # Client preview table and CSVStats metrics panels
│   │       ├── mapping/      # AI-detected columns connections cards
│   │       ├── processing/   # SSE ProgressTracker steps loops
│   │       └── results/      # Results summary cards and TanStack CRM table dashboard
│   ├── tsconfig.json
│   └── package.json
└── README.md                 # Project Documentation (This File)
```

---

## 🚀 Installation & Local Development Setup

### Prerequisites
*   Node.js (v18.x or above)
*   NPM (v9.x or above)
*   Google Gemini API Key (Optional; includes a robust rule-based keyword matcher fallback)

### Step 1: Clone and Configure Environment Variables

Create a `.env` file in the `backend/` directory:
```bash
# Inside backend/.env
PORT=5001
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development
GEMINI_API_KEY=your_gemini_api_key_here
```

### Step 2: Install Dependencies and Build Backend

```bash
cd backend
npm install
npm run build
npm start
```
*The backend will launch at `http://localhost:5001`.*

### Step 3: Install Dependencies and Start Frontend

In a new terminal window:
```bash
cd frontend
npm install
npm run dev
```
*The frontend application will start at `http://localhost:3000`.*

---

## 🔌 API Route Specifications

All endpoints are registered under both the `/api/` prefix and the root `/` path for maximum client compatibility.

### 1. Health Status check
*   **Endpoint**: `GET /health`
*   **Response**:
    ```json
    { "success": true, "status": "ok", "timestamp": "2026-07-07T15:30:16Z" }
    ```

### 2. CSV File Ingestion
*   **Endpoint**: `POST /upload`
*   **Payload**: `multipart/form-data` with key `file` (single CSV file, max 10MB)
*   **Response**:
    ```json
    {
      "success": true,
      "job": {
        "id": "job_uuid_here",
        "filename": "contacts.csv",
        "status": "uploaded",
        "totalRecords": 0,
        "processedRecords": 0,
        "successfulRecords": 0,
        "failedRecords": 0,
        "createdAt": "2026-07-07T15:30:16Z",
        "updatedAt": "2026-07-07T15:30:16Z"
      }
    }
    ```

### 3. AI Column mapping Suggestions
*   **Endpoint**: `POST /analyze`
*   **Payload**: `{ "jobId": "job_uuid_here" }`
*   **Response**:
    ```json
    {
      "success": true,
      "jobId": "job_uuid_here",
      "columns": [
        { "index": 0, "name": "Customer Name", "sampleValues": ["Alice Smith", "Bob Jones"] }
      ],
      "suggestions": [
        {
          "csvColumn": "Customer Name",
          "crmField": "name",
          "confidence": 98,
          "reasoning": "Mapped via similarity matching with target field 'name'."
        }
      ],
      "previewRows": [
        { "Customer Name": "Alice Smith", "Email Address": "alice@domain.com" }
      ]
    }
    ```

### 4. Background Extraction Job Trigger
*   **Endpoint**: `POST /extract`
*   **Payload**:
    ```json
    {
      "jobId": "job_uuid_here",
      "mappings": [
        { "csvColumn": "Customer Name", "crmField": "name" },
        { "csvColumn": "Email Address", "crmField": "email" }
      ]
    }
    ```
*   **Response (202 Accepted)**:
    ```json
    {
      "success": true,
      "message": "Import process started in the background.",
      "jobId": "job_uuid_here"
    }
    ```

### 5. SSE Progress listener
*   **Endpoint**: `GET /progress/:jobId`
*   **Headers**: Streams `text/event-stream` updates containing progress data:
    ```json
    {
      "jobId": "job_uuid_here",
      "stage": "Extracting Records",
      "progress": 65,
      "estimatedTimeSeconds": 4,
      "status": "processing"
    }
    ```

### 6. Completed Results Fetch
*   **Endpoint**: `GET /extract/results/:jobId`
*   **Response**:
    ```json
    {
      "success": true,
      "job": { ... },
      "importedRecords": [
        {
          "name": "Alice Smith",
          "email": "alice@domain.com",
          "mobile_without_country_code": "1234567890",
          "created_at": "2026-07-07T15:30:16Z",
          "crm_status": "GOOD_LEAD_FOLLOW_UP",
          "confidence": 95,
          "description": "Lead extracted successfully."
        }
      ],
      "skippedRecords": [
        {
          "rowNumber": 12,
          "name": "Bob Jones",
          "reason": "Duplicate Lead: Email exists in import batch."
        }
      ]
    }
    ```

---

## 🎯 LeadFlow CRM Ingestion & Validation Rules

The import engine conforms strictly to LeadFlow CRM data rules:

1.  **Memory-Safe Streaming**: Uses Node.js streaming file reads. Only previews are loaded into memory, making it highly optimized for files containing tens of thousands of lines.
2.  **Trimming and UTF-8 Compliance**: Standardizes character sets to UTF-8 and trims leading/trailing spaces from all keys and data cells.
3.  **Critical Contact Constraints**: Any record missing *both* a valid email address and a phone number is skipped and logged under `Missing Contact Details`.
4.  **Multiple Contact Deduplication**:
    *   **Email**: If a cell contains multiple emails (comma/semicolon separated), the first is extracted as primary. Additional emails are appended to the contact notes.
    *   **Phone**: If multiple phone numbers exist, the first is extracted. Additional numbers are appended to the contact notes.
5.  **Allowed Lead Statuses**: CRM status fields are restricted to:
    *   `GOOD_LEAD_FOLLOW_UP`
    *   `BAD_LEAD`
    *   `SALE_DONE`
    *   `DID_NOT_CONNECT`
6.  **Batch-Level Deduplication**: Removes duplicate leads (based on email and phone details) inside the batch.
7.  **Offset Logging Math**: Offsets skipped record logs with correct line numbers when slicing records into 25-row extraction batches.

---

## 🤖 AI prompts Engineering

The system defines highly optimized system instructions inside `backend/src/prompts/` to ensure schema understanding and formatting consistency:

### 1. Schema Analysis (`mapping.prompt.ts`)
Instructs Gemini to match CSV header keys against standard CRM schemas based on sample data patterns (e.g. mapping `rep` or `assigned to` to `lead_owner`), returning `unknown` for non-matching categories. The prompt explicitly restricts Gemini from examining rows, ensuring high-speed matches.

### 2. Record Extraction (`extraction.prompt.ts`)
Sets strict JSON schema output requirements and forces compliance with contact deduplication, status boundaries, date ISO formatting, and confidence scoring. Gemini is instructed to skip rows missing emails and phones.

---

## 🌟 Premium UX Wizard Flow

1.  **Drop Zone**: Allows single `.csv` uploads up to 10MB. Performs validation checks and shows file details.
2.  **Preview Statistics**: Employs client-side PapaParse to immediately showcase:
    *   Total Rows, Columns, Missing Fields (blank cells count), and Detected Headers.
    *   TanStack horizontal and vertical scroll preview of the first 20 records.
3.  **AI Field Suggestions**: Highlights suggestions with confidence ratings and explanation notes. Users can override suggestions via dropdown selects.
4.  **Real-Time Progress**: Utilizes SSE connections to show progress percentage bars, stage banners, and estimated seconds remaining.
5.  **Results Table Dashboard**: Details metric cards for Ingested, Skipped, Duplicates, and Confidence. Employs a custom TanStack CRM table supporting global searches, status filters, pagination, CSV/JSON downloads, and row expansions detailing column mappings.
