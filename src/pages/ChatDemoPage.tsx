/**
 * MaaCare AI Chat Demo Page
 * Lets ASHA workers experience the AI chatbot from a mother's perspective.
 * Uses the maacare-chat Edge Function backed by Gemini 2.5 Flash.
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  Send, Loader2, Heart, Info, Trash2, MessageSquare,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/db/supabase';
import type { ChatMessage } from '@/types/types';

// Demo mother for testing (Meena Devi)
const DEMO_MOTHER_ID = 'b1000000-0000-0000-0000-000000000003';

const QUICK_PROMPTS = [
  "I'm feeling very sad today and can't stop crying",
  "My baby is not sleeping and I'm exhausted",
  "I have chest pain and fever since yesterday",
  "I feel hopeless and like a burden",
  "What foods should I eat during pregnancy?",
  "मुझे बहुत उदासी हो रही है",
];

export default function ChatDemoPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: 'Namaste! 🙏 I am MaaCare, your maternal health companion. I am here to support you during your pregnancy and postpartum journey. How are you feeling today? / मैं MaaCare हूँ, आपकी मातृ स्वास्थ्य सहायक। आज आप कैसा महसूस कर रही हैं?',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || sending) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setSending(true);

    // Add typing indicator
    const typingMsg: ChatMessage = { role: 'assistant', content: '...typing', timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, typingMsg]);

    try {
      const { data, error } = await supabase.functions.invoke('maacare-chat', {
        body: {
          message: text.trim(),
          motherId: DEMO_MOTHER_ID,
          conversationHistory: messages.filter(m => m.content !== '...typing').map(m => ({
            role: m.role,
            content: m.content,
          })),
        },
      });

      // Remove typing indicator
      setMessages(prev => prev.filter(m => m.content !== '...typing'));

      if (error) {
        const errText = await error?.context?.text?.();
        const parsed = errText ? JSON.parse(errText) : null;
        throw new Error(parsed?.error || 'Failed to get response');
      }

      const aiMsg: ChatMessage = {
        role: 'assistant',
        content: data?.reply || 'I am here to help. Please try again.',
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      setMessages(prev => prev.filter(m => m.content !== '...typing'));
      const errorMsg: ChatMessage = {
        role: 'assistant',
        content: 'I am sorry, I could not connect right now. Please try again in a moment.',
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputText);
  };

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: 'Namaste! 🙏 I am MaaCare. How are you feeling today?',
      timestamp: new Date().toISOString(),
    }]);
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground text-balance flex items-center gap-2">
          <MessageSquare size={22} className="text-primary" />
          MaaCare AI Chat Demo
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Experience the WhatsApp AI chatbot from a mother's perspective
        </p>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 p-3 rounded-lg bg-secondary border border-border">
        <Info size={16} className="text-primary shrink-0 mt-0.5" />
        <div className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Demo Mode:</span> This simulates the WhatsApp conversation. Messages are stored for patient <strong>Meena Devi</strong>.
          In production, mothers interact via WhatsApp. PPD risk analysis runs automatically.
        </div>
      </div>

      {/* Chat window */}
      <Card className="border border-border">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <Heart size={14} className="text-primary-foreground" fill="white" />
              </div>
              <div>
                <p className="font-semibold">MaaCare AI</p>
                <p className="text-xs font-normal text-muted-foreground">Maternal Health Assistant · Always available</p>
              </div>
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearChat}
              className="h-8 text-xs text-muted-foreground"
            >
              <Trash2 size={12} className="mr-1" />
              Clear
            </Button>
          </div>
        </CardHeader>

        {/* Messages */}
        <CardContent className="p-0">
          <div className="h-[420px] overflow-y-auto p-4 space-y-3">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'assistant' ? 'justify-start' : 'justify-end'}`}>
                {msg.content === '...typing' ? (
                  <div className="flex items-center gap-1.5 px-4 py-3 rounded-2xl rounded-tl-sm bg-muted">
                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground dot-bounce-1" />
                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground dot-bounce-2" />
                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground dot-bounce-3" />
                  </div>
                ) : (
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                      msg.role === 'assistant'
                        ? 'bg-muted text-foreground rounded-tl-sm'
                        : 'bg-primary text-primary-foreground rounded-tr-sm'
                    }`}
                  >
                    <p className="text-sm leading-relaxed text-pretty">{msg.content}</p>
                    {msg.timestamp && (
                      <p className={`text-xs mt-1 ${msg.role === 'assistant' ? 'text-muted-foreground' : 'text-primary-foreground/70'}`}>
                        {new Date(msg.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </CardContent>

        {/* Input area */}
        <div className="border-t border-border p-3">
          {/* Quick prompts */}
          <div className="flex gap-1.5 flex-wrap mb-3">
            {QUICK_PROMPTS.slice(0, 3).map((prompt, i) => (
              <button
                key={i}
                onClick={() => sendMessage(prompt)}
                disabled={sending}
                className="text-xs px-2.5 py-1 rounded-full border border-border text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors disabled:opacity-50"
              >
                {prompt.length > 30 ? prompt.slice(0, 30) + '…' : prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type a message (English या हिंदी में)…"
              className="flex-1 text-sm"
              disabled={sending}
            />
            <Button type="submit" disabled={sending || !inputText.trim()} size="icon" className="shrink-0">
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </Button>
          </form>
        </div>
      </Card>

      {/* More quick prompts */}
      <Card className="border border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-muted-foreground">More Sample Messages</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.slice(3).map((prompt, i) => (
            <Button
              key={i}
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => sendMessage(prompt)}
              disabled={sending}
            >
              {prompt}
            </Button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
