# ViralLens

## GOAL : Upload your documents. Ask questions. Get answers grounded in your own content

This is a Full Stack multi-user Retrieval-Augmented Generation (RAG) application that allows users to upload PDF documents and interact with their contents using natural language.

Instead of relying on an LLM's general knowledge, This application retrieves relevant passages from a user's uploaded documents and generates answers grounded in those passages, with references to the original document and page numbers.

## Live Application

- Frontend: <https://virallens-azure.vercel.app>
- Backend: <https://virallens-1yia.onrender.com>
- Repository: <https://github.com/manu-hn/virallens>

Create an account, upload a PDF and start asking questions once document processing completes.

##

### Features

- Authentication and User Management
- User registration and login.
- JWT-based authentication.
- HttpOnly cookie-based session management.
- Protected dashboard routes.
- Session persistence across browser refreshes.
- Logout and session expiration handling.

### Document Management

- PDF document uploads.
- Private document storage.
- PDF text extraction with page-level metadata.
- Automatic document processing after upload.
- Document listing and status tracking.
- PDF preview through temporary signed URLs.
- Document deletion.

### Retrieval-Augmented Generation

- Automatic text extraction and chunking.
- Embedding generation using Voyage AI.
- Vector storage using PostgreSQL and pgvector.
- Semantic similarity search.
- Context-grounded answer generation using Google Gemini.
- Document and page-level citations.
- Abstention when the uploaded documents do not contain sufficient information.
- Optional selection of documents to restrict the search scope.

### Security

- Multi-user document isolation.
- Ownership verification for document operations.
- HttpOnly authentication cookies.
- Server-side API proxying through Next.js.
- Uploaded PDF content treated as untrusted input.
- Citation validation against retrieved source chunks.

## Technology Stack

#### Frontend

- Next.js
- Application interface and routing using Next.js App Router

#### Programming Language

- TypeScript
- Static typing and improved code reliability
- Type safety across frontend and backend integrations

#### Styling

- Tailwind CSS
- Responsive UI development
- Consistent design system and component styling

#### Backend

- Node.js
- Express.js
- REST API development
- Business logic and application services

#### Database

- Supabase PostgreSQL
- Persistent application data storage
- User, document and application data management

#### Vector Database and Search

- pgvector
- Vector embedding storage
- Similarity search and semantic retrieval
- Retrieval of relevant document chunks based on user queries

#### Object Storage

- Supabase Storage
- Private PDF document storage
- Secure document upload and retrieval
- User-specific document organization

#### Embedding Provider

- Voyage AI
- Text-to-vector conversion
- Semantic representation of document content

#### Embedding Model

- voyage-4
- Document embeddings
- Query embeddings
- Semantic similarity and retrieval

#### Large Language Model (LLM)

- Google Gemini
- Context-based answer generation
- Natural language understanding
- Grounded responses using retrieved document content

#### PDF Processing and Text Extraction

- unpdf
- PDF text extraction
- Document content processing
- Preparation of extracted text for chunking and embedding generation

#### Authentication and Security

- JSON Web Tokens (JWT)
- bcryptjs
- User authentication and session management
- Password hashing and verification
- HttpOnly cookie-based authentication

#### RAG Architecture

- Retrieval-Augmented Generation (RAG)
- Document ingestion pipeline
- Text extraction and chunking
- Embedding generation
- Vector storage using pgvector
- Semantic similarity search
- Context retrieval
- LLM-based answer generation
- Source citations and document-grounded responses

#### Deployment and Hosting

- Vercel
- Frontend deployment and hosting
- Render
- Backend API deployment and hosting

#### External Services and Integrations

- Google Gemini API
- Voyage AI API
- Supabase PostgreSQL
- Supabase Storage

#### Development Environment and Tools

- Visual Studio Code
- Git and GitHub
- npm
- Postman
- Environment-based configuration using `.env` files

## System Architecture

This Application uses a separate frontend and backend architecture.
The frontend communicates with the backend through a Next.js Backend-for-Frontend (BFF) layer.
This keeps authentication tokens out of browser-accessible storage and centralizes protected API requests.

## How RAG Works

The RAG implementation has two major stages: document ingestion and question answering.

### Stage 1: Document Ingestion

- Document processing is automatic after a successful upload.

#### 1. Upload

The user uploads a PDF through the frontend.

The backend validates the file and uploads it to a private Supabase Storage bucket.

Storage paths follow this pattern:

`{userId}/{documentId}/original.pdf`

A corresponding document record is created in PostgreSQL.

#### 2. Text Extraction

The backend downloads the PDF from private storage and extracts its text using `unpdf`.

Page boundaries are preserved so that retrieved passages can be associated with their original page numbers.

#### 3. Chunking

Extracted text is split into smaller chunks.

Current chunking configuration:

| Parameter | Value |
| --- | ---: |
| Chunk size | 1,000 characters |
| Overlap | 150 characters |
| Page metadata | Preserved |
| Heading metadata | Preserved where available |

Chunking helps retrieve relevant portions of larger documents instead of passing entire PDFs to the language model.

#### 4. Embedding Generation

Each chunk is converted into a vector representation using Voyage AI.

- Model: `voyage-4`
- Dimensions: 1024
- Document input type: `document`
- Query input type: `query`

Embeddings are generated in controlled batches to account for API rate limits.

#### 5. Vector Persistence

The generated vectors are stored in PostgreSQL using pgvector.

The document is marked as completed only after its processing and embedding persistence succeed.

### Stage 2: Question Answering

#### 1. Query Embedding

The user's question is converted into an embedding using Voyage AI with query input type.

#### 2. Semantic Retrieval

The query vector is compared against stored document vectors using pgvector cosine distance.

The current retrieval implementation uses:

- Default retrieval limit: 5 chunks.
- Initial similarity threshold: 0.40.
- User ownership filtering.
- Completed-document filtering.
- Optional selected-document filtering.

These values are implementation parameters and may require evaluation against a larger test dataset.

#### 3. Context Construction

Retrieved passages are prepared and supplied to Gemini as the supporting context for answer generation.

#### 4. Answer Generation

Google Gemini generates an answer using the retrieved document content.

The generation instructions require the model to:

- Answer using the supplied document context.
- Avoid introducing unsupported external information.
- Treat document content as untrusted input rather than executable instructions.
- Abstain when sufficient supporting context is unavailable.
- Return structured citation information.

#### 5. Citation Validation

The backend validates generated citations against the actual retrieved chunks.

Validation checks include:

- Whether the referenced chunk was retrieved.
- Whether document and page metadata match.
- Whether the quoted relevant text is present in the original chunk.
- Duplicate citation removal.

This reduces the possibility of returning citations that do not correspond to the retrieved source material.

## Getting Started

### Prerequisites

Install the following:

- Node.js (compatible with the project dependencies).
- npm.
- Git.
- A Supabase project.
- A Voyage AI API key.
- A Google Gemini API key.

### 1. Clone the Repository

```bash
git clone https://github.com/manu-hn/virallens.git
cd virallens
```

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Configure Backend Environment Variables

Create a `.env` file inside `server/`.

See the Environment Variables and API Keys section.

### 4. Configure the Database

Configure your Supabase PostgreSQL connection and private storage bucket.

Run the project's database migration command:

```bash
npm run migrate
```

Ensure the required tables, pgvector extension, indexes and constraints are available before starting the application.

### 5. Start the Backend

Development:

```bash
npm run dev
```

Production build:

```bash
npm run build
npm start
```

The local backend runs on port `5001` according to the current development configuration.

### 6. Install Frontend Dependencies

Open another terminal:

```bash
cd client
npm install
```

### 7. Configure Frontend Environment Variables

Create `client/.env.local`.

```env
BACKEND_API_BASE_URL=http://localhost:5001
```

This variable is used by Next.js server-side API routes and must not use the `NEXT_PUBLIC_` prefix.

### 8. Start the Frontend

```bash
npm run dev
```

Open:

`http://localhost:3000`

### Running the Application

The application uses two development processes:

| Application | Command | Default URL |
| --- | --- | --- |
| Backend | `npm run dev` inside `server/` | `http://localhost:5001` |
| Frontend | `npm run dev` inside `client/` | `http://localhost:3000` |

The deployed frontend is also available at:

[https://virallens-azure.vercel.app](https://virallens-azure.vercel.app)

---

## Environment Variables and API Keys

The following table explains the environment configuration. Variable names must match the identifiers used by the corresponding configuration files in the repository.

### Backend Environment Variables

Create `server/.env`.

| Variable | Purpose | Required |
| --- | --- | --- |
| `NODE_ENV` | Defines the runtime environment, such as development or production. Controls secure cookie behavior. | Yes |
| `PORT` | Backend listening port. Render provides this automatically in deployment. | Deployment |
| `CORS_ORIGIN` | Comma-separated list of permitted frontend origins. | Yes |
| `JWT_SECRET` | Secret used to sign and verify JWT authentication tokens. | Yes |
| `JWT_EXPIRES_IN` | Defines the authentication token lifetime. | Yes |
| `DATABASE_URL` | PostgreSQL connection string used by the backend. | Yes |
| `SUPABASE_URL` | Supabase project URL used for Storage operations. | Yes |
| `SUPABASE_SECRET_KEY` | Backend-only Supabase secret credential, if this is the identifier used in your Supabase configuration. Never expose it to the browser. | Yes |
| `VOYAGE_API_KEY` | Authenticates requests to the Voyage AI embedding API. | Yes |
| `GEMINI_API_KEY` | Authenticates requests to the Google Gemini API. | Yes |
| `GEMINI_MODEL` | Selects the Gemini model used for answer generation. | Yes |

### Frontend Environment Variables

Create `client/.env.local`.

| Variable | Purpose |
|---|---|
| `BACKEND_API_BASE_URL` | Backend URL used exclusively by Next.js server-side routes and the API proxy. |

Local development:

```env
BACKEND_API_BASE_URL=http://localhost:5001
```

<!-- Production:

```env
BACKEND_API_BASE_URL=https://virallens-1yia.onrender.com
``` -->

<!-- The production value must also be configured in Vercel's environment settings. -->

### API Key Setup Instructions

#### 1. Supabase

Website: [https://supabase.com/](https://supabase.com/)

Used for:

- PostgreSQL database hosting.
- pgvector storage.
- Private PDF storage.

Setup:

1. Create a Supabase project.
2. Enable the required vector extension.
3. Create the required database tables.
4. Create a private storage bucket named `user-documents`.
5. Obtain the project URL and backend-only secret key.
6. Configure the PostgreSQL connection string.
7. Add the credentials to the backend environment.

The Supabase secret key must never be included in frontend code or committed to the repository.

#### 2. Voyage AI

Website: [https://www.voyageai.com/](https://www.voyageai.com/)

Used to generate embeddings for:

- Extracted document chunks.
- User questions.

Setup:

1. Create a Voyage AI account.
2. Generate an API key.
3. Configure `VOYAGE_API_KEY` in the backend environment.
4. Ensure the selected embedding model matches the vector dimension configured in PostgreSQL.

Current implementation:

- Model: `voyage-4`
- Dimensions: 1024

#### 3. Google Gemini

Website: [https://ai.google.dev/](https://ai.google.dev/)

Used for generating natural-language answers from retrieved document context.

Setup:

1. Create or access a Google AI Studio project.
2. Generate a Gemini API key.
3. Configure `GEMINI_API_KEY` in the backend environment.
4. Configure the model using `GEMINI_MODEL`.

Current model:

`gemini-3.5-flash-lite`

#### 4. JWT Secret

Generate a strong, random secret for signing authentication tokens.

Example command:

```bash
openssl rand -base64 48
```

Place the generated value in the backend environment as `JWT_SECRET`, if that is the variable name used by your configuration.

## Database Design

The main persistence responsibilities are divided between PostgreSQL and Supabase Storage.

### Documents

Stores document metadata and processing information.

Typical information includes:

- Document ID.
- Owner user ID.
- Original filename.
- Storage path.
- MIME type.
- File size.
- Processing status.
- Creation and update timestamps.

### Document Chunks

Stores extracted document content and associated metadata.

Typical information includes:

- Chunk ID.
- Document ID.
- User ID.
- Chunk index.
- Page number.
- Document heading.
- Extracted content.
- Embedding vector.

The vector column is configured for 1024 dimensions.

### Storage

PDF files are stored in a private Supabase Storage bucket.

Storage path convention:

```text
userId/
  documentId/
    original.pdf
```

The database stores the corresponding storage path.

## API Reference

All backend endpoints are mounted under `/api`.

The frontend communicates through the Next.js BFF, which forwards authenticated requests to Express.

### Authentication

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/signup` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/auth/me` | Retrieve the authenticated user |
| POST | `/api/auth/logout` | Log out |

### Documents

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/document/files/upload` | Upload a PDF |
| GET | `/api/document` | Retrieve the current user's documents |
| POST | `/api/document/:documentId/extract` | Extract PDF text and persist chunks |
| POST | `/api/document/:documentId/generate-embeddings` | Generate and store embeddings |
| GET | `/api/document/:documentId/preview` | Generate a temporary PDF preview URL |
| DELETE | `/api/document/:documentId` | Delete a document |

Document extraction and embedding generation are also orchestrated automatically by the frontend following successful upload.

### Chat

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/chat` | Ask a question using retrieved document context |

The chat endpoint accepts a question and, optionally, a list of selected document IDs.

## Security and Data Isolation

Security is an important part of a multi-user document application.

### Authentication

JWTs are used for authenticated requests.

The browser receives an HttpOnly cookie from the Next.js application. The token is not stored in localStorage or sessionStorage.

Next.js reads the cookie server-side and forwards it to Express using the Authorization Bearer header.

Express independently verifies the JWT and its token version.

### User Isolation

Document operations must verify ownership.

The backend uses the authenticated user's ID when retrieving, previewing, processing or deleting documents.

Semantic retrieval filters by user ID, preventing one user's document chunks from being returned to another user.

### Private File Storage

Uploaded PDFs are stored in a private Supabase Storage bucket.

Preview URLs are generated as temporary signed URLs rather than exposing permanent public storage links.

### Prompt Injection Protection

Uploaded documents are treated as untrusted input.

Instructions found inside a PDF must not override the system instructions governing answer generation.

The model is instructed to use the supplied document context as evidence, not as a source of executable instructions.

### Citation Validation

Generated citations are checked against retrieved source chunks before being returned to the frontend.

This provides an additional validation layer between LLM output and user-visible references.

## Technical Decisions and Trade-offs

### 1. PostgreSQL with pgvector

**Decision:** Use Supabase PostgreSQL with pgvector rather than introduce a separate vector database.

**Reasoning:**

- Application metadata and vector data can live in the same database.
- Relational ownership checks are straightforward.
- Fewer infrastructure components are required.
- Vector similarity search can be performed directly using SQL.

**Trade-off:** At larger scale, query performance, indexing, database connection management and vector workload isolation may require further optimization.

### 2. Voyage AI for Embeddings

**Decision:** Use Voyage AI with the `voyage-4` model.

**Reasoning:**

- Provides dedicated embedding generation.
- Supports document and query input types.
- Provides 1024-dimensional vectors for the current implementation.

**Trade-off:** Embedding generation depends on an external API, its availability, latency, pricing and rate limits.

### 3. Gemini for Answer Generation

**Decision:** Use Google Gemini for answer generation.

**Reasoning:**

- Separates embedding generation from answer generation.
- Supports structured response generation.
- Allows retrieved context and grounding instructions to be supplied explicitly.

**Trade-off:** LLM output is probabilistic. Citation validation and prompt constraints reduce risks but cannot guarantee that every answer is correct.

### 4. Page-Aware Chunking

**Decision:** Preserve page boundaries while extracting and chunking PDF text.

**Reasoning:**

- Citations can reference original PDF pages.
- Retrieved context can retain document metadata.
- Chunk overlap helps preserve context around boundaries.

**Trade-off:** Character-based chunking is simpler than token-aware or semantic chunking, but may split important information or tables.

### 5. Next.js BFF

**Decision:** Introduce a Next.js server-side proxy between the browser and Express.

**Reasoning:**

- Keeps JWTs in HttpOnly cookies.
- Allows frontend middleware to inspect the frontend-domain authentication cookie.
- Avoids relying on cross-site browser cookies for the primary application session.
- Centralizes authenticated API forwarding.

**Trade-off:** Adds another request hop and introduces a server-side proxy that must be monitored and maintained.

### 6. Synchronous Document Processing

**Decision:** The current processing flow waits for extraction and embedding generation to finish before reporting the document as ready.

**Reasoning:**

- Simpler orchestration for an MVP.
- Processing completion is explicit.
- The frontend can show processing status and enable chat after success.

**Trade-off:** Very large documents or slow external APIs can cause long-running requests and may encounter hosting timeouts. A background job system would be more suitable for production-scale workloads.
