const $ = id => document.getElementById(id);
const tf = $("tf"), tokenInput = $("token");
tokenInput.value = localStorage.getItem("atp_token") || "";
$("save").onclick = () => { localStorage.setItem("atp_token", tokenInput.value.trim()); alert("Token disimpan di browser ini."); };
$("refresh").onclick = load;
tf.onchange = load;
function fmt(v){return v == null ? "—" : Number(v).toFixed(2);}
async function load(){
  try{
    const health = await fetch("/api/health").then(r=>r.json());
    $("connection").textContent = health.ok ? "Server aktif" : "Server offline";
    $("feed-count").textContent = `${health.feeds} feed aktif`;
    const data = await fetch(`/api/signal?symbol=XAUUSD&timeframe=${tf.value}`).then(r=>r.json());
    if(data.status === "WAITING_FOR_DATA"){
      $("signal-pill").textContent="MENUNGGU DATA"; $("signal-pill").className="pill neutral";
      $("signal-side").textContent="WAIT"; $("signal-note").textContent=data.message;
      $("candles").textContent=`${data.candles} / ${data.required}`;
      $("signal-time").textContent="Sinyal live belum tersedia.";
      return;
    }
    $("signal-pill").textContent=data.side; $("signal-pill").className="pill "+(data.side==="BUY"?"buy":data.side==="SELL"?"sell":"neutral");
    $("signal-side").textContent=data.side; $("signal-note").textContent=`Skor setup ${data.score}/100`;
    $("score").textContent=data.score;
    $("entry").textContent=fmt(data.entry); $("sl").textContent=fmt(data.stopLoss);
    $("tp1").textContent=fmt(data.takeProfits?.[0]); $("tp2").textContent=fmt(data.takeProfits?.[1]); $("tp3").textContent=fmt(data.takeProfits?.[2]);
    $("ema9").textContent=fmt(data.indicators.ema9); $("ema21").textContent=fmt(data.indicators.ema21);
    $("ema50").textContent=fmt(data.indicators.ema50); $("rsi").textContent=fmt(data.indicators.rsi14);
    $("atr").textContent=fmt(data.indicators.atr14); $("candles").textContent="≥ 60";
    $("reasons").innerHTML=(data.reasons||[]).map(x=>`<li>${x}</li>`).join("");
    $("signal-time").textContent=`Candle: ${data.candleTime} · Analisis: ${new Date(data.generatedAt).toLocaleString("id-ID")}`;
    $("disclaimer").textContent=data.disclaimer;
  }catch(e){$("connection").textContent="Server tidak terhubung";}
}
setInterval(load,15000); load();
if("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(()=>{});
