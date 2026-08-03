import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  generateKeyPair, 
  encryptMessage, 
  decryptMessage, 
  toBase64 
} from '../lib/crypto';
import nacl from 'tweetnacl';

export interface ChatMessage {
  id: string;
  sender_id: string;
  content: string;
  timestamp: Date;
  isMe: boolean;
}

export interface Participant {
  user_id: string;
  pubkey: string;
}

export const useE2EE = (room_id: string, user_id: string) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [participants, setParticipants] = useState<Record<string, string>>({}); // user_id -> pubkey
  const [isConnected, setIsConnected] = useState(false);
  
  const keyPairRef = useRef<nacl.BoxKeyPair | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const participantsRef = useRef<Record<string, string>>({});

  // Initialize keypair
  useEffect(() => {
    if (!keyPairRef.current) {
      keyPairRef.current = generateKeyPair();
      console.log('Keypair generated');
    }
  }, []);

  useEffect(() => {
    if (!room_id || !user_id || !keyPairRef.current) return;

    // Use internal IP/hostname if needed, but localhost is standard for dev
    const wsUrl = `ws://${window.location.hostname}:8000/ws/${room_id}/${user_id}`;
    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      console.log('Connected to relay server');
      setIsConnected(true);
      
      // Broadcast our public key to the room
      const myPubKey = toBase64(keyPairRef.current!.publicKey);
      socket.send(JSON.stringify({
        type: 'pubkey',
        pubkey: myPubKey
      }));
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const { type, sender_id } = data;

      if (type === 'pubkey') {
        console.log(`Received public key from ${sender_id}`);
        const newParticipants = {
          ...participantsRef.current,
          [sender_id]: data.pubkey
        };
        participantsRef.current = newParticipants;
        setParticipants(newParticipants);
        
        // Respond with our own public key
        const myPubKey = toBase64(keyPairRef.current!.publicKey);
        socket.send(JSON.stringify({
          type: 'pubkey_response',
          pubkey: myPubKey,
          target_id: sender_id
        }));
      } 
      else if (type === 'pubkey_response') {
        if (data.target_id === user_id) {
          const newParticipants = {
            ...participantsRef.current,
            [sender_id]: data.pubkey
          };
          participantsRef.current = newParticipants;
          setParticipants(newParticipants);
        }
      }
      else if (type === 'message') {
        const { nonce, ciphertext, target_id } = data;
        
        // Only decrypt if it was intended for us
        if (target_id !== user_id) return;

        const senderPubKey = participantsRef.current[sender_id];
        if (senderPubKey && keyPairRef.current) {
          const decrypted = decryptMessage(
            nonce, 
            ciphertext, 
            senderPubKey, 
            keyPairRef.current.secretKey
          );
          
          if (decrypted) {
            const newMsg: ChatMessage = {
              id: Math.random().toString(36).substring(7),
              sender_id,
              content: decrypted,
              timestamp: new Date(),
              isMe: false
            };
            setMessages(prev => [...prev, newMsg]);
          }
        }
      }
      else if (type === 'user_left') {
        const newParticipants = { ...participantsRef.current };
        delete newParticipants[sender_id];
        participantsRef.current = newParticipants;
        setParticipants(newParticipants);
      }
    };

    socket.onclose = () => {
      console.log('Disconnected from relay server');
      setIsConnected(false);
    };

    return () => {
      socket.close();
    };
  }, [room_id, user_id]); // participants removed from deps

  const sendMessage = useCallback((text: string) => {
    if (!socketRef.current || !keyPairRef.current) return;

    // Send the message to each participant
    Object.entries(participantsRef.current).forEach(([peer_id, peerPubKey]) => {
      const { nonce, ciphertext } = encryptMessage(
        text,
        peerPubKey,
        keyPairRef.current!.secretKey
      );

      socketRef.current?.send(JSON.stringify({
        type: 'message',
        target_id: peer_id,
        nonce,
        ciphertext
      }));
    });

    // Add to our own message list
    const myMsg: ChatMessage = {
      id: Math.random().toString(36).substring(7),
      sender_id: user_id,
      content: text,
      timestamp: new Date(),
      isMe: true
    };
    setMessages(prev => [...prev, myMsg]);
  }, [user_id]);

  return {
    messages,
    participants,
    isConnected,
    sendMessage
  };
};
