import {
  mediaDevices,
  RTCIceCandidate,
  RTCPeerConnection,
  RTCSessionDescription,
  RTCView,
} from "expo-webrtc";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
} from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import { Button, StyleSheet, Text, View } from "react-native";
import { db } from "../api/firebase";

export default function CallScreen() {
  const [localStream, setLocalStream] = useState<any>(null);
  const [remoteStream, setRemoteStream] = useState<any>(null);
  const [callId, setCallId] = useState<string>("");

  const pc = useRef<RTCPeerConnection | null>(null);

  const servers = {
    iceServers: [
      { urls: ["stun:stun.l.google.com:19302"] }, // free STUN server
    ],
  };

  // 📸 Start local camera
  const startLocalStream = async () => {
    const stream = await mediaDevices.getUserMedia({
      audio: true,
      video: true,
    });
    setLocalStream(stream);
  };

  // 📞 Create a new call
  const createCall = async () => {
    pc.current = new RTCPeerConnection(servers);

    // Push local stream tracks to peer connection
    localStream.getTracks().forEach((track: any) => {
      pc.current?.addTrack(track, localStream);
    });

    // When remote track arrives, set remote stream
    const remote = new MediaStream();
    pc.current.ontrack = (event) => {
      event.streams[0].getTracks().forEach((track) => {
        remote.addTrack(track);
      });
      setRemoteStream(remote);
    };

    // Create Firestore doc
    const callDoc = doc(collection(db, "calls"));
    const offerCandidates = collection(callDoc, "offerCandidates");
    const answerCandidates = collection(callDoc, "answerCandidates");

    setCallId(callDoc.id);

    // Listen for ICE candidates from caller
    pc.current.onicecandidate = async (event) => {
      if (event.candidate) {
        await addDoc(offerCandidates, event.candidate.toJSON());
      }
    };

    // Create offer
    const offerDescription = await pc.current.createOffer();
    await pc.current.setLocalDescription(offerDescription);

    const offer = {
      sdp: offerDescription.sdp,
      type: offerDescription.type,
    };

    await setDoc(callDoc, { offer });

    // Listen for remote answer
    onSnapshot(callDoc, (snapshot) => {
      const data = snapshot.data();
      if (!pc.current?.currentRemoteDescription && data?.answer) {
        const answerDesc = new RTCSessionDescription(data.answer);
        pc.current?.setRemoteDescription(answerDesc);
      }
    });

    // When callee adds ICE candidates
    onSnapshot(answerCandidates, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const candidate = new RTCIceCandidate(change.doc.data());
          pc.current?.addIceCandidate(candidate);
        }
      });
    });
  };

  // 📞 Join an existing call
  const joinCall = async () => {
    pc.current = new RTCPeerConnection(servers);

    localStream.getTracks().forEach((track: any) => {
      pc.current?.addTrack(track, localStream);
    });

    const remote = new MediaStream();
    pc.current.ontrack = (event) => {
      event.streams[0].getTracks().forEach((track) => {
        remote.addTrack(track);
      });
      setRemoteStream(remote);
    };

    const callDoc = doc(db, "calls", callId);
    const answerCandidates = collection(callDoc, "answerCandidates");
    const offerCandidates = collection(callDoc, "offerCandidates");

    pc.current.onicecandidate = async (event) => {
      if (event.candidate) {
        await addDoc(answerCandidates, event.candidate.toJSON());
      }
    };

    const callData = (await getDoc(callDoc)).data();

    const offerDescription = callData?.offer;
    await pc.current.setRemoteDescription(
      new RTCSessionDescription(offerDescription)
    );

    const answerDescription = await pc.current.createAnswer();
    await pc.current.setLocalDescription(answerDescription);

    const answer = {
      type: answerDescription.type,
      sdp: answerDescription.sdp,
    };

    await setDoc(callDoc, { answer }, { merge: true });

    // Listen for remote ICE candidates
    onSnapshot(offerCandidates, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const data = change.doc.data();
          pc.current?.addIceCandidate(new RTCIceCandidate(data));
        }
      });
    });
  };

  // 📴 Hang up
  const hangUp = async () => {
    pc.current?.close();
    pc.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setCallId("");
  };

  useEffect(() => {
    startLocalStream();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.videoContainer}>
        {localStream && (
          <RTCView
            streamURL={localStream.toURL()}
            style={styles.localVideo}
            objectFit="cover"
            mirror
          />
        )}
        {remoteStream && (
          <RTCView
            streamURL={remoteStream.toURL()}
            style={styles.remoteVideo}
            objectFit="cover"
          />
        )}
      </View>

      <Text style={styles.callIdLabel}>Call ID: {callId || "Not started"}</Text>

      <Button
        title="Create Call"
        onPress={createCall}
        disabled={!localStream}
      />
      <Button
        title="Join Call"
        onPress={joinCall}
        disabled={!localStream || !callId}
      />
      <Button title="Hang Up" color="red" onPress={hangUp} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000",
  },
  videoContainer: {
    flexDirection: "row",
    width: "100%",
    height: "80%",
    justifyContent: "space-between",
  },
  localVideo: { width: "45%", height: "100%", backgroundColor: "#333" },
  remoteVideo: { width: "45%", height: "100%", backgroundColor: "#333" },
  callIdLabel: { color: "#fff", marginVertical: 10 },
});
