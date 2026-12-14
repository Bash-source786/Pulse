import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";

const API_URL = process.env.EXPO_PUBLIC_TETHER_API_URL || "https://tether-web-production.up.railway.app";
type Message = { role: "user" | "assistant"; content: string };

export default function Home() {
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [sessionToken, setSessionToken] = useState("");
  const [task, setTask] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    SecureStore.getItemAsync("tether.session").then(token => {
      if (token) { setSessionToken(token); setAuthenticated(true); }
    });
  }, []);

  async function login() {
    setBusy(true); setError("");
    try {
      const response = await fetch(API_URL + "/api/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });
      if (!response.ok) throw new Error("Login was not accepted. Check the password and server connection.");
      const data = await response.json();
      if (typeof data.token !== "string") throw new Error("The server did not return a mobile session.");
      await SecureStore.setItemAsync("tether.session", data.token);
      setSessionToken(data.token); setAuthenticated(true); setPassword("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not sign in."); }
    finally { setBusy(false); }
  }

  async function send() {
    const clean = task.trim();
    if (!clean || busy) return;
    setMessages(current => [...current, { role: "user", content: clean }]);
    setTask(""); setBusy(true); setError("");
    try {
      const response = await fetch(API_URL + "/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + sessionToken },
        body: JSON.stringify({ task: clean, history: messages })
      });
      const data = await response.json();
      if (data.message) setMessages(current => [...current, { role: "assistant", content: data.message }]);
      else setError(data.error || data.message || "Tether could not complete that request.");
    } catch { setError("Could not reach Tether. Check your connection."); }
    finally { setBusy(false); }
  }

  async function signOut() {
    await SecureStore.deleteItemAsync("tether.session");
    setSessionToken(""); setAuthenticated(false); setMessages([]);
  }

  return <SafeAreaView style={s.safe}>
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={s.header}>
        <View style={s.logo}><Text style={s.logoText}>T</Text></View>
        <View><Text style={s.brand}>Tether</Text><Text style={s.sub}>YOUR PERSONAL OPERATOR</Text></View>
        <View style={s.spacer}/>
        {authenticated ? <Pressable onPress={signOut}><Text style={s.liveText}>SIGN OUT</Text></Pressable> : <View style={s.live}><View style={s.dot}/><Text style={s.liveText}>PRIVATE</Text></View>}
      </View>
      {!authenticated ? <View style={s.login}>
        <Text style={s.kicker}>WELCOME BACK</Text><Text style={s.title}>Your phone,{"\n"}with an operator.</Text>
        <Text style={s.muted}>Sign in to your private Tether workspace.</Text>
        <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Workspace password" placeholderTextColor="#66717d" style={s.input} onSubmitEditing={login}/>
        <Pressable onPress={login} disabled={busy || !password} style={s.button}>{busy ? <ActivityIndicator color="#10140b"/> : <Text style={s.buttonText}>Continue</Text>}</Pressable>
      </View> : <>
        <ScrollView style={s.scroll} contentContainerStyle={s.messages}>
          {messages.length === 0 && <View style={s.welcome}>
            <Text style={s.kicker}>TETHER INTELLIGENCE</Text><Text style={s.title}>What can I{"\n"}take care of?</Text>
            <Text style={s.muted}>Ask for help, research or a plan. Native phone capabilities will be added through platform permissions, not simulated.</Text>
          </View>}
          {messages.map((m, i) => <View key={i} style={[s.bubble, m.role === "user" ? s.userBubble : s.aiBubble]}>
            <Text style={s.bubbleLabel}>{m.role === "user" ? "YOU" : "TETHER"}</Text><Text style={s.bubbleText}>{m.content}</Text>
          </View>)}
          {busy && <ActivityIndicator color="#c5f36b" style={{alignSelf:"flex-start",margin:12}}/>}
        </ScrollView>
        <View style={s.composer}>
          <TextInput value={task} onChangeText={setTask} multiline placeholder="Tell Tether what you need…" placeholderTextColor="#66717d" style={s.task}/>
          <Pressable onPress={send} disabled={busy || !task.trim()} style={[s.send, (!task.trim() || busy) && s.disabled]}><Text style={s.sendText}>↑</Text></Pressable>
        </View>
      </>}
      {!!error && <Text style={s.error}>{error}</Text>}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#0b0d10"},flex:{flex:1},header:{height:72,paddingHorizontal:20,flexDirection:"row",alignItems:"center",gap:11,borderBottomWidth:1,borderBottomColor:"#222831"},logo:{width:36,height:36,borderRadius:11,backgroundColor:"#c5f36b",alignItems:"center",justifyContent:"center"},logoText:{fontSize:19,fontWeight:"900",color:"#10140b"},brand:{fontSize:17,fontWeight:"800",color:"#f3f5f7"},sub:{fontSize:8,letterSpacing:1.5,color:"#89929e",marginTop:3},spacer:{flex:1},live:{flexDirection:"row",alignItems:"center",gap:6},dot:{width:6,height:6,borderRadius:3,backgroundColor:"#c5f36b"},liveText:{fontSize:9,color:"#aab4be",letterSpacing:1},login:{padding:26,marginTop:65},kicker:{fontSize:10,letterSpacing:1.8,color:"#c5f36b",fontWeight:"700"},title:{fontSize:38,lineHeight:44,fontWeight:"800",color:"#f3f5f7",letterSpacing:-1.4,marginTop:14},muted:{fontSize:14,lineHeight:22,color:"#89929e",marginTop:15},input:{marginTop:30,borderWidth:1,borderColor:"#343d47",borderRadius:12,padding:16,color:"#fff",fontSize:15},button:{marginTop:13,backgroundColor:"#c5f36b",borderRadius:11,padding:16,alignItems:"center"},buttonText:{fontWeight:"800",color:"#10140b"},scroll:{flex:1},messages:{padding:18,gap:12,flexGrow:1},welcome:{paddingTop:58,paddingBottom:30},bubble:{maxWidth:"90%",padding:15,borderRadius:15},userBubble:{alignSelf:"flex-end",backgroundColor:"#26311d"},aiBubble:{alignSelf:"flex-start",backgroundColor:"#151a20",borderWidth:1,borderColor:"#252d36"},bubbleLabel:{fontSize:9,letterSpacing:1.5,color:"#c5f36b",fontWeight:"800",marginBottom:8},bubbleText:{fontSize:14,lineHeight:22,color:"#edf0f2"},composer:{margin:14,padding:9,paddingLeft:15,backgroundColor:"#151a20",borderColor:"#303943",borderWidth:1,borderRadius:15,flexDirection:"row",alignItems:"flex-end",gap:8},task:{flex:1,minHeight:42,maxHeight:110,color:"#f3f5f7",fontSize:14,paddingTop:10},send:{width:38,height:38,borderRadius:11,backgroundColor:"#c5f36b",alignItems:"center",justifyContent:"center"},sendText:{fontSize:23,fontWeight:"700",color:"#10140b"},disabled:{opacity:.4},error:{color:"#efaa86",fontSize:12,paddingHorizontal:20,paddingBottom:10}
});
