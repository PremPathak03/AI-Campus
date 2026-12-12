import { useState, useEffect, useRef } from "react";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Send, Plus, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useConversations, useMessages, useCreateConversation, useSendMessage } from "@/hooks/useChat";
import ChatMessage from "@/components/chat/ChatMessage";
import { useToast } from "@/hooks/use-toast";

const Chat = () => {
  const [userId, setUserId] = useState<string | undefined>();
  const [currentConversationId, setCurrentConversationId] = useState<string | undefined>();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const { data: conversations } = useConversations(userId);
  const { data: messages } = useMessages(currentConversationId);
  const createConversation = useCreateConversation();
  const sendMessage = useSendMessage();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserId(user.id);
      }
    });
  }, []);

  useEffect(() => {
    if (conversations && conversations.length > 0 && !currentConversationId) {
      setCurrentConversationId(conversations[0].id);
    }
  }, [conversations, currentConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleNewConversation = async () => {
    if (!userId) {
      toast({
        title: "Authentication required",
        description: "Please log in to start a conversation",
        variant: "destructive",
      });
      return;
    }

    const conversation = await createConversation.mutateAsync({
      user_id: userId,
      title: "New Conversation",
    });

    setCurrentConversationId(conversation.id);
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !currentConversationId) return;

    const messageText = input;
    setInput("");

    try {
      await sendMessage.mutateAsync({
        conversationId: currentConversationId,
        message: messageText,
      });
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const suggestedQuestions = [
    "What are the library hours?",
    "Where is the canteen?",
    "How do I access university Wi-Fi?",
    "Where can I find computer labs?",
  ];

  return (
    <Layout>
      <div className="flex flex-col h-[calc(100vh-12rem)]">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Campus help</h1>
          <Button onClick={handleNewConversation} size="sm" disabled={!userId || createConversation.isPending}>
            <Plus className="h-4 w-4 mr-2" />
            New chat
          </Button>
        </div>

        <Card className="flex-1 mb-4 overflow-hidden flex flex-col">
          <div className="flex-1 overflow-auto">
            {!messages || messages.length === 0 ? (
              <div className="space-y-3 p-4 sm:p-6">
                <h2 className="font-semibold">Common questions</h2>
                <div className="grid max-w-2xl gap-2 md:grid-cols-2">
                  {suggestedQuestions.map((question) => (
                    <Button
                      key={question}
                      variant="outline"
                      className="h-auto justify-start whitespace-normal px-4 py-3 text-left"
                      disabled={!userId || createConversation.isPending}
                      onClick={() => {
                        if (!currentConversationId) {
                          handleNewConversation().then(() => {
                            setInput(question);
                          });
                        } else {
                          setInput(question);
                        }
                      }}
                    >
                      {question}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                {messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    role={message.role}
                    content={message.content}
                  />
                ))}
                {sendMessage.isPending && (
                  <div className="flex gap-3 p-4 bg-muted/50">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Loader2 className="h-5 w-5 animate-spin" />
                    </div>
                    <div className="flex-1" role="status">
                      <p className="text-sm font-medium">AI Campus Assistant</p>
                      <p className="text-sm text-muted-foreground">Preparing a response…</p>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </Card>

        <div className="flex gap-2">
          <Input
            aria-label="Campus question"
            placeholder={currentConversationId ? "Ask a campus question" : "Start a chat or choose a question"}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            disabled={sendMessage.isPending || !currentConversationId}
          />
          <Button
            size="icon"
            aria-label="Send question"
            onClick={handleSendMessage}
            disabled={!input.trim() || sendMessage.isPending || !currentConversationId}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Layout>
  );
};

export default Chat;
