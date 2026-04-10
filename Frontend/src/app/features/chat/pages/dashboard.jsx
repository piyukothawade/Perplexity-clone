import React, { useEffect, useState, useRef } from "react"
import ReactMarkdown from "react-markdown"
import { useSelector } from "react-redux"
import { useChat } from "../hooks/use.chat.js"
import remarkGfm from "remark-gfm"

// 🔵 Typing Loader
const TypingLoader = () => {
  return (
    <div className="flex items-center gap-1 px-2 py-1">
      <span className="w-2 h-2 bg-[#31b8c6] rounded-full animate-bounce [animation-delay:0ms]" />
      <span className="w-2 h-2 bg-[#31b8c6] rounded-full animate-bounce [animation-delay:150ms]" />
      <span className="w-2 h-2 bg-[#31b8c6] rounded-full animate-bounce [animation-delay:300ms]" />
    </div>
  )
}

const Dashboard = () => {
  const chat = useChat()

  const [chatInput, setChatInput] = useState("")
  const [isSending, setIsSending] = useState(false)

  const chats = useSelector((state) => state.chat.chats || {})
  const currentChatId = useSelector((state) => state.chat.currentChatId)
  const user = useSelector((state) => state.auth.user)

  const bottomRef = useRef(null)

  useEffect(() => {
    chat.initializeSocketConnection()
    chat.handleGetChats()
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [chats, currentChatId, isSending])

  const handleSubmitMessage = async (event) => {
    event.preventDefault()

    const trimmedMessage = chatInput.trim()
    if (!trimmedMessage) return

    setIsSending(true)

    const start = Date.now()

    try {
      await chat.handleSendMessage({
        message: trimmedMessage,
        chatId: currentChatId,
      })
    } catch (err) {
      console.error(err)
    }

    const elapsed = Date.now() - start
    if (elapsed < 500) {
      await new Promise((res) => setTimeout(res, 500 - elapsed))
    }

    setIsSending(false)
    setChatInput("")
  }

  const openChat = (chatId) => {
    chat.handleOpenChat(chatId, chats)
  }

  return (
    <main className="h-screen w-full bg-zinc-950 text-zinc-100 flex">
      
      {/* 🔹 Sidebar */}
      <aside className="hidden md:flex flex-col w-72 bg-zinc-900 p-4 border-r border-zinc-800">
        
        <h1 className="mb-4 text-3xl font-bold text-[#31b8c6]">
          Perplexity
        </h1>

        {/* ✅ New Chat */}
        <button
          onClick={chat.handleCreateChat}
          className="mb-4 px-4 py-2 rounded-lg bg-[#31b8c6] text-zinc-950 font-medium hover:bg-[#45c7d4]"
        >
          + New Chat
        </button>

        {/* 🔹 Chat List */}
        <div className="flex flex-col gap-2 overflow-y-auto scrollbar-hide">
          {Object.values(chats).map((chatItem, index) => (
            <div
              key={index}
              onClick={() => openChat(chatItem.id)}
              className="flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all duration-200 hover:bg-zinc-800 group"
            >
              <span className="truncate">
                {chatItem.title}
              </span>

              {/* ❌ Delete */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  chat.handleDeleteChat(chatItem.id)
                }}
                className="opacity-0 group-hover:opacity-100 text-red-400 text-xs ml-2"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {/* 🔹 User Profile */}
        <div className="mt-auto pt-4 border-t border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#31b8c6] flex items-center justify-center text-zinc-900 font-bold">
              {user?.name?.charAt(0) || "U"}
            </div>

            <div className="flex flex-col">
              <span className="text-sm font-medium">
                {user?.name || "User"}
              </span>
              <span className="text-xs text-zinc-400">
                {user?.email || "No email"}
              </span>
            </div>
          </div>
        </div>

      </aside>

      {/* 🔹 Chat Section */}
      <section className="relative flex flex-1 flex-col">

        {/* 🔹 Messages */}
        <div className="flex-1 overflow-y-auto pt-6 pb-32">
          <div className="mx-auto w-full max-w-3xl px-3 space-y-6">

            {!currentChatId && (
              <div className="text-center text-zinc-500 mt-20">
                Start a new conversation 🚀
              </div>
            )}

            {chats[currentChatId]?.messages?.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === "user"
                    ? "justify-end"
                    : "justify-start"
                } animate-fadeIn`}
              >
                <div
                  className={`rounded-2xl px-4 py-3 text-sm md:text-base max-w-[75%]
                  ${
                    message.role === "user"
                      ? "bg-[#31b8c6] text-zinc-950"
                      : "bg-zinc-900 text-zinc-200 border border-zinc-800"
                  }`}
                >
                  {message.role === "user" ? (
                    <p>{message.content}</p>
                  ) : (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {message.content}
                    </ReactMarkdown>
                  )}
                </div>
              </div>
            ))}

            {/* 🔥 Loader */}
            {isSending && (
              <div className="flex justify-start animate-fadeIn">
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-2">
                  <TypingLoader />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        {/* 🔹 Input */}
        <footer className="absolute bottom-0 w-full border-t border-zinc-800 bg-zinc-900">
          <div className="mx-auto max-w-3xl px-3 py-4">
            <form
              onSubmit={handleSubmitMessage}
              className="flex items-center gap-3 bg-zinc-950 rounded-2xl px-4 py-3 border border-zinc-800 focus-within:border-[#31b8c6]"
            >
              <input
                type="text"
                value={chatInput}
                disabled={isSending}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Message..."
                className="flex-1 bg-transparent outline-none text-zinc-100 placeholder:text-zinc-500"
              />

              <button
                type="submit"
                disabled={isSending || !chatInput.trim()}
                className="px-4 py-2 rounded-lg bg-[#31b8c6] text-zinc-950 font-medium transition hover:bg-[#45c7d4] active:scale-95 disabled:opacity-50"
              >
                {isSending ? "..." : "Send"}
              </button>
            </form>
          </div>
        </footer>

      </section>
    </main>
  )
}

export default Dashboard