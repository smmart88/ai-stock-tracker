// Vercel serverless function — proxies Yahoo Finance to avoid CORS
export default async function handler(req, res) {
  const path = req.url.replace('/api/yahoo', '');
  const url = `https://query1.finance.yahoo.com${path}`;
  
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(10000)
    });
    
    if (!response.ok) {
      return res.status(response.status).json({ error: 'Yahoo Finance error' });
    }
    
    const data = await response.json();
    
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 's-maxage=60'); // cache 60s
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
