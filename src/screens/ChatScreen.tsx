import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { Button, FlatList, Text, TextInput, View } from "react-native";
import { db } from "../api/firebase";
import { sendMessage } from "../features/chat/messagesSlice";
import { useAppDispatch, useAppSelector } from "../hooks";

export default function ChatScreen() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const { user } = useAppSelector((s) => s.auth);
  const dispatch = useAppDispatch();

  const chatId = "global_chat"; // or user-specific chatId

  useEffect(() => {
    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("createdAt", "asc")
    );
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setMessages(list);
    });
    return () => unsub();
  }, []);

  const handleSend = () => {
    if (!input.trim()) return;
    dispatch(sendMessage({ chatId, senderId: user.uid, text: input }));
    setInput("");
  };

  return (
    <View style={{ flex: 1, padding: 10 }}>
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Text style={{ marginVertical: 5 }}>
            {item.senderId === user.uid ? "You: " : "Them: "}
            {item.text}
          </Text>
        )}
      />
      <TextInput
        placeholder="Type message..."
        value={input}
        onChangeText={setInput}
        style={{ borderWidth: 1, padding: 8, marginVertical: 5 }}
      />
      <Button title="Send" onPress={handleSend} />
    </View>
  );
}
