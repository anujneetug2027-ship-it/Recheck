const express = require('express');
const path = require('path');
const yahooFinance = require('yahoo-finance2').default;

const app = express();
const PORT = process.env.PORT || 3000;

// Enable strict error overriding suppression for yahoo-finance2 notices
yahooFinance.setGlobalConfig({ validation: { logErrors: false } });

// Serve static assets from the current directory
app.use(express.static(__dirname));

// Primary API endpoint to fetch gold market data safely
app.get('/api/gold', async (req, res) => {
    try {
        // Fetch raw global futures dataset ('GC=F') from Yahoo Finance API
        // This brings both live quotes and historical daily changes
        const result = await yahooFinance.quote('GC=F');
        
        if (!result) {
            return res.status(404).json({ error: "Failed to pull commodity data fields." });
        }

        // Send a structured data feed back to the web frontend client
        res.json({
            success: true,
            symbol: result.symbol,
            name: result.shortName,
            currentPrice: result.regularMarketPrice,
            // Fallbacks to standard fields if exact intervals are out of active trading windows
            dayChangePercent: result.regularMarketChangePercent || 0,
            fiftyDayAverage: result.fiftyDayMovingAverage,
            twoHundredDayAverage: result.twoHundredDayMovingAverage,
            // Yahoo Finance provides pre-calculated historical data loops natively
            marketState: result.marketState
        });

    } catch (error) {
        console.error("Backend pipeline error:", error.message);
        res.status(500).json({ success: false, error: "Internal server data failure." });
    }
});

// Default wildcard route to cleanly render your user view file
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`🚀 Gold tracker active at: http://localhost:${PORT}`);
});
  
