const express = require('express');
const path = require('path');
const yahooFinance = require('yahoo-finance2').default;

const app = express();
const PORT = process.env.PORT || 3000;

// FIX 1: Provide custom browser configuration to bypass Yahoo's anti-scraping 429 block
yahooFinance.setGlobalConfig({
    validation: { logErrors: false },
    fetchOptions: {
        headers: {
            // Emulate a standard modern desktop browser header
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5'
        }
    }
});

// FIX 2: Caching system to store the price locally and avoid hammering Yahoo's servers
let cachedGoldData = null;
let lastFetchTime = 0;
const CACHE_DURATION = 15 * 60 * 1000; // Cache data for 15 minutes

app.use(express.static(__dirname));

app.get('/api/gold', async (req, res) => {
    const currentTime = Date.now();

    // If cache exists and is younger than 15 minutes, serve it immediately!
    if (cachedGoldData && (currentTime - lastFetchTime < CACHE_DURATION)) {
        console.log("Serving gold data from local server cache...");
        return res.json(cachedGoldData);
    }

    try {
        console.log("Cache expired or empty. Fetching fresh data from Yahoo Finance...");
        const result = await yahooFinance.quote('GC=F');
        
        if (!result) {
            return res.status(404).json({ error: "Failed to pull commodity data fields." });
        }

        // Format and structure the response
        const freshData = {
            success: true,
            symbol: result.symbol,
            name: result.shortName,
            currentPrice: result.regularMarketPrice,
            dayChangePercent: result.regularMarketChangePercent || 0,
            fiftyDayAverage: result.fiftyDayMovingAverage,
            twoHundredDayAverage: result.twoHundredDayMovingAverage,
            marketState: result.marketState
        };

        // Save to cache memory variables
        cachedGoldData = freshData;
        lastFetchTime = currentTime;

        res.json(freshData);

    } catch (error) {
        console.error("Backend pipeline error:", error.message);
        
        // Fail-safe: If Yahoo blocks us but we have OLD data in cache, serve it instead of failing
        if (cachedGoldData) {
            console.log("API error occurred. Serving stale cache as fallback.");
            return res.json(cachedGoldData);
        }

        res.status(500).json({ success: false, error: "Yahoo Finance rejected request (Rate Limit). Try again shortly." });
    }
});

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`🚀 Gold tracker active at: http://localhost:${PORT}`);
});
    
