"use client";

import { useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Image, Mic, Smile, StopCircle, Loader2 } from "lucide-react";
import EmojiPicker, { EmojiClickData, Theme } from "emoji-picker-react";
import { toast } from "sonner";
import RecordRTC from "recordrtc";

interface GroupMessageInputProps {
  groupId: string;
  onMessageSent: () => void;
}

export function GroupMessageInput({ groupId, onMessageSent }: GroupMessageInputProps) {
  const [message, setMessage] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<RecordRTC | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const supabase = createClient();

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    setMessage(prev => prev + emojiData.emoji);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error("الرجاء اختيار صورة");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("حجم الصورة يجب أن يكون أقل من 5 ميجابايت");
      return;
    }

    setIsUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("يجب تسجيل الدخول");

      // Upload to storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      const { error: uploadError, data } = await supabase.storage
        .from('group-chat-media')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('group-chat-media')
        .getPublicUrl(fileName);

      // Send message with image
      await sendMessage('', 'image', publicUrl, file.type, file.size);

      toast.success("تم إرسال الصورة بنجاح");
    } catch (error: any) {
      console.error('Error uploading image:', error);
      toast.error(error.message || "حدث خطأ أثناء رفع الصورة");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const recorder = new RecordRTC(stream, {
        type: 'audio',
        mimeType: 'audio/webm',
        recorderType: RecordRTC.StereoAudioRecorder,
      });

      recorder.startRecording();
      recorderRef.current = recorder;
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      toast.error("فشل الوصول إلى الميكروفون");
    }
  };

  const stopRecording = async () => {
    if (!recorderRef.current) return;

    setIsRecording(false);
    setIsUploading(true);

    recorderRef.current.stopRecording(async () => {
      try {
        const blob = recorderRef.current!.getBlob();

        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("يجب تسجيل الدخول");

        // Upload audio file
        const fileName = `${user.id}/${Date.now()}.webm`;
        const { error: uploadError } = await supabase.storage
          .from('group-chat-media')
          .upload(fileName, blob);

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('group-chat-media')
          .getPublicUrl(fileName);

        // Send message with audio
        await sendMessage('', 'audio', publicUrl, 'audio/webm', blob.size);

        toast.success("تم إرسال التسجيل الصوتي بنجاح");
      } catch (error: any) {
        console.error('Error uploading audio:', error);
        toast.error(error.message || "حدث خطأ أثناء رفع التسجيل");
      } finally {
        setIsUploading(false);
        recorderRef.current = null;
        streamRef.current = null;
      }
    });
  };

  const sendMessage = async (
    text: string = message,
    type: 'text' | 'image' | 'audio' = 'text',
    mediaUrl?: string,
    mediaType?: string,
    mediaSize?: number
  ) => {
    if (!text.trim() && !mediaUrl) return;

    setIsSending(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("يجب تسجيل الدخول");

      const { error } = await supabase
        .from('group_messages')
        .insert({
          group_id: groupId,
          user_id: user.id,
          message_text: text.trim() || null,
          message_type: type,
          media_url: mediaUrl || null,
          media_type: mediaType || null,
          media_size: mediaSize || null
        });

      if (error) throw error;

      // Update group's updated_at
      await supabase
        .from('group_conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', groupId);

      setMessage("");
      setShowEmojiPicker(false);
      onMessageSent();
    } catch (error: any) {
      console.error('Error sending message:', error);
      toast.error(error.message || "حدث خطأ أثناء إرسال الرسالة");
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="border-t border-slate-200 dark:border-gray-800 p-4 bg-white dark:bg-[#111111]">
      <form onSubmit={handleSubmit}>
        <div className="flex items-end gap-2">
          {/* Emoji Picker Button */}
          <div className="relative">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="border-slate-300 dark:border-gray-700 hover:bg-slate-100 dark:hover:bg-gray-800"
              disabled={isUploading || isSending}
            >
              <Smile className="w-5 h-5 text-slate-600 dark:text-gray-400" />
            </Button>
            {showEmojiPicker && (
              <div className="absolute bottom-full left-0 mb-2 z-50">
                <EmojiPicker
                  onEmojiClick={handleEmojiClick}
                  theme={Theme.AUTO}
                  searchDisabled
                  skinTonesDisabled
                  height={400}
                  width={350}
                />
              </div>
            )}
          </div>

          {/* Image Upload Button */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            className="border-slate-300 dark:border-gray-700 hover:bg-slate-100 dark:hover:bg-gray-800"
            disabled={isUploading || isSending || isRecording}
          >
            {isUploading ? (
              <Loader2 className="w-5 h-5 text-slate-600 dark:text-gray-400 animate-spin" />
            ) : (
              <Image className="w-5 h-5 text-slate-600 dark:text-gray-400" />
            )}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />

          {/* Audio Recording Button */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={isRecording ? stopRecording : startRecording}
            className={`border-slate-300 dark:border-gray-700 hover:bg-slate-100 dark:hover:bg-gray-800 ${isRecording ? 'bg-red-600 hover:bg-red-700 border-red-600' : ''}`}
            disabled={isUploading || isSending}
          >
            {isRecording ? (
              <StopCircle className="w-5 h-5 text-white" />
            ) : (
              <Mic className="w-5 h-5 text-slate-600 dark:text-gray-400" />
            )}
          </Button>

          {/* Message Input */}
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="اكتب رسالتك..."
            className="flex-1 min-h-[44px] max-h-32 resize-none bg-slate-50 dark:bg-[#1a1a1a] border-slate-300 dark:border-gray-800 text-slate-900 dark:text-white"
            disabled={isUploading || isSending || isRecording}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
          />

          {/* Send Button */}
          <Button
            type="submit"
            size="icon"
            disabled={(!message.trim() || isSending || isUploading || isRecording)}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          >
            {isSending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
