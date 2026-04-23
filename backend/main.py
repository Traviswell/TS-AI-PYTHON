import os
from typing import List, Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("OPENAI_API_KEY")
MODEL = os.getenv("OPENAI_MODEL", "gpt-3.5-turbo")


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not API_KEY:
        print("WARNING: OPENAI_API_KEY not set. Chat endpoint will not work.")
    yield


app = FastAPI(title="TS-AI-PYTHON API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: List[Message]


class ChatResponse(BaseModel):
    content: str


def get_openai_client() -> Optional[OpenAI]:
    if not API_KEY:
        return None
    return OpenAI(api_key=API_KEY)


@app.get("/")
async def root():
    return {"status": "ok", "message": "TS-AI-PYTHON API is running"}


@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    client = get_openai_client()
    if not client:
        raise HTTPException(
            status_code=500,
            detail="OpenAI client not configured. Set OPENAI_API_KEY environment variable."
        )

    try:
        response = client.chat.completions.create(
            model=MODEL,
            messages=[{"role": m.role, "content": m.content} for m in request.messages]
        )
        return ChatResponse(content=response.choices[0].message.content or "")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/chat/stream")
async def chat_stream(request: ChatRequest):
    client = get_openai_client()
    if not client:
        raise HTTPException(
            status_code=500,
            detail="OpenAI client not configured. Set OPENAI_API_KEY environment variable."
        )

    async def stream_generator():
        try:
            response = client.chat.completions.create(
                model=MODEL,
                messages=[{"role": m.role, "content": m.content} for m in request.messages],
                stream=True
            )
            for chunk in response:
                if chunk.choices[0].delta.content:
                    yield f"data: {chunk.choices[0].delta.content}\n\n"
            yield "data: [DONE]\n\n"
        except Exception as e:
            yield f"data: Error: {str(e)}\n\n"

    return StreamingResponse(stream_generator(), media_type="text/event-stream")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
