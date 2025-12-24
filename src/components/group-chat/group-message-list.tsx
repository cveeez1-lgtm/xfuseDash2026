"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { Play, Pause, Download } from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  user_id: string;
  message_text: string | null;
  message_type: 'text' | 'image' | 'audio' | 'file';
  media_url: string | null;
  media_type: string | null;
  created_at: string;
  user?: {
    email: string;
    user_metadata?: {
      full_name?: string;
    };
  };
}

interface GroupMessageListProps {
  groupId: string;
  refreshKey?: number;
}

export function GroupMessageList({ groupId, refreshKey }: GroupMessageListProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const supabase = createClient();

  useEffect(() => {
    loadMessages();
    getCurrentUser();

    // Subscribe to new messages
    const channel = supabase
      .channel(`group-messages-${groupId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'group_messages',
          filter: `group_id=eq.${groupId}`
        },
        () => {
          loadMessages();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [groupId, refreshKey]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  async function getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUserId(user?.id || null);
  }

  async function loadMessages() {
    try {
      // Get messages without join first
      const { data: messagesData, error } = await supabase
        .from('group_messages')
        .select('*')
        .eq('group_id', groupId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Get user details from users table
      if (messagesData && messagesData.length > 0) {
        const userIds = [...new Set(messagesData.map(m => m.user_id).filter(Boolean))];

        const { data: usersData } = await supabase
          .from('users')
          .select('uid, email, display_name')
          .in('uid', userIds);

        // Map users to messages
        const messagesWithUsers = messagesData.map(msg => ({
          ...msg,
          user: usersData?.find(u => u.uid === msg.user_id) ? {
            email: usersData.find(u => u.uid === msg.user_id)?.email,
            user_metadata: {
              full_name: usersData.find(u => u.uid === msg.user_id)?.display_name
            }
          } : undefined
        }));

        setMessages(messagesWithUsers);
      } else {
        setMessages([]);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const getUserName = (message: Message) => {
    if (!message.user) return "مستخدم";
    const metadata = message.user.user_metadata as any;
    return metadata?.full_name || message.user.email?.split('@')[0] || "مستخدم";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-500">جاري تحميل الرسائل...</div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-gray-500">
          <p>لا توجد رسائل بعد</p>
          <p className="text-sm mt-2">ابدأ المحادثة بإرسال رسالة</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {messages.map((message) => {
        const isCurrentUser = message.user_id === currentUserId;
        const userName = getUserName(message);

        return (
          <div
            key={message.id}
            className={cn(
              "flex",
              isCurrentUser ? "justify-end" : "justify-start"
            )}
          >
            <div
              className={cn(
                "max-w-[70%] rounded-lg p-3",
                isCurrentUser
                  ? "bg-gradient-to-r from-purple-600 to-pink-600"
                  : "bg-gray-800"
              )}
            >
              {!isCurrentUser && (
                <div className="text-xs font-semibold mb-1 text-purple-300">
                  {userName}
                </div>
              )}

              {/* Text Message */}
              {message.message_type === 'text' && message.message_text && (
                <div className="text-white whitespace-pre-wrap break-words">
                  {message.message_text}
                </div>
              )}

              {/* Image Message */}
              {message.message_type === 'image' && message.media_url && (
                <div className="space-y-2">
                  {message.message_text && (
                    <div className="text-white whitespace-pre-wrap break-words mb-2">
                      {message.message_text}
                    </div>
                  )}
                  <img
                    src={message.media_url}
                    alt="صورة"
                    className="rounded-lg max-w-full h-auto cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => window.open(message.media_url!, '_blank')}
                  />
                </div>
              )}

              {/* Audio Message */}
              {message.message_type === 'audio' && message.media_url && (
                <div className="space-y-2">
                  {message.message_text && (
                    <div className="text-white whitespace-pre-wrap break-words mb-2">
                      {message.message_text}
                    </div>
                  )}
                  <AudioPlayer url={message.media_url} />
                </div>
              )}

              <div className="text-xs mt-1 opacity-70 text-gray-200">
                {new Date(message.created_at).toLocaleTimeString('ar', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={messagesEndRef} />
    </div>
  );
}

// Audio Player Component
function AudioPlayer({ url }: { url: string }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const togglePlay = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleEnded = () => {
    setIsPlaying(false);
  };

  return (
    <div className="flex items-center gap-2 bg-black/20 rounded-lg p-2">
      <button
        onClick={togglePlay}
        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 text-white" />
        ) : (
          <Play className="w-4 h-4 text-white mr-0.5" />
        )}
      </button>
      <audio
        ref={audioRef}
        src={url}
        onEnded={handleEnded}
        className="hidden"
      />
      <div className="flex-1 text-sm text-white">
        تسجيل صوتي
      </div>
      <a
        href={url}
        download
        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
      >
        <Download className="w-4 h-4 text-white" />
      </a>
    </div>
  );
}
