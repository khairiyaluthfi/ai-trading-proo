// AI Trading Pro MT5 Candle Bridge
// Attach to an XAUUSD chart. Sends the last CLOSED candle on each new bar.
#property strict
input string InpEndpoint = "https://YOUR-DOMAIN/api/candles";
input string InpApiToken = "REPLACE_WITH_API_TOKEN";
input string InpSymbol = ""; // blank = chart symbol
input ENUM_TIMEFRAMES InpTimeframe = PERIOD_M5;
input int InpTimeoutMs = 5000;

datetime lastBarTime = 0;

string TfToString(ENUM_TIMEFRAMES tf)
{
   switch(tf)
   {
      case PERIOD_M1: return "M1";
      case PERIOD_M5: return "M5";
      case PERIOD_M15: return "M15";
      case PERIOD_M30: return "M30";
      case PERIOD_H1: return "H1";
      case PERIOD_H4: return "H4";
      case PERIOD_D1: return "D1";
      default: return EnumToString(tf);
   }
}

int OnInit()
{
   Print("AI Trading Pro bridge aktif. Tambahkan domain ke Tools > Options > Expert Advisors > Allow WebRequest.");
   return INIT_SUCCEEDED;
}

void OnTick()
{
   string sym = (InpSymbol == "" ? _Symbol : InpSymbol);
   MqlRates rates[];
   ArraySetAsSeries(rates, true);
   if(CopyRates(sym, InpTimeframe, 0, 2, rates) != 2) return;

   // rates[0] is current forming candle; rates[1] is the completed candle.
   if(rates[0].time == lastBarTime) return;
   lastBarTime = rates[0].time;

   string stamp = TimeToString(rates[1].time, TIME_DATE|TIME_SECONDS);
   StringReplace(stamp, ".", "-");
   string payload = StringFormat(
      "{\"symbol\":\"%s\",\"timeframe\":\"%s\",\"time\":\"%s\",\"open\":%.10f,\"high\":%.10f,\"low\":%.10f,\"close\":%.10f,\"volume\":%I64d}",
      sym, TfToString(InpTimeframe), stamp,
      rates[1].open, rates[1].high, rates[1].low, rates[1].close, rates[1].tick_volume
   );

   char data[], result[];
   StringToCharArray(payload, data, 0, WHOLE_ARRAY, CP_UTF8);
   ArrayResize(data, ArraySize(data)-1); // remove terminal null
   string headers = "Content-Type: application/json\r\nx-api-token: " + InpApiToken + "\r\n";
   string responseHeaders;
   ResetLastError();
   int status = WebRequest("POST", InpEndpoint, headers, InpTimeoutMs, data, result, responseHeaders);
   if(status == -1)
      Print("AI Trading Pro WebRequest gagal. Error=", GetLastError(), ". Periksa URL, HTTPS, dan Allow WebRequest.");
   else
      Print("AI Trading Pro bridge HTTP ", status, ": ", CharArrayToString(result));
}
