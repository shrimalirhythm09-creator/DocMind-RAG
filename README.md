[README (1).md](https://github.com/user-attachments/files/35914772/README.1.md)
<div align="center">

<!-- Replace with your logo: put it at docs/assets/logo.png -->
<!-- <img src="docs/assets/logo.png" alt="DocMind logo" width="120" /> -->

# 🧠 DocMind

### Chat with your documents. Get answers you can trust.

**An AI-powered document assistant built on Retrieval-Augmented Generation (RAG).**
Upload a file, ask in plain language, and get answers with cited sources, streamed in real time.

<br/>

![Java](https://img.shields.io/badge/Java-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

![Status](https://img.shields.io/badge/status-actively_developed-brightgreen?style=flat-square)
![RAG](https://img.shields.io/badge/AI-RAG-8A2BE2?style=flat-square)
![pgvector](https://img.shields.io/badge/vector_search-pgvector-336791?style=flat-square)
![Auth](https://img.shields.io/badge/auth-JWT-black?style=flat-square&logo=jsonwebtokens)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-ff69b4?style=flat-square)

<br/>

[**Features**](#-features) •
[**How it works**](#-how-it-works) •
[**Quick start**](#-quick-start) •
[**Configuration**](#%EF%B8%8F-configuration) •
[**Troubleshooting**](#-troubleshooting) •
[**Contributing**](#-contributing)

</div>

<br/>

<!--
  📸 Add a screenshot or GIF demo here. It is the single biggest upgrade to any README.
  <p align="center"><img src="docs/assets/demo.gif" alt="DocMind demo" width="90%" /></p>
-->

---

## ✨ Features

<table>
  <tr>
    <td width="50%" valign="top">

### 📤 Document Upload
Upload supported documents straight from the web interface.

### ✂️ Smart Processing
Document text is extracted and split into chunks optimized for retrieval.

### 🔍 Semantic Vector Search
Find relevant content by meaning, not just keywords, powered by pgvector.

### 🤖 AI Question Answering
Ask about one selected document or across all your indexed documents.

    </td>
    <td width="50%" valign="top">

### 📚 Source Citations
See exactly which documents and excerpts support each answer.

### ⚡ Streaming Responses
Answers appear as they are generated. No waiting for the full reply.

### 💬 Conversation Interface
Start chats and review earlier messages in a clean chat UI.

### 🔐 Secure by Default
Application endpoints are protected with JWT-based authentication.

    </td>
  </tr>
</table>

> [!NOTE]
> Supported file types, upload limits, and available endpoints depend on your current backend configuration.

---

## 🧩 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **🖥️ Frontend** | React · TypeScript · Vite · Tailwind CSS · Zustand · Axios · React Router · React Markdown · Prism.js · Lucide React |
| **⚙️ Backend** | Java · Spring Boot · Spring Data JPA / Hibernate · Spring AI · Maven · JWT |
| **🗄️ Database** | PostgreSQL + pgvector (documents, chunks, vectors, conversations) |
| **🧠 AI** | OpenRouter for model access · configurable chat and embedding models |
| **🐳 Infrastructure** | Docker / Docker Compose |

---

## 🔬 How it works

### Architecture

```mermaid
flowchart LR
    U["👤 User"] --> F["⚛️ React + TypeScript<br/>Frontend"]
    F -- "HTTP / Streaming" --> B["🍃 Spring Boot<br/>Backend"]
    B -- "Chat + Embeddings" --> O["🌐 OpenRouter"]
    B -- "JPA / JDBC" --> D[("🐘 PostgreSQL<br/>+ pgvector")]
    D --- M["Document metadata"]
    D --- C["Chunks and vectors"]
    D --- H["Conversation data"]
```

### The RAG pipeline

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant FE as Frontend
    participant BE as Backend
    participant DB as pgvector
    participant AI as OpenRouter

    rect rgb(240, 248, 255)
    Note over User,AI: Ingestion
    User->>FE: Upload document
    FE->>BE: POST file
    BE->>BE: Extract text and split into chunks
    BE->>AI: Embed chunks
    AI-->>BE: Vectors
    BE->>DB: Store chunks, vectors and metadata
    end

    rect rgb(245, 255, 245)
    Note over User,AI: Question answering
    User->>FE: Ask a question
    FE->>BE: Question
    BE->>AI: Embed query
    BE->>DB: Similarity search
    DB-->>BE: Top relevant chunks
    BE->>AI: Question + retrieved context
    AI-->>BE: Streamed answer
    BE-->>FE: Answer + source citations
    FE-->>User: Rendered response
    end
```

<details>
<summary><b>📖 Step-by-step breakdown</b></summary>

<br/>

1. A user signs in and uploads a document.
2. The backend extracts the document's text.
3. The text is divided into smaller chunks.
4. The embedding model converts the chunks into vectors.
5. Vectors and document metadata are stored in PostgreSQL with pgvector.
6. When a question is asked, DocMind embeds the query and searches for relevant chunks.
7. The retrieved context is sent to the chat model to generate an answer.
8. The response is returned to the frontend along with available source citations.

</details>

---

## 🚀 Quick start

### Prerequisites

| Requirement | Notes |
| :--- | :--- |
| ☕ **Java** | A version compatible with the backend Maven configuration |
| 📦 **Maven** | Optional, the included Maven Wrapper works too |
| 🟢 **Node.js + npm** | For the frontend |
| 🐳 **Docker Desktop** | Runs PostgreSQL with pgvector |
| 🔑 **OpenRouter API key** | Get one from [openrouter.ai](https://openrouter.ai) |

### 1️⃣ Start the database

From the directory containing your `docker-compose.yml`:

```powershell
docker compose up -d
docker compose ps        # verify the container is running
```

### 2️⃣ Set your API key

> [!WARNING]
> Never commit API keys or other secrets to Git.

```powershell
$env:OPENROUTER_API_KEY="your-openrouter-api-key"
```

This applies to the current PowerShell session only. Set it again in any new terminal.

### 3️⃣ Start the backend

In the Spring Boot backend directory:

```powershell
# Maven Wrapper (Windows)
.\mvnw.cmd spring-boot:run

# or, with Maven installed
mvn spring-boot:run
```

The backend runs on the port set in `application.properties` (currently **`8083`**).

### 4️⃣ Start the frontend

In a new terminal, from the frontend directory:

```powershell
npm install
npm run dev
```

Open **http://localhost:3000** (or the URL Vite prints, if it picks a different port).

---

## 🎮 Using DocMind

| Step | Action |
| :---: | :--- |
| **1** | 🌐 Open the frontend in your browser |
| **2** | 🔐 Register or sign in |
| **3** | 📤 Upload a document from the Upload page |
| **4** | ⏳ Wait for processing and indexing to finish |
| **5** | 📁 Select a document in the sidebar, or choose the all-documents view |
| **6** | 💬 Open Chat and ask a question |
| **7** | 📚 Expand the sources below an answer to inspect citations |
| **8** | 🔍 Use Search to retrieve relevant document chunks directly |

---

## ⚙️ Configuration

<details>
<summary><b>🔧 Backend settings (application.properties / application.yml)</b></summary>

<br/>

Review and configure the following:

| Setting | Description |
| :--- | :--- |
| 🗄️ **PostgreSQL JDBC URL** | Must match your Docker Compose host port and database name |
| 👤 **Database credentials** | Username and password, matching Docker Compose |
| 🌐 **OpenRouter base URL** | Provider endpoint |
| 💬 **Chat model** | The model used to generate answers |
| 🧮 **Embedding model** | The model used to vectorize chunks and queries |
| 📐 **Embedding dimensions** | Must match the embedding model's output |
| ✂️ **RAG settings** | Chunking and retrieval parameters |
| 🔐 **JWT settings** | Secret and token configuration |
| 🔌 **Server port** | Currently `8083` |

> [!TIP]
> Use environment-variable placeholders instead of hardcoding secrets.

</details>

<details>
<summary><b>🐘 Database and pgvector</b></summary>

<br/>

DocMind uses PostgreSQL with the pgvector extension, configured to run in Docker. For a fresh database, make sure the extension is enabled:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

</details>

---

## 🗂️ Project structure

```text
DocMind/
├── 📁 docmind-backend/            # Spring Boot application
│   ├── 📁 src/
│   ├── 📄 pom.xml
│   └── ...
├── 📁 frontend/
│   └── 📁 docmind-frontend/       # React + TypeScript + Vite app
│       ├── 📁 src/
│       ├── 📄 package.json
│       └── ...
├── 🐳 docker-compose.yml          # PostgreSQL + pgvector
└── 📄 README.md
```

> [!NOTE]
> Your local folder names may differ. Keep these paths in sync with your repository.

---

## 🛡️ Security notes

- 🚫 Never commit `.env` files, API keys, database passwords, or JWT secrets.
- 📝 Keep `.env.example` limited to placeholder values.
- 🔑 Use a strong, private JWT signing secret.
- 🌍 Restrict CORS origins before deploying.
- 🔒 Use HTTPS and production-grade database credentials in production.
- 📎 Review file-upload validation and size limits before exposing the app publicly.

---

## 🩺 Troubleshooting

<details>
<summary><b>🗄️ Database connection fails</b></summary>

<br/>

- Confirm Docker Desktop is running.
- Check the container with `docker compose ps`.
- Verify the JDBC URL, host port, database name, username, and password.
- Confirm pgvector is available and the `vector` extension is enabled.

</details>

<details>
<summary><b>🌐 OpenRouter requests fail</b></summary>

<br/>

- Confirm `OPENROUTER_API_KEY` is set in the terminal running the backend.
- Verify the configured model identifiers and OpenRouter base URL.
- Check the backend logs for the provider's error response.

</details>

<details>
<summary><b>📐 Vector index creation fails</b></summary>

<br/>

- Check that the configured embedding dimensions match what the embedding model returns.
- Review the selected pgvector index type and its dimensionality limits.
- For local development, use an index configuration compatible with your embedding dimensions.

</details>

<details>
<summary><b>🔌 Frontend cannot reach the backend</b></summary>

<br/>

- Confirm the backend is running.
- Check the frontend API base URL and any dev proxy configuration.
- Verify the backend CORS configuration and authentication token handling.

</details>

---

## 🚧 Development status

DocMind is **actively developed**. Configuration, supported document formats, model choices, and features may evolve as work continues.

---

## 🤝 Contributing

Contributions, bug reports, and suggestions are welcome!

1. 🍴 **Fork** the repository
2. 🌿 **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. 🧪 **Make your changes** and test them locally
4. 📬 **Open a pull request** with a clear description of what changed

---

## 📄 License

No license has been specified yet. Unless a license is added to this repository, all rights remain with the copyright holder and reuse is not automatically granted.

<br/>

<div align="center">

**If DocMind helps you, consider giving it a ⭐**

Built with ☕ Java, ⚛️ React, and a lot of 🧠

<sub><a href="#-docmind">⬆ Back to top</a></sub>

</div>
