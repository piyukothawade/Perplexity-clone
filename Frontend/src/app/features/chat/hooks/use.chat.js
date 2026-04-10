import { initializeSocketConnection } from "../service/chat.socket";
import { sendMessage, getChats, getMessages, deleteChat } from "../service/chat.api";
import {
    setChats,
    setCurrentChatId,
    setError,
    setLoading,
    createNewChat,
    addNewMessage,
    addMessages
} from "../chat.slice";
import { useDispatch } from "react-redux";

export const useChat = () => {

    const dispatch = useDispatch();

    // ✅ Helper: Validate Mongo ObjectId
    function isValidObjectId(id) {
        return /^[0-9a-fA-F]{24}$/.test(id);
    }

    // ✅ NEW CHAT (No fake ID)
    function handleCreateChat() {
        dispatch(setCurrentChatId(null)); // backend will create real chat
    }

    // ✅ SEND MESSAGE (Correct Flow)
    async function handleSendMessage({ message, chatId }) {
        dispatch(setLoading(true));

        try {
            const data = await sendMessage({
                message,
                chatId: chatId || null, // ✅ important
            });

            const { chat, aiMessage } = data;
            const finalChatId = chat._id;

            // ✅ Create chat ONLY when backend returns it
            if (!chatId) {
                dispatch(createNewChat({
                    chatId: finalChatId,
                    title: chat.title,
                }));
            }

            // ✅ Add user message
            dispatch(addNewMessage({
                chatId: finalChatId,
                content: message,
                role: "user",
            }));

            // ✅ Add AI message
            dispatch(addNewMessage({
                chatId: finalChatId,
                content: aiMessage.content,
                role: aiMessage.role,
            }));

            dispatch(setCurrentChatId(finalChatId));

        } catch (err) {
            console.error(err);
            dispatch(setError(err.message || "Something went wrong"));
        }

        dispatch(setLoading(false));
    }

    // ✅ GET ALL CHATS
    async function handleGetChats() {
        dispatch(setLoading(true));

        try {
            const data = await getChats();
            const { chats } = data;

            const formattedChats = chats.reduce((acc, chat) => {
                acc[chat._id] = {
                    id: chat._id,
                    title: chat.title,
                    messages: [],
                    lastUpdated: chat.updatedAt,
                };
                return acc;
            }, {});

            dispatch(setChats(formattedChats));

        } catch (err) {
            console.error(err);
            dispatch(setError(err.message || "Failed to fetch chats"));
        }

        dispatch(setLoading(false));
    }

    // ✅ OPEN CHAT (Safe)
    async function handleOpenChat(chatId, chats) {

        try {
            // ❌ Prevent invalid Mongo ID crash
            if (!isValidObjectId(chatId)) {
                dispatch(setCurrentChatId(chatId));
                return;
            }

            if (chats[chatId]?.messages.length === 0) {
                const data = await getMessages(chatId);
                const { messages } = data;

                const formattedMessages = messages.map(msg => ({
                    content: msg.content,
                    role: msg.role,
                }));

                dispatch(addMessages({
                    chatId,
                    messages: formattedMessages,
                }));
            }

            dispatch(setCurrentChatId(chatId));

        } catch (err) {
            console.error(err);
            dispatch(setError(err.message || "Failed to load messages"));
        }
    }

    // ✅ DELETE CHAT
    async function handleDeleteChat(chatId) {
        try {
            // ❌ Avoid backend call for invalid ID
            if (isValidObjectId(chatId)) {
                await deleteChat(chatId);
            }

            dispatch({
                type: "chat/deleteChat",
                payload: chatId,
            });

            dispatch(setCurrentChatId(null));

        } catch (err) {
            console.error(err);
            dispatch(setError(err.message || "Failed to delete chat"));
        }
    }

    return {
        initializeSocketConnection,
        handleSendMessage,
        handleGetChats,
        handleOpenChat,
        handleCreateChat,
        handleDeleteChat,
    };
};