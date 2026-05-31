import { fetchYahooBatch, fetchYahooHistory, searchYahooSymbol } from "./api.js";
import { useState, useEffect, useCallback, useRef } from "react";

// ─── STOCK UNIVERSE ───────────────────────────────────────────────────────────
const STOCKS = {
  "AI 인프라": [
    { symbol: "NVDA", name: "NVIDIA Corp.",           desc: "GPU·AI 컴퓨팅" },
    { symbol: "AMD",  name: "Advanced Micro Devices", desc: "CPU·GPU" },
    { symbol: "INTC", name: "Intel Corp.",             desc: "반도체·AI 칩" },
    { symbol: "AVGO", name: "Broadcom Inc.",           desc: "AI 네트워킹 칩" },
    { symbol: "MRVL", name: "Marvell Technology",      desc: "데이터센터 반도체" },
    { symbol: "SMCI", name: "Super Micro Computer",    desc: "AI 서버" },
    { symbol: "DELL", name: "Dell Technologies",       desc: "AI 서버·인프라" },
    { symbol: "ARM",  name: "ARM Holdings (ADR)",      desc: "AI 칩 아키텍처" },
  ],
  "클라우드·플랫폼": [
    { symbol: "MSFT",  name: "Microsoft Corp.",  desc: "Azure·OpenAI" },
    { symbol: "GOOGL", name: "Alphabet Inc.",    desc: "Google Cloud·Gemini" },
    { symbol: "AMZN",  name: "Amazon.com Inc.", desc: "AWS·Bedrock" },
    { symbol: "META",  name: "Meta Platforms",  desc: "Llama·AI 광고" },
    { symbol: "ORCL",  name: "Oracle Corp.",    desc: "AI 클라우드 DB" },
    { symbol: "NBIS",  name: "Nebius Group",     desc: "AI 클라우드 인프라" },
    { symbol: "CRWV",  name: "CoreWeave Inc.",   desc: "GPU 클라우드 플랫폼" },
  ],
  "AI 소프트웨어": [
    { symbol: "CRM",  name: "Salesforce Inc.",       desc: "Einstein AI CRM" },
    { symbol: "NOW",  name: "ServiceNow Inc.",        desc: "AI 워크플로우" },
    { symbol: "SNOW", name: "Snowflake Inc.",         desc: "AI 데이터 플랫폼" },
    { symbol: "PLTR", name: "Palantir Technologies", desc: "AI 데이터 분석" },
    { symbol: "AI",   name: "C3.ai Inc.",            desc: "엔터프라이즈 AI" },
    { symbol: "PATH", name: "UiPath Inc.",           desc: "RPA·AI 자동화" },
  ],
  "AI 반도체·메모리": [
    { symbol: "MU",   name: "Micron Technology",      desc: "HBM·AI 메모리" },
    { symbol: "AMAT", name: "Applied Materials",      desc: "반도체 장비" },
    { symbol: "LRCX", name: "Lam Research",           desc: "반도체 식각 장비" },
    { symbol: "NVTS", name: "Navitas Semiconductor",  desc: "GaN 파워 반도체" },
    { symbol: "WOLF", name: "Wolfspeed Inc.",         desc: "SiC 반도체" },
    { symbol: "ONTO", name: "Onto Innovation",        desc: "반도체 계측 장비" },
    { symbol: "TSM",  name: "TSMC (ADR)",             desc: "파운드리·최첨단 공정" },
    { symbol: "SNDK", name: "Sandisk Corp.",          desc: "NAND 플래시 메모리" },
    { symbol: "WDC",  name: "Western Digital",        desc: "HDD·플래시 스토리지" },
    { symbol: "SOXL", name: "SOXL (3x Semi ETF)",    desc: "반도체 3배 레버리지 ETF" },
  ],
  "네트워킹": [
    { symbol: "CSCO", name: "Cisco Systems",    desc: "AI 네트워크 스위치" },
    { symbol: "ANET", name: "Arista Networks",  desc: "데이터센터 네트워킹" },
    { symbol: "JNPR", name: "Juniper Networks", desc: "AI 기반 네트워킹" },
    { symbol: "CIEN", name: "Ciena Corp.",      desc: "광 네트워크 장비" },
    { symbol: "INFN", name: "Infinera Corp.",   desc: "광전송 네트워크" },
  ],
  "광통신": [
    { symbol: "LITE", name: "Lumentum Holdings",       desc: "광학 컴포넌트" },
    { symbol: "IIVI", name: "Coherent Corp.",           desc: "광·레이저 솔루션" },
    { symbol: "AAOI", name: "Applied Optoelectronics", desc: "광트랜시버 모듈" },
    { symbol: "POET", name: "POET Technologies",       desc: "광전자 IC 플랫폼" },
    { symbol: "VIAV", name: "Viavi Solutions",         desc: "광 테스트·측정" },
  ],
  "전력·에너지": [
    { symbol: "GNRC", name: "Generac Holdings",     desc: "발전기·에너지 시스템" },
    { symbol: "POWL", name: "Powell Industries",    desc: "전력 배전 시스템" },
    { symbol: "ETN",  name: "Eaton Corp.",          desc: "전력 관리 솔루션" },
    { symbol: "VST",  name: "Vistra Corp.",         desc: "AI 데이터센터 전력" },
    { symbol: "CEG",  name: "Constellation Energy", desc: "원전·청정 전력" },
  ],
  "냉각·열관리": [
    { symbol: "VRT",   name: "Vertiv Holdings",  desc: "데이터센터 냉각" },
    { symbol: "CRDO",  name: "Credo Technology", desc: "고속 연결·열관리" },
    { symbol: "NVENT", name: "nVent Electric",   desc: "전열 관리 솔루션" },
  ],
  "자율주행·로봇": [
    { symbol: "TSLA", name: "Tesla Inc.",            desc: "FSD·옵티머스" },
    { symbol: "LAZR", name: "Luminar Technologies", desc: "라이다 센서" },
    { symbol: "RKLB", name: "Rocket Lab USA",       desc: "우주·AI 위성" },
    { symbol: "ACMR", name: "ACM Research",         desc: "반도체 세정 장비" },
  ],
};

// 지수/매크로 — ETF 대체 심볼 사용 (FMP 무료 티어 호환)
const MACRO_ITEMS = [
  { symbol: "QQQ",    name: "나스닥 100",    desc: "NASDAQ 100 ETF (QQQ)",       type: "index" },
  { symbol: "SPY",    name: "S&P 500",       desc: "S&P 500 ETF (SPY)",          type: "index" },
  { symbol: "DIA",    name: "다우존스",      desc: "Dow Jones ETF (DIA)",         type: "index" },
  { symbol: "IWM",    name: "러셀 2000",     desc: "Russell 2000 ETF (IWM)",      type: "index" },
  { symbol: "TLT",    name: "미국 20Y 국채", desc: "20+ Year Treasury ETF (TLT)", type: "bond" },
  { symbol: "IEF",    name: "미국 7-10Y 국채",desc: "7-10Y Treasury ETF (IEF)",  type: "bond" },
  { symbol: "USO",    name: "WTI 원유",      desc: "Oil ETF (USO)",               type: "commodity" },
  { symbol: "GLD",    name: "금",            desc: "Gold ETF (GLD)",              type: "commodity" },
  { symbol: "USDKRW", name: "원/달러 환율",  desc: "USD/KRW",                     type: "fx" },
  { symbol: "EURUSD", name: "유로/달러",     desc: "EUR/USD",                     type: "fx" },
  { symbol: "USDJPY", name: "달러/엔",       desc: "USD/JPY",                     type: "fx" },
  { symbol: "UUP",    name: "달러 인덱스",   desc: "US Dollar Index ETF (UUP)",   type: "fx" },
];

const MACRO_TYPE_COLOR = {
  index:     "#4fc3f7",
  futures:   "#00ff9d",
  bond:      "#ffd54f",
  commodity: "#ff8a65",
  fx:        "#ce93d8",
};

const CAT_META = {
  "AI 인프라":        { accent: "#00ff9d", icon: "⚡" },
  "클라우드·플랫폼":   { accent: "#4fc3f7", icon: "☁️" },
  "AI 소프트웨어":    { accent: "#ce93d8", icon: "🧠" },
  "AI 반도체·메모리": { accent: "#f48fb1", icon: "💾" },
  "네트워킹":         { accent: "#ffd54f", icon: "🌐" },
  "광통신":           { accent: "#80cbc4", icon: "🔬" },
  "전력·에너지":      { accent: "#ff8a65", icon: "🔋" },
  "냉각·열관리":      { accent: "#90caf9", icon: "❄️" },
  "자율주행·로봇":    { accent: "#ffb74d", icon: "🤖" },
};

// ─── STATIC FALLBACK DATA ─────────────────────────────────────────────────────
const MOCK_BASE = {
  NVDA:1050,AMD:162,INTC:31,AVGO:1740,MRVL:75,SMCI:38,DELL:145,ARM:135,
  MSFT:415,GOOGL:178,AMZN:195,META:520,ORCL:128,NBIS:38,CRWV:52,
  CRM:298,NOW:875,SNOW:148,PLTR:24,AI:32,PATH:14,
  MU:108,AMAT:210,LRCX:880,NVTS:4.5,WOLF:8,ONTO:195,TSM:185,SNDK:82,WDC:58,SOXL:32,
  CSCO:52,ANET:380,JNPR:38,CIEN:65,INFN:12,
  LITE:78,IIVI:55,AAOI:18,POET:4,VIAV:11,
  GNRC:145,POWL:220,ETN:310,VST:95,CEG:185,
  VRT:92,CRDO:28,NVENT:65,
  TSLA:175,LAZR:3.2,RKLB:21,ACMR:22,
};

const EARNINGS_DATES = {
  NVDA:"2026-05-28",AMD:"2026-04-29",INTC:"2026-04-24",AVGO:"2026-06-12",MRVL:"2026-05-29",SMCI:"2026-05-06",DELL:"2026-05-29",ARM:"2026-05-07",
  MSFT:"2026-04-30",GOOGL:"2026-04-29",AMZN:"2026-05-01",META:"2026-04-30",ORCL:"2026-06-10",NBIS:"2026-05-22",CRWV:"2026-05-20",
  CRM:"2026-05-28",NOW:"2026-04-23",SNOW:"2026-05-21",PLTR:"2026-05-05",AI:"2026-06-04",PATH:"2026-06-03",
  MU:"2026-06-25",AMAT:"2026-05-15",LRCX:"2026-04-23",NVTS:"2026-05-08",WOLF:"2026-05-07",ONTO:"2026-05-06",TSM:"2026-04-17",SNDK:"2026-05-01",WDC:"2026-05-01",
  CSCO:"2026-05-14",ANET:"2026-05-06",JNPR:"2026-04-28",CIEN:"2026-06-05",INFN:"2026-05-07",
  LITE:"2026-05-07",IIVI:"2026-05-08",AAOI:"2026-05-08",POET:"2026-06-01",VIAV:"2026-05-01",
  GNRC:"2026-05-07",POWL:"2026-06-05",ETN:"2026-04-29",VST:"2026-05-07",CEG:"2026-05-08",
  VRT:"2026-04-23",CRDO:"2026-05-19",NVENT:"2026-05-06",
  TSLA:"2026-04-22",LAZR:"2026-05-07",RKLB:"2026-05-12",ACMR:"2026-05-08",
};

const INST_OWNERSHIP = {
  NVDA:65,AMD:72,INTC:68,AVGO:81,MRVL:84,SMCI:57,DELL:74,ARM:62,
  MSFT:71,GOOGL:69,AMZN:58,META:78,ORCL:40,NBIS:52,CRWV:44,
  CRM:82,NOW:89,SNOW:71,PLTR:45,AI:62,PATH:74,
  MU:78,AMAT:84,LRCX:82,NVTS:55,WOLF:88,ONTO:91,TSM:79,SNDK:76,WDC:81,SOXL:30,
  CSCO:74,ANET:86,JNPR:85,CIEN:92,INFN:78,
  LITE:91,IIVI:88,AAOI:62,POET:38,VIAV:83,
  GNRC:80,POWL:76,ETN:78,VST:92,CEG:81,
  VRT:87,CRDO:68,NVENT:82,
  TSLA:44,LAZR:55,RKLB:58,ACMR:71,
};

const TOP_HOLDERS = {
  NVDA:["Vanguard","8.2%","BlackRock","7.1%","FMR LLC","4.8%"],
  AMD: ["Vanguard","9.1%","BlackRock","6.8%","State Street","4.2%"],
  MSFT:["Vanguard","8.9%","BlackRock","7.3%","State Street","4.1%"],
  GOOGL:["Vanguard","7.4%","BlackRock","6.2%","T. Rowe Price","3.8%"],
  AMZN:["Vanguard","7.1%","BlackRock","5.9%","State Street","3.4%"],
  META:["Vanguard","7.8%","BlackRock","6.4%","FMR LLC","4.1%"],
  TSLA:["Vanguard","7.2%","BlackRock","5.1%","State Street","3.8%"],
  MU:  ["Vanguard","10.1%","BlackRock","8.3%","State Street","4.6%"],
  NVTS:["Navitas Mgmt","12.0%","Vanguard","7.4%","ARK Invest","5.1%"],
  PLTR:["Vanguard","5.1%","BlackRock","4.2%","Karp (Insider)","3.9%"],
  ANET:["Vanguard","9.8%","BlackRock","7.6%","T. Rowe","5.2%"],
  VRT: ["Vanguard","10.2%","BlackRock","8.9%","State Street","4.7%"],
  TSM: ["Vanguard","3.1%","BlackRock","2.8%","Capital Group","2.2%"],
  DELL:["Vanguard","8.5%","BlackRock","6.9%","State Street","3.8%"],
  ARM: ["SoftBank","90.0%","Vanguard","1.2%","BlackRock","0.9%"],
};
const DEFAULT_HOLDERS = ["Vanguard","~8%","BlackRock","~6%","State Street","~4%"];
function getTopHolders(sym) { return TOP_HOLDERS[sym] || DEFAULT_HOLDERS; }

function getDaysUntilEarnings(sym) {
  const dateStr = EARNINGS_DATES[sym];
  if (!dateStr) return null;
  const diff = Math.ceil((new Date(dateStr) - new Date()) / 86400000);
  return { dateStr, diff };
}

// ─── API KEY STORE (runtime only) ────────────────────────────────────────────
let _fmpKey = "";
function setFmpKey(k) { _fmpKey = k.trim(); }
function getFmpKey()  { return _fmpKey; }

// ─── FMP API (primary realtime source) ───────────────────────────────────────
const FMP = "https://financialmodelingprep.com/api/v3";

async function fmpQuote(symbol) {
  if (!_fmpKey) return null;
  try {
    // Use batch endpoint even for single symbol - more reliable
    const r = await fetch(`${FMP}/quote/${encodeURIComponent(symbol)}?apikey=${_fmpKey}`, {
      signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) { console.warn("[FMP]", symbol, "HTTP", r.status); return null; }
    const data = await r.json();
    // Handle both array and object responses
    const q = Array.isArray(data) ? data[0] : data;
    if (!q || q["Error Message"] || !q.price) {
      console.warn("[FMP]", symbol, "no price:", JSON.stringify(q).slice(0,100));
      return null;
    }
    console.log("[FMP] ✅", symbol, q.price);
    return { current: q.price, change: q.change ?? 0, changePct: q.changesPercentage ?? 0, volume: q.volume ?? 0, realtime: true };
  } catch(e) { console.error("[FMP]", symbol, e.message); return null; }
}

async function fmpBatchQuote(symbols) {
  if (!_fmpKey || !symbols.length) return {};
  try {
    const r = await fetch(`${FMP}/quote/${symbols.map(encodeURIComponent).join(",")}?apikey=${_fmpKey}`, {
      signal: AbortSignal.timeout(12000)
    });
    if (!r.ok) return {};
    const data = await r.json();
    if (!Array.isArray(data)) return {};
    const out = {};
    data.forEach(q => {
      if (q?.symbol && q?.price && !q["Error Message"])
        out[q.symbol] = { price: q.price, change: q.change ?? 0, changePct: q.changesPercentage ?? 0, volume: q.volume ?? 0 };
    });
    console.log("[FMP] batch", Object.keys(out).length, "/", symbols.length);
    return out;
  } catch(e) { console.error("[FMP] batch:", e.message); return {}; }
}

// Macro uses batch quote for ETFs, fx endpoint for forex pairs
async function fmpMacroQuote(item) {
  if (!_fmpKey) return null;
  try {
    if (item.type === "fx" && !item.symbol.startsWith("UU")) {
      // forex pair via /api/v3/fx endpoint
      const r = await fetch(`${FMP}/fx/${item.symbol}?apikey=${_fmpKey}`, { signal: AbortSignal.timeout(6000) });
      if (!r.ok) return null;
      const data = await r.json();
      const q = Array.isArray(data) ? data[0] : data;
      if (!q) return null;
      const price = q.ask ?? q.bid ?? q.price ?? null;
      if (!price) return null;
      // forex change from Claude fallback since FMP fx endpoint doesn't give change
      return { current: price, change: 0, changePct: 0, volume: 0, realtime: true };
    } else {
      // ETF / stock-like — use standard quote endpoint
      const r = await fetch(`${FMP}/quote/${item.symbol}?apikey=${_fmpKey}`, { signal: AbortSignal.timeout(6000) });
      if (!r.ok) return null;
      const arr = await r.json();
      if (Array.isArray(arr) && arr[0]?.["Error Message"]) return null;
      const q = Array.isArray(arr) ? arr[0] : null;
      if (!q?.price) return null;
      return { current: q.price, change: q.change ?? 0, changePct: q.changesPercentage ?? 0, volume: q.volume ?? 0, realtime: true };
    }
  } catch { return null; }
}

async function fmpSearch(query) {
  // /search is paid-only on FMP — skip and use Claude instead
  return [];
}

async function fmpHistory(symbol, period) {
  if (!_fmpKey) return null;
  const now = new Date();
  const from = new Date(now);
  const periodMap = { d1: 1, w1: 7, m1: 30, m3: 90, y1: 365 };
  from.setDate(from.getDate() - (periodMap[period] || 30));
  const fromStr = from.toISOString().split("T")[0];
  const toStr   = now.toISOString().split("T")[0];
  try {
    const interval = period === "d1" ? "1min" : period === "w1" ? "30min" : "1day";
    const endpoint = (period === "d1" || period === "w1")
      ? `${FMP}/historical-chart/${interval}/${encodeURIComponent(symbol)}?from=${fromStr}&to=${toStr}&apikey=${_fmpKey}`
      : `${FMP}/historical-price-full/${encodeURIComponent(symbol)}?from=${fromStr}&to=${toStr}&apikey=${_fmpKey}`;
    const r = await fetch(endpoint, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) return null;
    const raw = await r.json();
    const list = Array.isArray(raw) ? raw : (raw.historical || []);
    if (!list.length) return null;
    const sorted = [...list].sort((a, b) => new Date(a.date) - new Date(b.date));
    return sorted.map(p => ({
      date:   period === "d1" ? p.date?.slice(11, 16) : p.date?.slice(0, 10),
      price:  parseFloat((p.close ?? p.price ?? 0).toFixed(4)),
      volume: p.volume ?? 0,
      value:  parseFloat(((p.close ?? p.price ?? 0) * (p.volume ?? 0)).toFixed(0)),
    })).filter(p => p.price > 0);
  } catch { return null; }
}

// ─── CLAUDE FALLBACK ─────────────────────────────────────────────────────────
function extractJSON(text) {
  if (!text) return null;
  const clean = text.replace(/```[\w]*\n?/g, "").replace(/```/g, "");
  const obj = clean.match(/\{[\s\S]+\}/);
  if (obj) { try { return JSON.parse(obj[0]); } catch {} }
  const arr = clean.match(/\[[\s\S]+\]/);
  if (arr) { try { return JSON.parse(arr[0]); } catch {} }
  return null;
}

// Base Claude call — no web_search (reliable, fast)
async function askClaude(prompt, maxTokens = 800) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: maxTokens,
      messages: [{ role: "user", content: prompt }]
    })
  });
  if (!r.ok) { const t = await r.text(); throw new Error(`HTTP ${r.status}: ${t.slice(0,80)}`); }
  const j = await r.json();
  if (j.type === "error") throw new Error(j.error?.message || "API error");
  return (j.content || []).filter(b => b.type === "text").map(b => b.text).join("");
}

// Symbol search — Claude knowledge (instant, no web_search)
async function claudeSearch(query) {
  try {
    const text = await askClaude(
      `US stock/ETF ticker symbols matching "${query}". Top 6 matches only.\n` +
      `Reply with ONLY a JSON array:\n[{"symbol":"AAPL","name":"Apple Inc.","exchange":"NASDAQ","type":"EQUITY"}]`
    );
    const d = extractJSON(text);
    return Array.isArray(d) ? d.slice(0, 6) : [];
  } catch(e) { console.error("claudeSearch:", e.message); return []; }
}

// Single quote — exact same pattern as fetchStockInsight (proven working)
async function claudeQuote(symbol, name, addLog) {
  const prompt = `What is the approximate stock price of ${symbol} (${name||symbol})? Reply ONLY with JSON: {"price":0.00,"change":0.00,"changePct":0.00,"volume":0}`;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 200, messages: [{ role: "user", content: prompt }] })
  });
  const json = await res.json();
  const text = json.content?.[0]?.text || "";
  addLog && addLog(`응답: ${text.slice(0, 80)}`);
  const d = extractJSON(text);
  if (d?.price > 0) return { current: d.price, change: d.change||0, changePct: d.changePct||0, volume: d.volume||0, realtime: false };
  return null;
}

// Batch quotes — Claude knowledge (approximate, but fast & reliable)
async function claudeBatchQuote(symbols) {
  if (!symbols.length) return {};
  const out = {};
  // Do groups of 20
  for (let i = 0; i < symbols.length; i += 20) {
    const grp = symbols.slice(i, i + 20);
    try {
      const text = await askClaude(
        `Approximate stock prices for: ${grp.join(", ")}.\n` +
        `Reply ONLY with JSON: {"NVDA":{"price":875,"change":12,"changePct":1.4,"volume":50000000},...}`
      , 2000);
      const d = extractJSON(text);
      if (d && typeof d === "object") Object.assign(out, d);
    } catch(e) { console.error("[claudeBatch]:", e.message); }
  }
  return out;
}

// ─── UNIFIED FETCH ────────────────────────────────────────────────────────────
async function fetchSearch(query) {
  try {
    const r = await searchYahooSymbol(query);
    if (r.length > 0) return r;
  } catch {}
  return claudeSearch(query);
}

async function fetchQuote(symbol, name) {
  const fmp = await fmpQuote(symbol);
  if (fmp) return fmp;
  return claudeQuote(symbol, name);
}

async function fetchBatch(symbols) {
  // Try Yahoo Finance first (real-time, works in deployed app)
  try {
    const r = await fetchYahooBatch(symbols);
    if (Object.keys(r).length > 0) return r;
  } catch {}
  // Fallback to Claude knowledge
  return claudeBatchQuote(symbols);
}

async function fetchHistory(symbol, period) {
  try {
    const r = await fetchYahooHistory(symbol, period);
    if (r && r.length > 0) return r;
  } catch {}
  return null;
}


// ─── CLAUDE INSIGHT & NEWS (unchanged) ───────────────────────────────────────
async function fetchStockInsight(symbol, name, changePct, instOwn, earningsInfo) {
  const eStr = earningsInfo ? (earningsInfo.diff < 0 ? `실적발표 ${Math.abs(earningsInfo.diff)}일 경과` : `실적발표 D-${earningsInfo.diff} (${earningsInfo.dateStr})`) : "실적발표일 미정";
  const prompt = `You are a concise Korean stock analyst. Stock: ${symbol} (${name}).
Context: ${changePct>0?"+":""}${changePct?.toFixed(2)}% today, institutional ownership ${instOwn}%, ${eStr}.
Respond ONLY in Korean with this exact JSON (no markdown):
{"summary":"AI/tech 포지셔닝 분석 2-3문장","catalyst":"주요 단기 촉매 1문장","risk":"주요 리스크 1문장","sentiment":"bullish|neutral|bearish"}`;
  const res = await fetch("https://api.anthropic.com/v1/messages", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1000, messages:[{role:"user",content:prompt}] }) });
  const json = await res.json();
  return extractJSON((json.content?.[0]?.text || ""));
}

async function fetchStockNews(symbol, name) {
  const prompt = `You are a financial news AI. Generate 4 realistic recent news items for ${symbol} (${name}) in Korean. Today is ${new Date().toISOString().slice(0,10)}.
Respond ONLY with raw JSON array (no markdown):
[{"title":"제목","summary":"1-2문장 요약","source":"Reuters","time":"2시간 전","sentiment":"positive|negative|neutral"}]`;
  const res = await fetch("https://api.anthropic.com/v1/messages", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1000, messages:[{role:"user",content:prompt}] }) });
  const json = await res.json();
  return extractJSON((json.content?.[0]?.text || "")) || [];
}


function mockSeries(base, days, volatility) {
  const pts = [];
  let price = base * (0.85 + Math.random() * 0.1);
  for (let i = days; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    price *= 1 + (Math.random() - 0.48) * volatility;
    if (price < 0.1) price = 0.1;
    const vol = Math.floor(base * 500000 * (0.5 + Math.random()));
    pts.push({ date: d.toISOString().split("T")[0], price: parseFloat(price.toFixed(2)), volume: vol, value: parseFloat((price * vol).toFixed(0)) });
  }
  return pts;
}
function mockIntraday(base) {
  const pts = [];
  let price = base * (0.98 + Math.random() * 0.02);
  for (let i = 0; i < 78; i++) {
    price *= 1 + (Math.random() - 0.49) * 0.004;
    if (price < 0.1) price = 0.1;
    const h = 9.5 + i * (6.5/78), hr = Math.floor(h), mn = Math.floor((h-hr)*60);
    const vol = Math.floor(base * 500000 / 78 * (0.5 + Math.random()));
    pts.push({ date: `${String(hr).padStart(2,"0")}:${String(mn).padStart(2,"0")}`, price: parseFloat(price.toFixed(2)), volume: vol, value: parseFloat((price * vol).toFixed(0)) });
  }
  return pts;
}
function mockPeriods(base) {
  return { d1: mockIntraday(base), w1: mockSeries(base,5,0.018), m1: mockSeries(base,22,0.022), m3: mockSeries(base,66,0.025), y1: mockSeries(base,252,0.028) };
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function fmt(n) {
  if (!n) return "$0";
  if (n >= 1e12) return `$${(n/1e12).toFixed(2)}T`;
  if (n >= 1e9)  return `$${(n/1e9).toFixed(2)}B`;
  if (n >= 1e6)  return `$${(n/1e6).toFixed(2)}M`;
  if (n >= 1e3)  return `$${(n/1e3).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}
function fmtVol(n) {
  if (n >= 1e9) return `${(n/1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n/1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n/1e3).toFixed(1)}K`;
  return `${n}`;
}
function fmtPrice(p, sym) {
  if (p == null || p === 0) return "-";
  if (sym === "USDKRW")  return `₩${p.toLocaleString("ko-KR",{maximumFractionDigits:2})}`;
  if (sym === "USDJPY")  return `¥${p.toFixed(2)}`;
  if (sym === "EURUSD")  return p.toFixed(4);
  if (p > 1000) return p.toLocaleString("en-US",{maximumFractionDigits:2});
  if (p > 10)   return p.toFixed(2);
  return p.toFixed(4);
}

// ─── MOCK FALLBACK GENERATORS ─────────────────────────────────────────────────
function MiniChart({ history, accent }) {
  if (!history?.length) return null;
  const prices = history.map(h=>h.price);
  const min=Math.min(...prices),max=Math.max(...prices),range=max-min||1;
  const W=110,H=38;
  const pts = prices.map((p,i)=>`${(i/(prices.length-1))*W},${H-((p-min)/range)*H}`).join(" ");
  const isUp = prices[prices.length-1]>=prices[0];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <polyline points={pts} fill="none" stroke={isUp?accent:"#ff5252"} strokeWidth="1.5" strokeLinejoin="round"/>
    </svg>
  );
}

// ─── EARNINGS BADGE ───────────────────────────────────────────────────────────
function EarningsBadge({ symbol }) {
  const info = getDaysUntilEarnings(symbol);
  if (!info) return null;
  const {diff,dateStr}=info;
  const label=diff<0?`실적 ${Math.abs(diff)}일전`:diff===0?"실적 오늘!":`D-${diff}`;
  const color=diff<0?"#546e7a":diff<=7?"#ff7043":diff<=30?"#ffd54f":"#546e7a";
  return <span title={dateStr} style={{fontSize:9,fontFamily:"'Space Mono',monospace",background:`${color}22`,border:`1px solid ${color}55`,color,borderRadius:4,padding:"2px 5px",letterSpacing:.5,whiteSpace:"nowrap"}}>{label}</span>;
}

// ─── REALTIME BADGE ───────────────────────────────────────────────────────────
function RTBadge({ live }) {
  return (
    <span style={{fontSize:8,fontFamily:"'Space Mono',monospace",background:live?"rgba(0,230,118,0.15)":"rgba(255,255,255,0.05)",border:`1px solid ${live?"rgba(0,230,118,0.4)":"rgba(255,255,255,0.1)"}`,color:live?"#00e676":"rgba(255,255,255,0.3)",borderRadius:4,padding:"1px 5px",letterSpacing:.5,display:"inline-flex",alignItems:"center",gap:3}}>
      {live&&<span style={{width:4,height:4,borderRadius:"50%",background:"#00e676",display:"inline-block",animation:"pulse 1.5s infinite"}}/>}
      {live?"LIVE":"SIM"}
    </span>
  );
}

// ─── SEARCH BOX ───────────────────────────────────────────────────────────────
const ALL_KNOWN = Object.values(STOCKS).flat().map(s => s.symbol);

function SearchBox({ onSelectExternal, onSearchChange, searchValue }) {
  const [query, setQuery]   = useState("");
  const [sugg, setSugg]     = useState([]);
  const [phase, setPhase]   = useState("idle");
  const [log, setLog]       = useState([]);   // debug log lines
  const [open, setOpen]     = useState(false);
  const debounceRef         = useRef(null);
  const boxRef              = useRef(null);

  const addLog = (msg) => setLog(prev => [...prev.slice(-4), msg]);

  // autocomplete
  const handleChange = (val) => {
    setQuery(val);
    onSearchChange(val);
    setLog([]);
    if (!val.trim()) { setPhase("idle"); return; }
    setPhase("idle"); // always ready to search
  };

  // fetch quote and add to external results
  const doSelect = async (symbol, name, exchange, type) => {
    setOpen(false); setSugg([]);
    const sym = symbol.toUpperCase().trim();
    setQuery(sym); onSearchChange(sym); setLog([]);

    if (ALL_KNOWN.includes(sym)) {
      addLog(`✅ ${sym} 목록에 있는 종목 — 카드 확인`);
      setPhase("done"); return;
    }

    setPhase("fetching-quote");

    // FMP is blocked by Claude.ai CSP → use Claude knowledge directly
    addLog(`Yahoo Finance 실시간 조회: ${sym}`);
    let result = null;
    try {
      const { fetchYahooQuote } = await import('./api.js');
      const yf = await fetchYahooQuote(sym);
      if (yf) {
        result = { current: yf.current, change: yf.change, changePct: yf.changePct, volume: yf.volume, realtime: true };
        addLog(`✅ 실시간: $${yf.current.toFixed(2)}`);
      }
    } catch(e) {}
    if (!result) {
      addLog(`Yahoo 실패 → Claude 추정값`);
      result = await claudeQuote(sym, name, addLog);
    }
    if (result) {
      addLog(`✅ $${result.current} (Claude 추정값)`);
      _addExternal(sym, name, exchange, type, result);
      setPhase("done");
    } else {
      addLog(`❌ "${sym}" 조회 실패`);
      addLog(`→ 정확한 미국 주식 티커인지 확인 (예: AAPL, TSLA, NVDA)`);
      setPhase("error");
    }
  };

  const _addExternal = (sym, name, exchange, type, rt) => {
    const mock = mockPeriods(rt.current);
    onSelectExternal(
      { symbol: sym, name: name || sym, desc: [exchange, type].filter(Boolean).join(" · "), category: "검색 결과" },
      { current: rt.current, change: rt.change, changePct: rt.changePct,
        volume: rt.volume, value: rt.volume * rt.current,
        history: mock.m1, periods: mock, instOwn: 0, realtime: true }
    );
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && query.trim()) doSelect(query.trim(), query.trim(), "", "EQUITY");
    if (e.key === "Escape") setOpen(false);
  };

  useEffect(() => {
    const h = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const typeColor = t => ({EQUITY:"#4fc3f7",ETF:"#00ff9d",INDEX:"#ffd54f",FUTURE:"#ff8a65",CURRENCY:"#80cbc4"}[t]||"#aaa");
  const isBusy = phase === "fetching-quote"; // only lock during actual quote fetch

  return (
    <div ref={boxRef} style={{ position:"relative", width:"100%" }}>
      {/* Input + button always side by side */}
      <div style={{ display:"flex", gap:8 }}>
        <input
          value={query}
          onChange={e => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => sugg.length && setOpen(true)}
          placeholder="티커 입력 (예: AAPL) → 조회 버튼"
          style={{ flex:1, minWidth:0, background:"rgba(255,255,255,0.07)", border:`1px solid ${phase==="error"?"#ff525288":phase==="done"?"#00e67644":"rgba(255,255,255,0.15)"}`, borderRadius:10, padding:"11px 14px", color:"#fff", fontSize:14, fontFamily:"'DM Sans',sans-serif", outline:"none" }}
        />
        <button
          onClick={() => query.trim() && doSelect(query.trim(), query.trim(), "", "EQUITY")}
          disabled={isBusy}
          style={{ flexShrink:0, background: isBusy?"rgba(255,255,255,0.04)":"rgba(79,195,247,0.18)", border:`1px solid ${isBusy?"rgba(255,255,255,0.08)":"rgba(79,195,247,0.5)"}`, color: isBusy?"rgba(255,255,255,0.3)":"#4fc3f7", borderRadius:10, padding:"11px 20px", cursor: isBusy?"not-allowed":"pointer", fontSize:14, fontFamily:"'Space Mono',monospace", fontWeight:700, whiteSpace:"nowrap" }}>
          {phase==="fetching-quote" ? "⏳" : "조회"}
        </button>
      </div>

      {/* Log / status */}
      {log.length > 0 && (
        <div style={{ marginTop:6, padding:"8px 12px", background:"rgba(0,0,0,0.4)", borderRadius:8, border:"1px solid rgba(255,255,255,0.07)" }}>
          {log.map((l, i) => (
            <div key={i} style={{ fontSize:10, fontFamily:"'Space Mono',monospace", color: l.startsWith("✅")?"#00e676":l.startsWith("❌")?"#ff5252":l.startsWith("⚠️")?"#ffd54f":"rgba(255,255,255,0.45)", lineHeight:1.8 }}>{l}</div>
          ))}
        </div>
      )}

      {/* Autocomplete dropdown */}
      {open && sugg.length > 0 && (
        <div style={{ position:"absolute", top:"calc(100% + 6px)", left:0, right:0, background:"#0f1219", border:"1px solid rgba(255,255,255,0.13)", borderRadius:12, overflow:"hidden", zIndex:300, boxShadow:"0 8px 32px rgba(0,0,0,0.8)" }}>
          {sugg.map((item, i) => {
            const isKnown = ALL_KNOWN.includes(item.symbol);
            const tc = typeColor(item.type);
            return (
              <div key={item.symbol} onMouseDown={() => doSelect(item.symbol, item.name, item.exchange, item.type)}
                style={{ padding:"11px 14px", cursor:"pointer", borderBottom: i<sugg.length-1?"1px solid rgba(255,255,255,0.05)":"none", display:"flex", alignItems:"center", justifyContent:"space-between", gap:10 }}
                onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.07)"}
                onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:2 }}>
                    <span style={{ fontFamily:"'Space Mono',monospace", color:"#fff", fontSize:13, fontWeight:700 }}>{item.symbol}</span>
                    <span style={{ fontSize:8, background:`${tc}22`, border:`1px solid ${tc}44`, color:tc, borderRadius:4, padding:"1px 5px", fontFamily:"'Space Mono',monospace" }}>{item.type}</span>
                    {isKnown && <span style={{ fontSize:8, background:"rgba(0,255,157,0.12)", border:"1px solid rgba(0,255,157,0.3)", color:"#00ff9d", borderRadius:4, padding:"1px 5px" }}>목록</span>}
                  </div>
                  <div style={{ color:"rgba(255,255,255,0.4)", fontSize:11, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{item.name}</div>
                </div>
                <span style={{ color:"rgba(255,255,255,0.2)", fontSize:10, flexShrink:0 }}>{item.exchange}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── CATEGORY PICKER MODAL ────────────────────────────────────────────────────
function CategoryPickerModal({ stock, onAdd, onClose }) {
  const cats = Object.keys(STOCKS);
  const [hov, setHov] = useState(null);

  return (
    <div style={{ position:"fixed", inset:0, zIndex:500, display:"flex", alignItems:"center", justifyContent:"center" }}
      onClick={onClose}>
      <div style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.6)", backdropFilter:"blur(4px)" }}/>
      <div onClick={e=>e.stopPropagation()} style={{ position:"relative", background:"#0f1219", border:"1px solid rgba(255,255,255,0.12)", borderRadius:18, padding:"24px 22px", width:340, boxShadow:"0 24px 80px rgba(0,0,0,0.8)" }}>
        {/* Header */}
        <div style={{ marginBottom:18 }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
            <span style={{ fontFamily:"'Space Mono',monospace", color:"#fff", fontSize:13, fontWeight:700, letterSpacing:1 }}>카테고리 추가</span>
            <button onClick={onClose} style={{ background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.1)", color:"rgba(255,255,255,0.5)", borderRadius:7, width:26, height:26, cursor:"pointer", fontSize:14, display:"flex", alignItems:"center", justifyContent:"center" }}>×</button>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <span style={{ fontFamily:"'Space Mono',monospace", color:"#4fc3f7", fontSize:13, fontWeight:700 }}>{stock.symbol}</span>
            <span style={{ color:"rgba(255,255,255,0.4)", fontSize:11 }}>{stock.name}</span>
          </div>
          <div style={{ color:"rgba(255,255,255,0.25)", fontSize:10, marginTop:3 }}>추가할 카테고리를 선택하세요</div>
        </div>

        {/* Category list */}
        <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
          {cats.map(cat => {
            const meta = CAT_META[cat] || { accent:"#aaa", icon:"📊" };
            const isHov = hov === cat;
            return (
              <button key={cat}
                onClick={() => { onAdd(stock, cat); onClose(); }}
                onMouseEnter={() => setHov(cat)}
                onMouseLeave={() => setHov(null)}
                style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 14px", background: isHov ? `${meta.accent}18` : "rgba(255,255,255,0.03)", border:`1px solid ${isHov ? meta.accent+"55" : "rgba(255,255,255,0.07)"}`, borderRadius:10, cursor:"pointer", transition:"all 0.14s", textAlign:"left" }}>
                <span style={{ fontSize:15 }}>{meta.icon}</span>
                <span style={{ fontFamily:"'DM Sans',sans-serif", color: isHov ? meta.accent : "rgba(255,255,255,0.7)", fontSize:12, fontWeight: isHov ? 600 : 400, flex:1 }}>{cat}</span>
                {isHov && <span style={{ color:meta.accent, fontSize:14 }}>→</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── EXTERNAL STOCK RESULT CARD ───────────────────────────────────────────────
function ExternalStockCard({ stock, data, accent, isSelected, onClick, onAddToCategory, addedTo }) {
  if (!data) return null;
  const isUp = data.changePct >= 0;
  const [showPicker, setShowPicker] = useState(false);

  return (
    <>
      <div style={{ background: isSelected?"rgba(255,255,255,0.08)":"rgba(255,255,255,0.03)", border:`1px solid ${isSelected?accent+"99":"rgba(255,255,255,0.1)"}`, borderRadius:14, overflow:"hidden", transition:"all 0.18s", position:"relative" }}>
        {isSelected && <div style={{ position:"absolute", top:0, left:0, right:0, height:2, background:`linear-gradient(90deg,${accent},transparent)` }}/>}

        <div onClick={onClick} style={{ padding:"14px 16px", cursor:"pointer" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
            <div>
              <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
                <span style={{ fontFamily:"'Space Mono',monospace", color:accent, fontSize:13, fontWeight:700, letterSpacing:.8 }}>{stock.symbol}</span>
                <RTBadge live={data.realtime}/>
                <span style={{ fontSize:8, background:"rgba(255,255,255,0.08)", color:"rgba(255,255,255,0.4)", borderRadius:4, padding:"1px 6px", fontFamily:"'Space Mono',monospace" }}>검색</span>
                {addedTo && (
                  <span style={{ fontSize:8, background:`${CAT_META[addedTo]?.accent || "#aaa"}22`, border:`1px solid ${CAT_META[addedTo]?.accent || "#aaa"}44`, color:CAT_META[addedTo]?.accent || "#aaa", borderRadius:4, padding:"1px 6px", fontFamily:"'Space Mono',monospace" }}>
                    {CAT_META[addedTo]?.icon} {addedTo}
                  </span>
                )}
              </div>
              <div style={{ color:"rgba(255,255,255,0.5)", fontSize:11, marginTop:3 }}>{stock.name}</div>
              <div style={{ color:"rgba(255,255,255,0.28)", fontSize:10 }}>{stock.desc}</div>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontFamily:"'Space Mono',monospace", color:"#fff", fontSize:14, fontWeight:700 }}>{fmtPrice(data.current, stock.symbol)}</div>
              <div style={{ color: isUp?"#00e676":"#ff5252", fontSize:11, fontWeight:600, marginTop:2 }}>
                {isUp?"▲":"▼"}{Math.abs(data.changePct).toFixed(2)}%
                <span style={{ color:"rgba(255,255,255,0.3)", marginLeft:4 }}>{isUp?"+":""}{data.change?.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <div style={{ display:"flex", gap:16 }}>
            <div><span style={{ color:"rgba(255,255,255,0.3)", fontSize:9 }}>거래량 </span><span style={{ fontFamily:"'Space Mono',monospace", color:"rgba(255,255,255,0.6)", fontSize:10 }}>{fmtVol(data.volume)}</span></div>
            <div><span style={{ color:"rgba(255,255,255,0.3)", fontSize:9 }}>거래대금 </span><span style={{ fontFamily:"'Space Mono',monospace", color:"rgba(255,255,255,0.6)", fontSize:10 }}>{fmt(data.value)}</span></div>
          </div>
        </div>

        {/* Add button */}
        <div style={{ borderTop:"1px solid rgba(255,255,255,0.06)", padding:"8px 14px", display:"flex", justifyContent:"flex-end" }}>
          <button
            onClick={e => { e.stopPropagation(); setShowPicker(true); }}
            style={{ background: addedTo ? `${CAT_META[addedTo]?.accent || "#aaa"}18` : "rgba(255,255,255,0.06)", border:`1px solid ${addedTo ? (CAT_META[addedTo]?.accent || "#aaa")+"44" : "rgba(255,255,255,0.1)"}`, color: addedTo ? (CAT_META[addedTo]?.accent || "#aaa") : "rgba(255,255,255,0.5)", borderRadius:7, padding:"5px 12px", cursor:"pointer", fontSize:10, fontFamily:"'DM Sans',sans-serif", display:"flex", alignItems:"center", gap:5, fontWeight:600 }}>
            {addedTo ? `${CAT_META[addedTo]?.icon} ${addedTo} ✓` : "+ 카테고리에 추가"}
          </button>
        </div>
      </div>

      {showPicker && (
        <CategoryPickerModal
          stock={stock}
          onAdd={(s, cat) => { onAddToCategory(s, cat); }}
          onClose={() => setShowPicker(false)}
        />
      )}
    </>
  );
}

// ─── STOCK CARD ───────────────────────────────────────────────────────────────
function StockCard({ stock, pd, accent, isSelected, onClick }) {
  const d = pd[stock.symbol];
  if (!d) return (
    <div style={{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:14,padding:"13px 15px",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <span style={{color:"rgba(255,255,255,0.2)",fontSize:10}}>로딩 중...</span>
    </div>
  );
  const isUp = d.changePct >= 0;
  return (
    <div onClick={onClick} style={{background:isSelected?"rgba(255,255,255,0.08)":"rgba(255,255,255,0.025)",border:`1px solid ${isSelected?accent+"99":"rgba(255,255,255,0.07)"}`,borderRadius:14,padding:"13px 15px",cursor:"pointer",transition:"all 0.18s ease",boxShadow:isSelected?`0 0 24px ${accent}1a`:"none",position:"relative",overflow:"hidden"}}>
      {isSelected&&<div style={{position:"absolute",top:0,left:0,right:0,height:2,background:`linear-gradient(90deg,${accent},transparent)`}}/>}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:5,flexWrap:"wrap"}}>
            <span style={{fontFamily:"'Space Mono',monospace",color:accent,fontSize:12,fontWeight:700,letterSpacing:.8}}>{stock.symbol}</span>
            <RTBadge live={d.realtime}/>
            <EarningsBadge symbol={stock.symbol}/>
          </div>
          <div style={{color:"rgba(255,255,255,0.38)",fontSize:10,marginTop:2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{stock.desc}</div>
        </div>
        <div style={{textAlign:"right",flexShrink:0,marginLeft:8}}>
          <div style={{fontFamily:"'Space Mono',monospace",color:"rgba(255,255,255,0.88)",fontSize:13,fontWeight:600}}>{fmtPrice(d.current,stock.symbol)}</div>
          <div style={{color:isUp?"#00e676":"#ff5252",fontSize:10,fontWeight:600}}>{isUp?"▲":"▼"}{Math.abs(d.changePct).toFixed(2)}%</div>
        </div>
      </div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{display:"flex",alignItems:"center",gap:5}}>
          <span style={{fontSize:9,color:"rgba(255,255,255,0.25)",fontFamily:"'Space Mono',monospace"}}>기관</span>
          <div style={{width:44,height:4,background:"rgba(255,255,255,0.08)",borderRadius:2,overflow:"hidden"}}>
            <div style={{width:`${d.instOwn}%`,height:"100%",background:accent,borderRadius:2,opacity:.7}}/>
          </div>
          <span style={{fontSize:9,color:accent,fontFamily:"'Space Mono',monospace"}}>{d.instOwn}%</span>
        </div>
        <MiniChart history={d.history} accent={accent}/>
      </div>
    </div>
  );
}

// ─── MACRO TICKER CARD ────────────────────────────────────────────────────────
function MacroCard({ item, data }) {
  if (!data) return (
    <div style={{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:12,padding:"12px 16px",display:"flex",alignItems:"center",justifyContent:"center",minHeight:72}}>
      <span style={{color:"rgba(255,255,255,0.2)",fontSize:10}}>로딩 중...</span>
    </div>
  );
  const accent = MACRO_TYPE_COLOR[item.type] || "#aaa";
  const isUp = data.changePct >= 0;
  return (
    <div style={{background:"rgba(255,255,255,0.025)",border:`1px solid rgba(255,255,255,0.08)`,borderRadius:12,padding:"12px 16px",position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",top:0,left:0,width:3,height:"100%",background:accent,borderRadius:"2px 0 0 2px"}}/>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:2}}>
            <span style={{fontFamily:"'DM Sans',sans-serif",color:"rgba(255,255,255,0.8)",fontSize:12,fontWeight:600}}>{item.name}</span>
            <RTBadge live={data.realtime}/>
          </div>
          <div style={{color:"rgba(255,255,255,0.32)",fontSize:10}}>{item.desc}</div>
        </div>
        <div style={{textAlign:"right"}}>
          <div style={{fontFamily:"'Space Mono',monospace",color:"#fff",fontSize:14,fontWeight:700}}>{fmtPrice(data.current,item.symbol)}</div>
          <div style={{color:isUp?"#00e676":"#ff5252",fontSize:11,fontWeight:600,marginTop:2}}>
            {isUp?"▲":"▼"}{Math.abs(data.changePct).toFixed(2)}%
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── PERIOD CHART ─────────────────────────────────────────────────────────────
const PERIOD_KEYS = [
  {key:"d1",label:"1일",yhRange:"1d"},
  {key:"w1",label:"1주",yhRange:"5d"},
  {key:"m1",label:"1개월",yhRange:"1mo"},
  {key:"m3",label:"3개월",yhRange:"3mo"},
  {key:"y1",label:"1년",yhRange:"1y"},
];

function PeriodChart({ symbol, periods, accent }) {
  const [activePeriod, setAP] = useState("m1");
  const [hovIdx, setHov] = useState(null);
  const [rtPeriods, setRtPeriods] = useState({});
  const [loadingPeriod, setLP] = useState(false);
  const svgRef = useRef(null);

  const loadPeriod = async (key) => {
    if (rtPeriods[key]) return;
    setLP(true);
    const data = await fetchHistory(symbol, key);
    if (data && data.length > 1) setRtPeriods(prev => ({ ...prev, [key]: data }));
    setLP(false);
  };

  useEffect(() => { loadPeriod(activePeriod); }, [activePeriod, symbol]);

  // prefer realtime data, fallback to mock
  const data = rtPeriods[activePeriod] || periods[activePeriod] || [];
  if (!data.length) return <div style={{color:"rgba(255,255,255,0.2)",fontSize:12,textAlign:"center",padding:20}}>데이터 없음</div>;

  const prices=data.map(d=>d.price),volumes=data.map(d=>d.volume),values=data.map(d=>d.value);
  const minP=Math.min(...prices),maxP=Math.max(...prices),rangeP=maxP-minP||1,maxV=Math.max(...volumes)||1;
  const isUp=prices[prices.length-1]>=prices[0];
  const lineColor=isUp?accent:"#ff5252";
  const W=420,PH=120,VH=40,PAD={l:8,r:8,t:8,b:4};
  const iW=W-PAD.l-PAD.r;
  const px=i=>PAD.l+(i/(data.length-1))*iW;
  const py=p=>PAD.t+(1-(p-minP)/rangeP)*(PH-PAD.t-PAD.b);
  const linePts=prices.map((p,i)=>`${px(i)},${py(p)}`).join(" ");
  const areaPts=`${px(0)},${PH-PAD.b} ${linePts} ${px(data.length-1)},${PH-PAD.b}`;
  const hov=hovIdx!==null?data[hovIdx]:data[data.length-1];
  const hovX=hovIdx!==null?px(hovIdx):px(data.length-1);
  const hovY=py(hov.price);
  const periodReturn=(prices[prices.length-1]-prices[0])/prices[0]*100;
  const labelIdxs=[0,Math.floor(data.length*.25),Math.floor(data.length*.5),Math.floor(data.length*.75),data.length-1];
  const hasRT=!!rtPeriods[activePeriod];

  return (
    <div>
      <div style={{display:"flex",gap:4,marginBottom:10,alignItems:"center"}}>
        {PERIOD_KEYS.map(({key,label})=>{
          const act=activePeriod===key;
          return <button key={key} onClick={()=>{setAP(key);setHov(null);loadPeriod(key);}} style={{background:act?`${accent}22`:"transparent",border:`1px solid ${act?accent+"88":"rgba(255,255,255,0.1)"}`,color:act?accent:"rgba(255,255,255,0.4)",borderRadius:6,padding:"3px 10px",cursor:"pointer",fontSize:11,fontFamily:"'Space Mono',monospace",fontWeight:act?700:400}}>{label}</button>;
        })}
        <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:8}}>
          {loadingPeriod&&<span style={{color:"rgba(255,255,255,0.3)",fontSize:10}}>로딩...</span>}
          {hasRT&&<RTBadge live={true}/>}
          <span style={{fontFamily:"'Space Mono',monospace",color:periodReturn>=0?"#00e676":"#ff5252",fontSize:12,fontWeight:700}}>{periodReturn>=0?"+":""}{periodReturn.toFixed(2)}%</span>
        </div>
      </div>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
        <div style={{fontFamily:"'Space Mono',monospace",color:"rgba(255,255,255,0.8)",fontSize:13,fontWeight:600}}>
          {fmtPrice(hov.price,symbol)}<span style={{color:"rgba(255,255,255,0.3)",fontSize:10,marginLeft:8}}>{hov.date}</span>
        </div>
        <div style={{display:"flex",gap:14}}>
          <div style={{textAlign:"right"}}>
            <div style={{color:"rgba(255,255,255,0.3)",fontSize:9}}>거래량</div>
            <div style={{fontFamily:"'Space Mono',monospace",color:"rgba(255,255,255,0.65)",fontSize:11}}>{fmtVol(hov.volume)}</div>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{color:"rgba(255,255,255,0.3)",fontSize:9}}>거래대금</div>
            <div style={{fontFamily:"'Space Mono',monospace",color:"rgba(255,255,255,0.65)",fontSize:11}}>{fmt(hov.value)}</div>
          </div>
        </div>
      </div>
      <svg ref={svgRef} width="100%" viewBox={`0 0 ${W} ${PH+VH+16}`} style={{cursor:"crosshair",overflow:"visible"}}
        onMouseLeave={()=>setHov(null)}
        onMouseMove={e=>{const rect=svgRef.current?.getBoundingClientRect();if(!rect)return;const x=(e.clientX-rect.left)/rect.width*W;setHov(Math.min(data.length-1,Math.max(0,Math.round((x-PAD.l)/iW*(data.length-1)))));}} >
        <defs>
          <linearGradient id={`pg${symbol.replace(/[^a-z0-9]/gi,"")}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={lineColor} stopOpacity=".25"/>
            <stop offset="100%" stopColor={lineColor} stopOpacity="0"/>
          </linearGradient>
          <clipPath id={`cl${symbol.replace(/[^a-z0-9]/gi,"")}`}><rect x={PAD.l} y={PAD.t} width={iW} height={PH-PAD.t-PAD.b}/></clipPath>
        </defs>
        <polygon points={areaPts} fill={`url(#pg${symbol.replace(/[^a-z0-9]/gi,"")})`} clipPath={`url(#cl${symbol.replace(/[^a-z0-9]/gi,"")})`}/>
        <polyline points={linePts} fill="none" stroke={lineColor} strokeWidth="1.8" strokeLinejoin="round" clipPath={`url(#cl${symbol.replace(/[^a-z0-9]/gi,"")})`}/>
        {hovIdx!==null&&<><line x1={hovX} y1={PAD.t} x2={hovX} y2={PH-PAD.b} stroke="rgba(255,255,255,0.15)" strokeWidth="1" strokeDasharray="3,3"/><circle cx={hovX} cy={hovY} r="4" fill={lineColor} stroke="#080b10" strokeWidth="2"/></>}
        {labelIdxs.map(i=><text key={i} x={px(i)} y={PH+2} textAnchor="middle" fill="rgba(255,255,255,0.2)" fontSize="8.5" fontFamily="'Space Mono',monospace">{data[i]?.date?.slice(activePeriod==="d1"?0:5)}</text>)}
        {data.map((d,i)=>{const bW=Math.max(1,iW/data.length-.5);const bH=maxV>0?(d.volume/maxV)*VH:0;return <rect key={i} x={px(i)-bW/2} y={PH+14+(VH-bH)} width={bW} height={bH} fill={hovIdx===i?lineColor:`${lineColor}55`} rx="1"/>;} )}
        <text x={PAD.l} y={PH+22} fill="rgba(255,255,255,0.2)" fontSize="8" fontFamily="'Space Mono',monospace">VOL</text>
      </svg>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6,marginTop:6}}>
        {[{label:"기간 최고",val:fmtPrice(maxP,symbol)},{label:"기간 최저",val:fmtPrice(minP,symbol)},{label:"평균 거래량",val:fmtVol(Math.round(volumes.reduce((a,b)=>a+b,0)/volumes.length))},{label:"평균 거래대금",val:fmt(Math.round(values.reduce((a,b)=>a+b,0)/values.length))}].map(({label,val})=>(
          <div key={label} style={{background:"rgba(255,255,255,0.03)",borderRadius:8,padding:"8px 10px"}}>
            <div style={{color:"rgba(255,255,255,0.28)",fontSize:9,marginBottom:4,letterSpacing:.3}}>{label}</div>
            <div style={{fontFamily:"'Space Mono',monospace",color:"rgba(255,255,255,0.8)",fontSize:11,fontWeight:600}}>{val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── NEWS ─────────────────────────────────────────────────────────────────────
function NewsSection({ symbol, name, accent }) {
  const [news,setNews]=useState(null);
  const [loading,setLoading]=useState(false);
  const [fetched,setFetched]=useState(false);
  useEffect(()=>{setNews(null);setFetched(false);},[symbol]);
  const loadNews=async()=>{
    if(fetched)return;
    setLoading(true);
    const result=await fetchStockNews(symbol,name);
    setNews(result);setLoading(false);setFetched(true);
  };
  useEffect(()=>{loadNews();},[symbol]);
  const sentColor=s=>s==="positive"?"#00e676":s==="negative"?"#ff5252":"#ffd54f";
  const sentLabel=s=>s==="positive"?"↑":s==="negative"?"↓":"→";
  return (
    <div style={{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:"12px 16px"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
        <div style={{color:"rgba(255,255,255,0.3)",fontSize:9,letterSpacing:.5}}>📰 관련 뉴스</div>
        {fetched&&<button onClick={()=>{setFetched(false);setNews(null);loadNews();}} style={{background:"transparent",border:"none",color:accent,fontSize:9,cursor:"pointer",fontFamily:"'Space Mono',monospace"}}>↻ 새로고침</button>}
      </div>
      {loading?<div style={{color:"rgba(255,255,255,0.2)",fontSize:12,fontStyle:"italic",textAlign:"center",padding:"16px 0"}}>뉴스 불러오는 중...</div>
      :news&&news.length>0?(
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {news.map((item,i)=>(
            <div key={i} style={{padding:"10px 12px",background:"rgba(255,255,255,0.03)",borderRadius:9,borderLeft:`2px solid ${sentColor(item.sentiment)}`}}>
              <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:8,marginBottom:5}}>
                <div style={{color:"rgba(255,255,255,0.82)",fontSize:12,fontWeight:600,lineHeight:1.4,flex:1}}>{item.title}</div>
                <span style={{fontSize:12,color:sentColor(item.sentiment),flexShrink:0}}>{sentLabel(item.sentiment)}</span>
              </div>
              <div style={{color:"rgba(255,255,255,0.45)",fontSize:11,lineHeight:1.5,marginBottom:6}}>{item.summary}</div>
              <div style={{display:"flex",gap:10}}>
                <span style={{fontSize:9,color:accent,fontFamily:"'Space Mono',monospace",fontWeight:700}}>{item.source}</span>
                <span style={{fontSize:9,color:"rgba(255,255,255,0.25)",fontFamily:"'Space Mono',monospace"}}>{item.time}</span>
              </div>
            </div>
          ))}
        </div>
      ):<div style={{color:"rgba(255,255,255,0.2)",fontSize:12,textAlign:"center",padding:"12px 0"}}>뉴스를 불러올 수 없습니다.</div>}
    </div>
  );
}

// ─── DETAIL PANEL ─────────────────────────────────────────────────────────────
function DetailPanel({ stock, pd, accent, onClose }) {
  const d = pd[stock.symbol];
  const [insight,setInsight]=useState(null);
  const [loadingInsight,setLI]=useState(false);
  const [tab,setTab]=useState("chart");
  const earningsInfo=getDaysUntilEarnings(stock.symbol);
  const holders=getTopHolders(stock.symbol);

  useEffect(()=>{
    setInsight(null);setLI(true);setTab("chart");
    if(d) fetchStockInsight(stock.symbol,stock.name,d.changePct,d.instOwn,earningsInfo)
      .then(r=>{setInsight(r);setLI(false);}).catch(()=>setLI(false));
  },[stock.symbol]);

  if(!d) return null;
  const isUp=d.changePct>=0;
  const sentColor=insight?.sentiment==="bullish"?"#00e676":insight?.sentiment==="bearish"?"#ff5252":"#ffd54f";

  return (
    <div style={{
      position:"fixed", inset:0, zIndex:200,
      background:"#07090e",
      overflowY:"auto",
      overflowX:"hidden",
    }}>
      <div style={{maxWidth:600, margin:"0 auto", padding:"16px 16px 40px"}}>
        {/* Header */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14,paddingTop:4}}>
          <div style={{flex:1,minWidth:0}}>
            <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
              <span style={{fontFamily:"'Space Mono',monospace",color:accent,fontSize:20,fontWeight:700,letterSpacing:2}}>{stock.symbol}</span>
              <RTBadge live={d.realtime}/>
              {insight?.sentiment&&<span style={{fontSize:9,fontFamily:"'Space Mono',monospace",background:`${sentColor}22`,border:`1px solid ${sentColor}55`,color:sentColor,borderRadius:5,padding:"2px 8px",letterSpacing:1}}>{insight.sentiment.toUpperCase()}</span>}
              <EarningsBadge symbol={stock.symbol}/>
            </div>
            <div style={{color:"rgba(255,255,255,0.45)",fontSize:12,marginTop:3,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{stock.name}</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,255,255,0.12)",color:"rgba(255,255,255,0.6)",borderRadius:10,width:36,height:36,cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginLeft:12}}>←</button>
        </div>

        {/* Price row */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
          <div style={{background:"rgba(255,255,255,0.04)",borderRadius:12,padding:"12px 14px"}}>
            <div style={{color:"rgba(255,255,255,0.3)",fontSize:9,letterSpacing:.4,marginBottom:4}}>현재가</div>
            <div style={{fontFamily:"'Space Mono',monospace",color:"#fff",fontSize:18,fontWeight:700}}>{fmtPrice(d.current,stock.symbol)}</div>
          </div>
          <div style={{background:"rgba(255,255,255,0.04)",borderRadius:12,padding:"12px 14px"}}>
            <div style={{color:"rgba(255,255,255,0.3)",fontSize:9,letterSpacing:.4,marginBottom:4}}>일간 변동</div>
            <div style={{fontFamily:"'Space Mono',monospace",color:isUp?"#00e676":"#ff5252",fontSize:18,fontWeight:700}}>{isUp?"+":""}{d.changePct.toFixed(2)}%</div>
          </div>
          <div style={{background:"rgba(255,255,255,0.04)",borderRadius:12,padding:"12px 14px"}}>
            <div style={{color:"rgba(255,255,255,0.3)",fontSize:9,letterSpacing:.4,marginBottom:4}}>오늘 거래량</div>
            <div style={{fontFamily:"'Space Mono',monospace",color:"rgba(255,255,255,0.75)",fontSize:14,fontWeight:600}}>{fmtVol(d.volume)}</div>
          </div>
          <div style={{background:"rgba(255,255,255,0.04)",borderRadius:12,padding:"12px 14px"}}>
            <div style={{color:"rgba(255,255,255,0.3)",fontSize:9,letterSpacing:.4,marginBottom:4}}>오늘 거래대금</div>
            <div style={{fontFamily:"'Space Mono',monospace",color:"rgba(255,255,255,0.75)",fontSize:14,fontWeight:600}}>{fmt(d.value)}</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{display:"flex",gap:6,marginBottom:14,borderBottom:"1px solid rgba(255,255,255,0.08)",paddingBottom:10}}>
          {[["chart","📊 차트"],["news","📰 뉴스"],["info","🏦 기관정보"]].map(([key,label])=>(
            <button key={key} onClick={()=>setTab(key)} style={{background:tab===key?`${accent}1a`:"transparent",border:`1px solid ${tab===key?accent+"55":"rgba(255,255,255,0.08)"}`,color:tab===key?accent:"rgba(255,255,255,0.4)",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontSize:11,fontFamily:"'DM Sans',sans-serif",fontWeight:tab===key?600:400}}>
              {label}
            </button>
          ))}
        </div>

        {/* Chart tab */}
        {tab==="chart"&&(
          <>
            <div style={{background:"rgba(255,255,255,0.03)",borderRadius:14,padding:"14px 12px",marginBottom:14}}>
              <PeriodChart symbol={stock.symbol} periods={d.periods} accent={accent}/>
            </div>
            <div style={{background:`${accent}0a`,border:`1px solid ${accent}2a`,borderRadius:12,padding:"12px 16px",marginBottom:12}}>
              <div style={{color:"rgba(255,255,255,0.3)",fontSize:9,letterSpacing:.5,marginBottom:7}}>📅 실적발표일</div>
              {earningsInfo?(
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{fontFamily:"'Space Mono',monospace",color:accent,fontSize:14,fontWeight:700}}>{earningsInfo.dateStr}</div>
                  <div style={{fontSize:11,color:earningsInfo.diff>=0&&earningsInfo.diff<=7?"#ff7043":"rgba(255,255,255,0.4)"}}>
                    {earningsInfo.diff<0?`${Math.abs(earningsInfo.diff)}일 경과`:earningsInfo.diff===0?"🔴 오늘!":`D-${earningsInfo.diff}`}
                  </div>
                </div>
              ):<div style={{color:"rgba(255,255,255,0.25)",fontSize:12}}>미정</div>}
            </div>
            <div style={{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:"12px 16px"}}>
              <div style={{color:"rgba(255,255,255,0.3)",fontSize:9,letterSpacing:.5,marginBottom:8}}>🤖 AI 애널리스트 인사이트</div>
              {loadingInsight?<div style={{color:"rgba(255,255,255,0.2)",fontSize:12,fontStyle:"italic"}}>분석 중...</div>
              :insight?(
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  <p style={{color:"rgba(255,255,255,0.65)",fontSize:12,lineHeight:1.75,margin:0}}>{insight.summary}</p>
                  <div style={{background:`${accent}0f`,borderRadius:8,padding:"7px 12px"}}><span style={{color:accent,fontSize:9,fontWeight:700,letterSpacing:.5}}>촉매 </span><span style={{color:"rgba(255,255,255,0.55)",fontSize:11}}>{insight.catalyst}</span></div>
                  <div style={{background:"rgba(255,82,82,0.07)",borderRadius:8,padding:"7px 12px"}}><span style={{color:"#ff5252",fontSize:9,fontWeight:700,letterSpacing:.5}}>리스크 </span><span style={{color:"rgba(255,255,255,0.55)",fontSize:11}}>{insight.risk}</span></div>
                </div>
              ):<div style={{color:"rgba(255,255,255,0.2)",fontSize:12}}>인사이트를 불러올 수 없습니다.</div>}
            </div>
          </>
        )}
        {tab==="news"&&<NewsSection symbol={stock.symbol} name={stock.name} accent={accent}/>}
        {tab==="info"&&(
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{background:"rgba(255,255,255,0.03)",borderRadius:12,padding:"14px 16px"}}>
              <div style={{color:"rgba(255,255,255,0.3)",fontSize:9,letterSpacing:.5,marginBottom:10}}>🏦 기관 보유 현황</div>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                <div style={{flex:1,height:8,background:"rgba(255,255,255,0.07)",borderRadius:4,overflow:"hidden"}}>
                  <div style={{width:`${d.instOwn}%`,height:"100%",background:`linear-gradient(90deg,${accent},${accent}88)`,borderRadius:4}}/>
                </div>
                <span style={{fontFamily:"'Space Mono',monospace",color:accent,fontSize:16,fontWeight:700,minWidth:42}}>{d.instOwn}%</span>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                {[0,1,2].map(i=>(
                  <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 12px",background:"rgba(255,255,255,0.03)",borderRadius:9}}>
                    <span style={{color:"rgba(255,255,255,0.55)",fontSize:12}}>{holders[i*2]}</span>
                    <span style={{fontFamily:"'Space Mono',monospace",color:accent,fontSize:13,fontWeight:700}}>{holders[i*2+1]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── CONNECTION STATUS BANNER ─────────────────────────────────────────────────
function FmpStatusBanner({ fmpKey, onDelete }) {
  const [testResult, setTestResult] = useState(null);

  const runTest = async () => {
    setTestResult({ ok: null, msg: "Claude API 연결 테스트 중..." });
    try {
      const q = await claudeQuote("AAPL", "Apple Inc.");
      if (q?.current) {
        setTestResult({ ok: true, msg: `✅ Claude 정상: AAPL ≈ $${q.current}` });
      } else {
        setTestResult({ ok: false, msg: "❌ Claude 응답 없음 — 네트워크 확인" });
      }
    } catch(e) {
      setTestResult({ ok: false, msg: `❌ 오류: ${e.message}` });
    }
  };

  return (
    <div style={{borderBottom:"1px solid rgba(0,230,118,0.15)",padding:"8px 16px",background:"rgba(0,230,118,0.04)"}}>
      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
        <span style={{color:"#00e676",fontSize:11,fontWeight:600}}>● Claude AI 연동됨</span>
        <button onClick={runTest} style={{background:"rgba(79,195,247,0.12)",border:"1px solid rgba(79,195,247,0.3)",color:"#4fc3f7",borderRadius:6,padding:"3px 10px",cursor:"pointer",fontSize:10,fontFamily:"'Space Mono',monospace"}}>연결 테스트</button>
        <button onClick={onDelete} style={{background:"transparent",border:"none",color:"rgba(255,255,255,0.2)",fontSize:10,cursor:"pointer",marginLeft:"auto"}}>키 삭제</button>
      </div>
      {testResult && (
        <div style={{marginTop:5,fontSize:11,fontFamily:"'Space Mono',monospace",color:testResult.ok===true?"#00e676":testResult.ok===false?"#ff5252":"rgba(255,255,255,0.5)"}}>
          {testResult.msg}
        </div>
      )}
    </div>
  );
}

// ─── MAIN APP ──────────────────────────────────────────────────────────────────
export default function App() {
  const [pd, setPd]               = useState({});
  const [macroDat, setMacroDat]   = useState({});
  const [selCat, setSelCat]       = useState("전체");
  const [selStock, setSelStock]   = useState(null);
  const [lastUpdated, setLU]      = useState(null);
  const [search, setSearch]       = useState("");
  const [loadingStocks, setLS]    = useState(true);
  const [loadingMacro, setLM]     = useState(true);
  const [sortBy, setSortBy]       = useState("default");
  const [dataSource, setDS]       = useState("sim");
  const [extStocks, setExtStocks] = useState([]);
  const [extPd, setExtPd]         = useState({});
  const [customStocks, setCustomStocks] = useState({});
  const [addedTo, setAddedTo]     = useState({});
  const [fmpKey, setFmpKeyState]  = useState("");
  const [showKeyInput, setShowKey]= useState(false);
  const [keyDraft, setKeyDraft]   = useState("");

  const applyFmpKey = (k) => {
    const trimmed = k.trim();
    _fmpKey = trimmed;          // set global immediately, synchronously
    setFmpKeyState(trimmed);
    setShowKey(false);
    setKeyDraft("");
    if (trimmed) {
      setTimeout(() => { fetchAllStocks(); fetchMacro(); }, 100);
    }
  };

  const handleAddToCategory = useCallback((stock, cat) => {
    const sym = stock.symbol;
    // add to customStocks so it appears in that category grid
    setCustomStocks(prev => ({ ...prev, [sym]: { symbol:sym, name:stock.name, desc:stock.desc || cat, category:cat } }));
    // track which category the card was added to (for badge)
    setAddedTo(prev => ({ ...prev, [sym]: cat }));
    // make sure priceData is available
    setExtPd(prev => prev[sym] ? prev : prev);
  }, []);

  const handleSearchChange = useCallback((val) => {
    setSearch(val);
    if (!val.trim()) setExtStocks([]);
  }, []);

  const handleSelectExternal = useCallback((stock, data) => {
    setExtStocks(prev => {
      const exists = prev.find(e => e.stock.symbol === stock.symbol);
      if (exists) return prev;
      return [...prev, { stock, data }];
    });
    setExtPd(prev => ({ ...prev, [stock.symbol]: data }));
    setSelStock({ ...stock, category: "검색 결과" });
  }, []);

  // Fetch all stock quotes
  const fetchAllStocks = useCallback(async () => {
    setLS(true);
    const allSymbols = Object.values(STOCKS).flat().map(s => s.symbol);
    // 1) mock immediately
    const newPd = {};
    allSymbols.forEach(sym => {
      const base = MOCK_BASE[sym] || 50;
      const mock = mockPeriods(base);
      const hist = mock.m1, cur = hist[hist.length-1].price, prv = hist[hist.length-2].price;
      const vol = Math.floor(base * 600000 * (0.5 + Math.random()));
      newPd[sym] = { current:cur, change:cur-prv, changePct:((cur-prv)/prv)*100, volume:vol, value:vol*cur, history:hist, periods:mock, instOwn:INST_OWNERSHIP[sym]||70, realtime:false };
    });
    setPd({...newPd});
    setLS(false);
    // 2) real prices in batches of 10
    for (let i = 0; i < allSymbols.length; i += 10) {
      const batch = allSymbols.slice(i, i + 10);
      try {
        const quotes = await fetchBatch(batch);
        setPd(prev => {
          const upd = { ...prev };
          batch.forEach(sym => {
            const q = quotes[sym];
            if (q && q.price > 0) {
              const mock = mockPeriods(q.price);
              const vol = q.volume || Math.floor(q.price * 600000 * (0.5 + Math.random()));
              upd[sym] = { current:q.price, change:q.change||0, changePct:q.changePct||0, volume:vol, value:vol*q.price, history:mock.m1, periods:mock, instOwn:INST_OWNERSHIP[sym]||70, realtime:true };
            }
          });
          return upd;
        });
      } catch {}
    }
    setLU(new Date().toLocaleTimeString("ko-KR"));
    setDS(_fmpKey ? "live" : "sim");
  }, []);

  // Fetch macro data
  const fetchMacro = useCallback(async () => {
    setLM(true);
    const FALLBACK = { QQQ:480, SPY:540, DIA:430, IWM:205, TLT:90, IEF:95, USO:74, GLD:240, USDKRW:1360, EURUSD:1.085, USDJPY:149, UUP:28 };
    const mockMacro = {};
    MACRO_ITEMS.forEach(item => {
      const b = FALLBACK[item.symbol] || 100, chg = (Math.random()-.48)*b*.012;
      mockMacro[item.symbol] = { current:b+chg, change:chg, changePct:(chg/b)*100, volume:0, value:0, realtime:false };
    });
    setMacroDat(mockMacro);
    if (_fmpKey) {
      const results = await Promise.allSettled(MACRO_ITEMS.map(item => fmpMacroQuote(item)));
      setMacroDat(prev => {
        const upd = { ...prev };
        MACRO_ITEMS.forEach((item, i) => {
          const r = results[i];
          if (r.status === "fulfilled" && r.value) upd[item.symbol] = { ...r.value, value:0 };
        });
        return upd;
      });
    }
    setLM(false);
  }, []);

  useEffect(() => {
    fetchAllStocks();
    fetchMacro();
    // auto-refresh every 60s
    const interval = setInterval(() => { fetchAllStocks(); fetchMacro(); }, 60000);
    return () => clearInterval(interval);
  }, [fetchAllStocks, fetchMacro]);

  const allStocks = [
    ...Object.entries(STOCKS).flatMap(([cat,stocks])=>stocks.map(s=>({...s,category:cat}))),
    ...Object.values(customStocks),
  ];
  const filtered = allStocks.filter(s=>{
    const matchCat=selCat==="전체"||s.category===selCat;
    const q=search.toLowerCase();
    const matchSearch=!q||s.symbol.toLowerCase().includes(q)||s.name.toLowerCase().includes(q)||(s.desc||"").toLowerCase().includes(q);
    return matchCat&&matchSearch;
  });

  const grouped=()=>{
    const allCats = [...Object.keys(STOCKS), ...new Set(Object.values(customStocks).map(s=>s.category).filter(c=>!Object.keys(STOCKS).includes(c)))];
    if(sortBy!=="default"){
      const mergedPd = {...pd,...extPd};
      const sorted=[...filtered].sort((a,b)=>{
        if(!mergedPd[a.symbol]||!mergedPd[b.symbol])return 0;
        if(sortBy==="gainers")return mergedPd[b.symbol].changePct-mergedPd[a.symbol].changePct;
        if(sortBy==="losers")return mergedPd[a.symbol].changePct-mergedPd[b.symbol].changePct;
        if(sortBy==="instOwn")return mergedPd[b.symbol].instOwn-mergedPd[a.symbol].instOwn;
        if(sortBy==="volume")return mergedPd[b.symbol].volume-mergedPd[a.symbol].volume;
        return 0;
      });
      return{"정렬 결과":sorted};
    }
    return Object.fromEntries(allCats.map(cat=>[cat,filtered.filter(s=>s.category===cat)]).filter(([,v])=>v.length>0));
  };

  const vals=Object.values(pd);
  const avgChange=vals.length?vals.reduce((s,d)=>s+d.changePct,0)/vals.length:0;
  const gainers=vals.filter(d=>d.changePct>0).length;
  const losers=vals.filter(d=>d.changePct<0).length;
  const totalVal=vals.reduce((s,d)=>s+d.value,0);
  const liveCount=vals.filter(d=>d.realtime).length;

  const dsColor=dataSource==="live"?"#00e676":dataSource==="mixed"?"#ffd54f":"rgba(255,255,255,0.3)";
  const dsLabel=dataSource==="live"?"● LIVE":dataSource==="mixed"?`◑ LIVE ${liveCount}/${vals.length}`:"○ SIM";

  const showMacro = selCat==="전체" || selCat==="지수·매크로";

  return (
    <div style={{minHeight:"100vh",background:"#080a0e",color:"#fff",fontFamily:"'DM Sans',sans-serif"}}>
      <link href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet"/>

      {/* ── TOP BAR ── */}
      <div style={{borderBottom:"1px solid rgba(255,255,255,0.07)",padding:"10px 16px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:50,background:"rgba(8,10,14,0.97)",backdropFilter:"blur(14px)",gap:10,flexWrap:"wrap"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,flexShrink:0}}>
          <div style={{width:30,height:30,borderRadius:8,background:"linear-gradient(135deg,#00ff9d,#4fc3f7)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13}}>⚡</div>
          <div>
            <div style={{fontFamily:"'Space Mono',monospace",fontSize:11,fontWeight:700,letterSpacing:1.5,color:"#fff"}}>AI STOCK TRACKER</div>
            <div style={{color:"rgba(255,255,255,0.28)",fontSize:9,letterSpacing:.4}}>NASDAQ · AI 섹터 · 실시간</div>
          </div>
        </div>
        <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap"}}>
          <span style={{fontFamily:"'Space Mono',monospace",color:dsColor,fontSize:9,fontWeight:700,letterSpacing:.5}}>{dsLabel}</span>
          <div style={{display:"flex",gap:10}}>
            {[
              {label:"▲",val:`${gainers}`,color:"#00e676"},
              {label:"▼",val:`${losers}`,color:"#ff5252"},
              {label:"평균",val:`${avgChange>=0?"+":""}${avgChange.toFixed(2)}%`,color:avgChange>=0?"#00e676":"#ff5252"},
            ].map(({label,val,color})=>(
              <div key={label} style={{display:"flex",alignItems:"center",gap:3}}>
                <span style={{color:"rgba(255,255,255,0.28)",fontSize:9}}>{label}</span>
                <span style={{fontFamily:"'Space Mono',monospace",color,fontSize:10,fontWeight:700}}>{val}</span>
              </div>
            ))}
          </div>
          <div style={{color:"rgba(255,255,255,0.18)",fontSize:9,whiteSpace:"nowrap"}}>{lastUpdated&&lastUpdated}</div>
          <button onClick={()=>{fetchAllStocks();fetchMacro();}} disabled={loadingStocks} style={{background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",color:"rgba(255,255,255,0.55)",borderRadius:8,padding:"5px 11px",cursor:"pointer",fontSize:11,fontFamily:"'DM Sans',sans-serif",opacity:loadingStocks?.6:1,flexShrink:0}}>
            {loadingStocks?"⏳":"↻"}
          </button>
        </div>
      </div>

      {/* ── FMP API KEY BANNER ── */}
      {!fmpKey && (
        <div style={{background:"rgba(255,183,77,0.1)",borderBottom:"1px solid rgba(255,183,77,0.25)",padding:"10px 16px",display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
          <span style={{fontSize:13}}>🔑</span>
          <span style={{color:"rgba(255,183,77,0.9)",fontSize:12,flex:1}}>
            실시간 데이터를 보려면 <b>FMP API 키</b>가 필요합니다.
            <a href="https://financialmodelingprep.com/developer/docs" target="_blank" rel="noreferrer" style={{color:"#ffd54f",marginLeft:6,fontSize:11}}>무료 발급 →</a>
          </span>
          {showKeyInput ? (
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              <input autoFocus value={keyDraft} onChange={e=>setKeyDraft(e.target.value)}
                onKeyDown={e=>{if(e.key==="Enter")applyFmpKey(keyDraft);if(e.key==="Escape")setShowKey(false);}}
                placeholder="API 키 붙여넣기..."
                style={{background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,183,77,0.5)",borderRadius:8,padding:"6px 12px",color:"#fff",fontSize:12,outline:"none",width:220,flex:1}}/>
              <button onClick={()=>applyFmpKey(keyDraft)} style={{background:"rgba(255,183,77,0.2)",border:"1px solid rgba(255,183,77,0.5)",color:"#ffd54f",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontSize:12,fontWeight:700}}>적용</button>
              <button onClick={()=>setShowKey(false)} style={{background:"transparent",border:"1px solid rgba(255,255,255,0.1)",color:"rgba(255,255,255,0.4)",borderRadius:8,padding:"6px 10px",cursor:"pointer",fontSize:12}}>취소</button>
            </div>
          ) : (
            <button onClick={()=>setShowKey(true)} style={{background:"rgba(255,183,77,0.18)",border:"1px solid rgba(255,183,77,0.4)",color:"#ffd54f",borderRadius:8,padding:"6px 16px",cursor:"pointer",fontSize:12,fontWeight:700,whiteSpace:"nowrap"}}>API 키 입력</button>
          )}
        </div>
      )}
      {fmpKey && (
        <FmpStatusBanner
          fmpKey={fmpKey}
          onDelete={()=>{setFmpKeyState("");_fmpKey="";setDS("sim");}}
        />
      )}

      <div style={{maxWidth:"100%",overflowX:"hidden"}}>
        <div style={{padding:"14px 14px",minWidth:0}}>

          {/* ── CONTROLS ── */}
          <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:14}}>
            <SearchBox
              searchValue={search}
              onSearchChange={handleSearchChange}
              onSelectExternal={handleSelectExternal}
            />
            {/* Category scroll */}
            <div style={{overflowX:"auto",WebkitOverflowScrolling:"touch",paddingBottom:4}}>
              <div style={{display:"flex",gap:6,width:"max-content"}}>
                {["전체","지수·매크로",...Object.keys(STOCKS)].map(cat=>{
                  const meta=CAT_META[cat];const active=selCat===cat;
                  const isSpecial=cat==="지수·매크로";
                  const specAccent="#a5d6a7";
                  return (
                    <button key={cat} onClick={()=>setSelCat(cat)} style={{background:active?(isSpecial?`${specAccent}18`:meta?`${meta.accent}18`:"rgba(255,255,255,0.1)"):"rgba(255,255,255,0.03)",border:`1px solid ${active?(isSpecial?specAccent+"55":meta?.accent+"55"||"#fff5"):"rgba(255,255,255,0.07)"}`,color:active?(isSpecial?specAccent:meta?.accent||"#fff"):"rgba(255,255,255,0.4)",borderRadius:7,padding:"5px 11px",cursor:"pointer",fontSize:11,fontFamily:"'DM Sans',sans-serif",fontWeight:active?600:400,whiteSpace:"nowrap",flexShrink:0}}>
                      {isSpecial?"📈 지수·매크로":meta?.icon?<span style={{marginRight:3}}>{meta.icon}</span>:null}{isSpecial?"":cat}
                    </button>
                  );
                })}
              </div>
            </div>
            {/* Sort */}
            <div style={{overflowX:"auto",WebkitOverflowScrolling:"touch",paddingBottom:2}}>
              <div style={{display:"flex",gap:5,width:"max-content"}}>
                {[["default","기본"],["gainers","상승순"],["losers","하락순"],["instOwn","기관순"],["volume","거래량순"]].map(([val,label])=>(
                  <button key={val} onClick={()=>setSortBy(val)} style={{background:sortBy===val?"rgba(255,255,255,0.1)":"transparent",border:"1px solid rgba(255,255,255,0.08)",color:sortBy===val?"#fff":"rgba(255,255,255,0.32)",borderRadius:6,padding:"4px 10px",cursor:"pointer",fontSize:10,fontFamily:"'Space Mono',monospace",whiteSpace:"nowrap",flexShrink:0}}>{label}</button>
                ))}
              </div>
            </div>
          </div>

          {/* ── EXTERNAL SEARCH RESULTS ── */}
          {extStocks.length > 0 && (
            <div style={{marginBottom:28}}>
              <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:12}}>
                <span style={{fontSize:13}}>🔍</span>
                <span style={{fontFamily:"'Space Mono',monospace",color:"#e0e0e0",fontSize:10.5,fontWeight:700,letterSpacing:1.2}}>검색 결과</span>
                <span style={{color:"rgba(255,255,255,0.16)",fontSize:9.5}}>· {extStocks.length}종목</span>
                <button onClick={()=>{setExtStocks([]);setExtPd({});setAddedTo({});}} style={{marginLeft:"auto",background:"transparent",border:"1px solid rgba(255,255,255,0.1)",color:"rgba(255,255,255,0.3)",borderRadius:6,padding:"2px 8px",cursor:"pointer",fontSize:9,fontFamily:"'Space Mono',monospace"}}>전체 지우기</button>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:8}}>
                {extStocks.map(({stock,data})=>(
                  <ExternalStockCard key={stock.symbol} stock={stock} data={data} accent="#e0e0e0"
                    isSelected={selStock?.symbol===stock.symbol}
                    onClick={()=>setSelStock(selStock?.symbol===stock.symbol?null:{...stock})}
                    onAddToCategory={handleAddToCategory}
                    addedTo={addedTo[stock.symbol]}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── MACRO SECTION ── */}
          {showMacro&&(
            <div style={{marginBottom:28}}>
              <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:12}}>
                <span style={{fontSize:13}}>📈</span>
                <span style={{fontFamily:"'Space Mono',monospace",color:"#a5d6a7",fontSize:10.5,fontWeight:700,letterSpacing:1.2}}>지수·매크로·환율</span>
                <span style={{color:"rgba(255,255,255,0.16)",fontSize:9.5}}>· {MACRO_ITEMS.length}항목</span>
                {loadingMacro&&<span style={{color:"rgba(255,255,255,0.2)",fontSize:9}}>로딩 중...</span>}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:8}}>
                {MACRO_ITEMS.map(item=>(
                  <MacroCard key={item.symbol} item={item} data={macroDat[item.symbol]}/>
                ))}
              </div>
            </div>
          )}

          {/* ── STOCK GRID ── */}
          {(selCat==="전체"||selCat!=="지수·매크로")&&(
            loadingStocks&&Object.keys(pd).length===0?(
              <div style={{display:"flex",justifyContent:"center",paddingTop:60,color:"rgba(255,255,255,0.2)",fontSize:13}}>실시간 데이터 로딩 중...</div>
            ):(
              Object.entries(grouped()).map(([cat,stocks])=>{
                if(!stocks.length)return null;
                const meta=CAT_META[cat]||{accent:"#aaa",icon:"📊"};
                const mergedPd={...pd,...extPd};
                return (
                  <div key={cat} style={{marginBottom:26}}>
                    <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:11}}>
                      <span style={{fontSize:13}}>{meta.icon}</span>
                      <span style={{fontFamily:"'Space Mono',monospace",color:meta.accent,fontSize:10.5,fontWeight:700,letterSpacing:1.2}}>{cat.toUpperCase()}</span>
                      <span style={{color:"rgba(255,255,255,0.16)",fontSize:9.5}}>· {stocks.length}종목</span>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:8}}>
                      {stocks.map(s=>(
                        <StockCard key={s.symbol} stock={s} pd={mergedPd} accent={meta.accent}
                          isSelected={selStock?.symbol===s.symbol}
                          onClick={()=>setSelStock(selStock?.symbol===s.symbol?null:{...s,category:s.category})}/>
                      ))}
                    </div>
                  </div>
                );
              })
            )
          )}
        </div>
      </div>

      {/* ── DETAIL PANEL (full screen overlay) ── */}
      {selStock&&(
        <DetailPanel stock={selStock} pd={{...pd,...extPd}} accent={CAT_META[selStock.category]?.accent||"#e0e0e0"} onClose={()=>setSelStock(null)}/>
      )}

      <style>{`
        *{box-sizing:border-box}
        ::-webkit-scrollbar{width:5px}
        ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:3px}
        input::placeholder{color:rgba(255,255,255,0.2)}
        button:hover{opacity:.85}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
      `}</style>
    </div>
  );
}
