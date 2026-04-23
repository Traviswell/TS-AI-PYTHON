# TS-AI-PYTHON

A TypeScript AI chat application with a Next.js frontend and FastAPI backend.

## Architecture

```
├── backend/           # FastAPI Python backend
│   ├── main.py       # API endpoints
│   ├── requirements.txt
│   └── .env.example
├── frontend/          # Next.js TypeScript frontend
│   ├── app/          # Next.js App Router pages
│   ├── components/   # React components
│   ├── lib/          # Utility functions
│   └── ...
├── docker-compose.yml
└── README.md
```

## Prerequisites

- Python 3.9+
- Node.js 18+
- OpenAI API key

## Quick Start

### Backend

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment and install dependencies:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. Copy the example environment file and add your API key:
   ```bash
   cp .env.example .env
   ```

4. Start the backend server:
   ```bash
   python main.py
   # or
   uvicorn main:app --reload
   ```

The API will be available at `http://localhost:8000`

### Frontend

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Copy the example environment file:
   ```bash
   cp .env.local.example .env.local
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

The app will be available at `http://localhost:3000`

## Docker Compose

For easy local development, you can use Docker Compose:

```bash
docker-compose up
```

This will start both the backend and frontend services.

## API Endpoints

### GET /
Health check endpoint.

### POST /chat
Send a chat message and receive an AI response.

**Request:**
```json
{
  "messages": [
    { "role": "user", "content": "Hello!" }
  ]
}
```

**Response:**
```json
{
  "content": "Hello! How can I help you today?"
}
```

### POST /chat/stream
Stream chat responses (SSE).

## Environment Variables

### Backend (`backend/.env`)
- `OPENAI_API_KEY` - Your OpenAI API key (required)
- `OPENAI_MODEL` - Model to use (default: gpt-3.5-turbo)

### Frontend (`frontend/.env.local`)
- `NEXT_PUBLIC_API_URL` - Backend API URL (default: http://localhost:8000)

## Tech Stack

- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend:** FastAPI, Python 3.9+, OpenAI SDK
- **AI:** OpenAI GPT models
