import { createAsyncThunk, createSlice, nanoid } from "@reduxjs/toolkit";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../../api/firebase";

export const sendMessage = createAsyncThunk(
  "messages/send",
  async ({ chatId, senderId, text }: any) => {
    const message = {
      id: nanoid(),
      text,
      senderId,
      createdAt: Date.now(),
      status: "pending",
    };
    try {
      await addDoc(collection(db, "chats", chatId, "messages"), {
        text,
        senderId,
        createdAt: serverTimestamp(),
      });
      return { ...message, status: "sent" };
    } catch {
      return message;
    }
  }
);

const messagesSlice = createSlice({
  name: "messages",
  initialState: { items: [] as any[] },
  reducers: {
    addLocalMessage: (state, action) => {
      state.items.push(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder.addCase(sendMessage.fulfilled, (state, action) => {
      state.items.push(action.payload);
    });
  },
});

export const { addLocalMessage } = messagesSlice.actions;
export default messagesSlice.reducer;
