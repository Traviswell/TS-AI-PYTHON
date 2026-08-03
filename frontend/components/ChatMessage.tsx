import React from 'react';

interface ChatMessageProps {
  role: 'user' | 'assistant';
  content: string;
  senderName?: string;
}

export default function ChatMessage({ role, content, senderName }: ChatMessageProps) {
  const isUser = role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] flex flex-col ${
          isUser ? 'items-end' : 'items-start'
        }`}
      >
        {senderName && (
          <span className="text-xs text-gray-500 mb-1 px-2">{senderName}</span>
        )}
        <div
          className={`px-4 py-2 rounded-2xl ${
            isUser
              ? 'bg-primary-600 text-white rounded-br-none'
              : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm'
          }`}
        >
          <p className="text-sm whitespace-pre-wrap break-words">{content}</p>
        </div>
      </div>
    </div>
  );
}
