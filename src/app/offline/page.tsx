export default function OfflinePage() {
  return <main style={{minHeight:"100svh",display:"grid",placeItems:"center",padding:24,background:"#0b0d10",color:"#f3f5f7",fontFamily:"system-ui"}}>
    <section style={{maxWidth:360,textAlign:"center"}}><div style={{fontSize:12,letterSpacing:3,color:"#c5f36b",fontWeight:700}}>TETHER</div><h1 style={{fontSize:30,margin:"18px 0 8px"}}>You're offline.</h1><p style={{color:"#89929e",lineHeight:1.7}}>Your operator needs an internet connection to run tasks. Reconnect and reopen Tether to continue.</p></section>
  </main>;
}