import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { runOnJS } from "react-native-worklets";

const { width } = Dimensions.get("window");

const initialMessages = [
  {
    id: "1",
    sender: "system",
    text: "Your session with Astrologer Vikram has started.",
    timestamp: 1734681480000,
    type: "event",
  },
  {
    id: "2",
    sender: "user",
    text: "Namaste. I am feeling very anxious about my current job. Can you look at my chart?",
    timestamp: 1734681600000,
    type: "text",
  },

  {
    id: "3",
    sender: "ai_astrologer",
    text: "Namaste! I am analyzing your birth details. Currently, you are running through Shani Mahadasha. This often brings pressure but builds resilience.",
    timestamp: 1734681660000,
    type: "ai",
    hasFeedback: true,
    feedbackType: "liked",
  },
  {
    id: "4",
    sender: "human_astrologer",
    text: "I see the same. Look at your 6th house; Saturn is transiting there. This is why you feel the workload is heavy.",
    timestamp: 1734681720000,
    type: "human",
  },
  {
    id: "5",
    sender: "user",
    text: "Is there any remedy for this? I find it hard to focus.",
    timestamp: 1734681780000,
    type: "text",
    replyTo: "4",
  },
  {
    id: "6",
    sender: "ai_astrologer",
    text: "I suggest chanting the Shani Mantra 108 times on Saturdays. Would you like the specific mantra text?",
    timestamp: 1734681840000,
    type: "ai",
    hasFeedback: false,
  },
];

export default function app() {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [endChat, setEndChat] = useState(false);
  const [replyTo, setReplyTo] = useState(null);

  const handleSend = () => {
    if (input.trim() === "") return;

    const newMsg = {
      id: Date.now().toString(),
      sender: "user",
      text: input,
      type: "text",
      replyTo: replyTo?.id,
    };

    setMessages((prev) => [...prev, newMsg]);
    setInput("");
    setReplyTo(null);
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerText}>MyNaksh Chat</Text>
          <Pressable onPress={() => setEndChat(true)}>
            <Text style={{ color: "red" }}>End Chat</Text>
          </Pressable>
        </View>
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <MessageBubble
              item={item}
              onReply={setReplyTo}
              setMessages={setMessages}
            />
          )}
        />

        {replyTo && (
          <View style={styles.replyBox}>
            <Text>Replying to: {replyTo.text}</Text>
            <Pressable onPress={() => setReplyTo(null)}>
              <Text style={{ color: "red" }}>Cancel</Text>
            </Pressable>
          </View>
        )}
        <View style={styles.inputRow}>
          <TextInput
            value={input}
            onChangeText={setInput}
            style={styles.input}
          />
          <Pressable onPress={handleSend}>
            <Text>Send</Text>
          </Pressable>
        </View>

        {endChat && <EndChatOverlay onClose={() => setEndChat(false)} />}
      </View>
    </GestureHandlerRootView>
  );
}

function MessageBubble({ item, onReply, setMessages }: any) {
  const translatex = useSharedValue(0);

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      if (e.translationX > 0) {
        translatex.value = e.translationX;
      }
    })
    .onEnd(() => {
      if (translatex.value > 80) {
        runOnJS(onReply)(item);
      }
      translatex.value = withSpring(0);
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: translatex.value }],
  }));

  const [showReactions, setShowReactions] = React.useState(false);
  const [reaction, setReaction] = React.useState(null);

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.bubble, style]}>
        <Pressable onLongPress={() => setShowReactions(true)}>
          <Text>{item.text}</Text>
        </Pressable>

        {reaction && <Text>{reaction}</Text>}

        {showReactions && (
          <View style={styles.reactions}>
            {["👍", "❤️", "😂", "😮", "😢", "👎"].map((e) => (
              <Pressable
                key={e}
                onPress={() => {
                  setReaction(e);
                  setShowReactions(false);
                }}
              >
                <Text style={{ fontSize: 20 }}>{e}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {item.type === "ai" && item.hasFeedback && (
          <Feedback setMessages={setMessages} item={item} />
        )}
      </Animated.View>
    </GestureDetector>
  );
}

function Feedback({ setMessages, item }: any) {
  const [dislike, setDislike] = React.useState(false);
  const [reason, setReason] = React.useState(null);

  return (
    <View>
      <View style={{ flexDirection: "row" }}>
        <Pressable onPress={() => setDislike(false)}>
          <Text>👍</Text>
        </Pressable>
      </View>
      {dislike && (
        <View style={styles.chips}>
          {["Not Relevant", "Inaccurate", "Too Generic"].map((c) => (
            <Pressable key={c} onPress={() => setReason(c)}>
              <Text style={styles.chip}>{c}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

function EndChatOverlay({ onClose }: any) {
  const [rating, setRating] = React.useState(0);

  return (
    <View style={styles.overlay}>
      <Text>Thank You</Text>
      <View style={{ flexDirection: "row" }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Pressable key={i} onPress={() => setRating(i)}>
            <Text
              style={{ fontSize: 30, color: i <= rating ? "gold" : "gray" }}
            >
              ★
            </Text>
          </Pressable>
        ))}
      </View>
      <Pressable
        onPress={() => {
          Alert.alert("Feedback Submitted");
          onClose();
        }}
      >
        <Text>Submit</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 14,
  },
  headerText: {
    fontSize: 18,
    fontWeight: "bold",
  },
  replyBox: {
    padding: 10,
    backgroundColor: "#f0f0f0",
  },
  bubble: {
    margin: 8,
    padding: 12,
    backgroundColor: "#e0e0e0",
    borderRadius: 10,
  },
  reactions: {
    flexDirection: "row",
    marginTop: 5,
    gap: 10,
  },
  inputRow: {
    flexDirection: "row",
    padding: 10,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    marginRight: 10,
    padding: 8,
  },
  chips: {
    flexDirection: "row",
    marginTop: 5,
    gap: 8,
  },
  chip: {
    padding: 10,
    backgroundColor: "#d0d0d0",
    borderRadius: 5,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
});
