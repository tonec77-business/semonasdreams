"use client";
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback, useRef } from 'react';
import { Header } from '../components/header';
import { CloudBackground } from '../components/cloud-background';
import { HummingbirdBackground } from '../components/hummingbird-bg';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Loader2, Users, MessageCircle, User, Check, X, Send, ArrowLeft,
  UserPlus, Bell, Share2, BookOpen, Video, Crown, Search
} from 'lucide-react';

interface Friend {
  friendshipId: string;
  id: string;
  name: string;
  profileImageUrl: string | null;
  subscriptionPlan: string;
  since?: string;
}

interface Conversation {
  friendId: string;
  friendName: string;
  friendImage: string | null;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export function FriendsContent() {
  const { data: session, status: authStatus } = useSession() || {};
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'friends' | 'messages' | 'shared'>('friends');
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friend[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeChatFriend, setActiveChatFriend] = useState<Friend | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sharedContent, setSharedContent] = useState<any[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const userId = (session?.user as { id?: string })?.id;

  useEffect(() => {
    if (authStatus === 'unauthenticated') router.replace('/login');
  }, [authStatus, router]);

  const fetchFriends = useCallback(async () => {
    try {
      const res = await fetch('/api/friends');
      if (res.ok) {
        const data = await res.json();
        setFriends(data.friends || []);
        setPendingRequests(data.pendingRequests || []);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }, []);

  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/messages');
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchShared = useCallback(async () => {
    try {
      const res = await fetch('/api/share');
      if (res.ok) {
        const data = await res.json();
        setSharedContent(data.sharedContent || []);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (authStatus === 'authenticated') {
      fetchFriends();
      fetchConversations();
      fetchShared();
    }
  }, [authStatus, fetchFriends, fetchConversations, fetchShared]);

  const handleFriendAction = async (friendshipId: string, action: 'accept' | 'reject') => {
    try {
      const res = await fetch('/api/friends', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendshipId, action }),
      });
      if (res.ok) {
        fetchFriends();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openChat = async (friend: Friend) => {
    setActiveChatFriend(friend);
    try {
      const res = await fetch(`/api/messages?friendId=${friend.id}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !activeChatFriend) return;
    setSending(true);
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiverId: activeChatFriend.id, content: newMessage.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(prev => [...prev, data.message]);
        setNewMessage('');
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    } catch (err) {
      console.error(err);
    }
    setSending(false);
  };

  if (authStatus === 'loading' || loading) {
    return <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-gold-400" /></div>;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      <CloudBackground variant="dark" />
      <HummingbirdBackground variant="dark" />
      <div className="relative z-10">
        <Header />
        <main className="max-w-5xl mx-auto px-4 py-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center justify-between mb-8">
              <h1 className="text-3xl font-bold text-white font-formal">Friends & <span className="text-gold-400">Messages</span></h1>
              {pendingRequests.length > 0 && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gold-500/20 text-gold-400 text-sm">
                  <Bell className="w-4 h-4" />
                  {pendingRequests.length} pending
                </div>
              )}
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6">
              {(['friends', 'messages', 'shared'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => { setTab(t); setActiveChatFriend(null); }}
                  className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${
                    tab === t ? 'bg-gold-500 text-black' : 'bg-white/5 text-platinum-400 hover:bg-white/10'
                  }`}
                >
                  {t === 'friends' && <Users className="w-4 h-4 inline mr-2" />}
                  {t === 'messages' && <MessageCircle className="w-4 h-4 inline mr-2" />}
                  {t === 'shared' && <Share2 className="w-4 h-4 inline mr-2" />}
                  {t}
                </button>
              ))}
            </div>

            {/* Friends Tab */}
            {tab === 'friends' && (
              <div className="space-y-6">
                {/* Pending Requests */}
                {pendingRequests.length > 0 && (
                  <div className="bg-gold-500/10 border border-gold-500/30 rounded-xl p-4">
                    <h3 className="text-sm font-semibold text-gold-400 mb-3">Friend Requests</h3>
                    <div className="space-y-2">
                      {pendingRequests.map((req) => (
                        <div key={req.friendshipId} className="flex items-center justify-between bg-black/30 rounded-lg p-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gold-500/20 overflow-hidden">
                              {req.profileImageUrl ? (
                                <Image src={req.profileImageUrl} alt="" width={40} height={40} className="object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center"><User className="w-5 h-5 text-gold-400" /></div>
                              )}
                            </div>
                            <span className="text-white font-medium">{req.name || 'Anonymous'}</span>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => handleFriendAction(req.friendshipId, 'accept')} className="p-2 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30">
                              <Check className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleFriendAction(req.friendshipId, 'reject')} className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Friends List */}
                {friends.length === 0 ? (
                  <div className="text-center py-16">
                    <Users className="w-16 h-16 text-platinum-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No Friends Yet</h3>
                    <p className="text-platinum-500 mb-4">Refer friends to the platform to connect!</p>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    {friends.map((friend) => (
                      <div key={friend.friendshipId} className="bg-[#111111] border border-white/5 rounded-xl p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full bg-gold-500/20 overflow-hidden">
                            {friend.profileImageUrl ? (
                              <Image src={friend.profileImageUrl} alt="" width={48} height={48} className="object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center"><User className="w-6 h-6 text-gold-400" /></div>
                            )}
                          </div>
                          <div>
                            <p className="text-white font-medium">{friend.name || 'Anonymous'}</p>
                            <p className="text-xs text-platinum-500 flex items-center gap-1">
                              <Crown className="w-3 h-3 text-gold-400" />
                              <span className="capitalize">{friend.subscriptionPlan}</span>
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => { setTab('messages'); openChat(friend); }} className="p-2 rounded-lg bg-white/5 text-platinum-400 hover:bg-white/10">
                            <MessageCircle className="w-5 h-5" />
                          </button>
                          <Link href={`/profile/${friend.id}`} className="p-2 rounded-lg bg-white/5 text-platinum-400 hover:bg-white/10">
                            <User className="w-5 h-5" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Messages Tab */}
            {tab === 'messages' && (
              <div className="grid md:grid-cols-[300px_1fr] gap-4 h-[600px]">
                {/* Conversations List */}
                <div className="bg-[#111111] border border-white/5 rounded-xl overflow-hidden">
                  <div className="p-3 border-b border-white/5">
                    <h3 className="text-sm font-semibold text-white">Conversations</h3>
                  </div>
                  <div className="overflow-y-auto max-h-[550px]">
                    {friends.map((friend) => {
                      const conv = conversations.find(c => c.friendId === friend.id);
                      return (
                        <button
                          key={friend.id}
                          onClick={() => openChat(friend)}
                          className={`w-full p-3 flex items-center gap-3 hover:bg-white/5 transition-all border-b border-white/5 ${
                            activeChatFriend?.id === friend.id ? 'bg-gold-500/10' : ''
                          }`}
                        >
                          <div className="w-10 h-10 rounded-full bg-gold-500/20 overflow-hidden flex-shrink-0">
                            {friend.profileImageUrl ? (
                              <Image src={friend.profileImageUrl} alt="" width={40} height={40} className="object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center"><User className="w-5 h-5 text-gold-400" /></div>
                            )}
                          </div>
                          <div className="flex-1 text-left min-w-0">
                            <p className="text-white font-medium text-sm truncate">{friend.name || 'Anonymous'}</p>
                            {conv && <p className="text-xs text-platinum-500 truncate">{conv.lastMessage}</p>}
                          </div>
                          {conv && conv.unreadCount > 0 && (
                            <span className="w-5 h-5 rounded-full bg-gold-500 text-black text-xs flex items-center justify-center font-semibold">
                              {conv.unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                    {friends.length === 0 && (
                      <p className="text-platinum-500 text-sm text-center py-8">No friends to message</p>
                    )}
                  </div>
                </div>

                {/* Chat Area */}
                <div className="bg-[#111111] border border-white/5 rounded-xl flex flex-col">
                  {activeChatFriend ? (
                    <>
                      {/* Chat Header */}
                      <div className="p-4 border-b border-white/5 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gold-500/20 overflow-hidden">
                          {activeChatFriend.profileImageUrl ? (
                            <Image src={activeChatFriend.profileImageUrl} alt="" width={40} height={40} className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center"><User className="w-5 h-5 text-gold-400" /></div>
                          )}
                        </div>
                        <span className="text-white font-medium">{activeChatFriend.name || 'Anonymous'}</span>
                      </div>

                      {/* Messages */}
                      <div className="flex-1 overflow-y-auto p-4 space-y-3">
                        {messages.map((msg) => (
                          <div key={msg.id} className={`flex ${msg.senderId === userId ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[70%] px-4 py-2 rounded-2xl ${
                              msg.senderId === userId
                                ? 'bg-gold-500 text-black rounded-br-sm'
                                : 'bg-white/10 text-white rounded-bl-sm'
                            }`}>
                              <p className="text-sm">{msg.content}</p>
                            </div>
                          </div>
                        ))}
                        <div ref={messagesEndRef} />
                      </div>

                      {/* Input */}
                      <div className="p-4 border-t border-white/5">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                            placeholder="Type a message..."
                            className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-platinum-600 focus:border-gold-400 outline-none"
                          />
                          <button
                            onClick={sendMessage}
                            disabled={sending || !newMessage.trim()}
                            className="px-4 rounded-xl bg-gold-500 text-black hover:bg-gold-400 disabled:opacity-50 transition-all"
                          >
                            {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-platinum-500">
                      <div className="text-center">
                        <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>Select a friend to start chatting</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Shared Tab */}
            {tab === 'shared' && (
              <div className="space-y-4">
                {sharedContent.length === 0 ? (
                  <div className="text-center py-16">
                    <Share2 className="w-16 h-16 text-platinum-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No Shared Content</h3>
                    <p className="text-platinum-500">Content shared by friends will appear here</p>
                  </div>
                ) : (
                  sharedContent.map((item) => (
                    <div key={item.id} className="bg-[#111111] border border-white/5 rounded-xl p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-8 h-8 rounded-full bg-gold-500/20 overflow-hidden">
                          {item.sharer?.profileImageUrl ? (
                            <Image src={item.sharer.profileImageUrl} alt="" width={32} height={32} className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center"><User className="w-4 h-4 text-gold-400" /></div>
                          )}
                        </div>
                        <span className="text-sm text-platinum-400">
                          <span className="text-white font-medium">{item.sharer?.name || 'Someone'}</span> shared a {item.contentType.replace('_', ' ')}
                        </span>
                      </div>
                      {item.contentDetails && (
                        <div className="bg-white/5 rounded-lg p-3">
                          <p className="text-white font-medium">{item.contentDetails.title}</p>
                          {item.message && <p className="text-sm text-platinum-400 mt-1">&quot;{item.message}&quot;</p>}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
