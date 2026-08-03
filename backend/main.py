from typing import List, Dict, Set
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import json
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="E2EE Chat Relay API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ConnectionManager:
    def __init__(self):
        # room_id -> {user_id: WebSocket}
        self.rooms: Dict[str, Dict[str, WebSocket]] = {}

    async def connect(self, websocket: WebSocket, room_id: str, user_id: str):
        await websocket.accept()
        if room_id not in self.rooms:
            self.rooms[room_id] = {}
        self.rooms[room_id][user_id] = websocket
        logger.info(f"User {user_id} connected to room {room_id}")

    def disconnect(self, room_id: str, user_id: str):
        if room_id in self.rooms:
            if user_id in self.rooms[room_id]:
                del self.rooms[room_id][user_id]
                logger.info(f"User {user_id} disconnected from room {room_id}")
            if not self.rooms[room_id]:
                del self.rooms[room_id]

    async def send_to_user(self, message: dict, room_id: str, user_id: str):
        if room_id in self.rooms and user_id in self.rooms[room_id]:
            try:
                await self.rooms[room_id][user_id].send_json(message)
            except Exception as e:
                logger.error(f"Error sending message to {user_id}: {e}")
                self.disconnect(room_id, user_id)

    async def broadcast(self, message: dict, room_id: str, exclude_user: str = None):
        if room_id in self.rooms:
            target_id = message.get("target_id")
            if target_id:
                await self.send_to_user(message, room_id, target_id)
            else:
                disconnected_users = []
                for user_id, websocket in self.rooms[room_id].items():
                    if user_id != exclude_user:
                        try:
                            await websocket.send_json(message)
                        except Exception as e:
                            logger.error(f"Error sending message to {user_id}: {e}")
                            disconnected_users.append(user_id)
                
                for user_id in disconnected_users:
                    self.disconnect(room_id, user_id)

manager = ConnectionManager()

@app.get("/")
async def root():
    return {"status": "ok", "message": "E2EE Chat Relay is running"}

@app.websocket("/ws/{room_id}/{user_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str, user_id: str):
    await manager.connect(websocket, room_id, user_id)
    
    # Notify others that a new user joined and request their public keys
    # Also this user will broadcast their public key shortly after connecting
    try:
        while True:
            # Receive message from client
            data = await websocket.receive_text()
            message = json.loads(data)
            
            # The message should have a 'type' field: 'pubkey' or 'message'
            # We just relay it to others in the same room
            # We include the sender's user_id to ensure recipients know who it's from
            message["sender_id"] = user_id
            
            await manager.broadcast(message, room_id, exclude_user=user_id)
            
    except WebSocketDisconnect:
        manager.disconnect(room_id, user_id)
        # Notify others that user left
        await manager.broadcast({
            "type": "user_left",
            "sender_id": user_id
        }, room_id)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(room_id, user_id)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
