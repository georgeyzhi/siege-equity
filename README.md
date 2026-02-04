# Tokenized Equity Platform

A comprehensive portfolio management platform for WPB/PB Relationship Managers to manage multiple investment portfolios with tokenized equities on Hyperledger Fabric blockchain.

## Features

### Core Functionality

- **Multi-Portfolio Management** - Create and manage multiple investment portfolios
  - `proposal` type: Pre-configured portfolios (Default Tech, Default Financials)
  - `live` type: User-created portfolios for active trading

- **Portfolio Analytics**
  - Summary view with total value, P&L, performance charts
  - Risk metrics: Beta, Volatility, Sharpe Ratio, Max Drawdown, VaR
  - Sector allocation analysis with pie charts
  - Holdings management with real-time prices

- **Stock Screening (Generate)** - Filter stocks by:
  - P/E Ratio range
  - Market Cap (Small/Mid/Large/Mega cap)
  - Dividend Yield
  - Price range

- **Trading** - Buy/sell tokenized equities with portfolio selection

- **Transaction History** - Complete audit trail of all trades

- **Market Data** - Real-time quotes via Polygon.io API

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, TypeScript, Material-UI (MUI), Zustand, Recharts |
| Backend | Node.js, Express, TypeScript |
| Blockchain | Hyperledger Fabric 2.5, Java Chaincode |
| Market Data | Polygon.io API |

## Project Structure

```
tokenized-equity/
├── frontend/                      # React Frontend
│   └── src/
│       ├── components/
│       │   ├── Portfolio/         # Portfolio management UI
│       │   │   ├── PortfolioList.tsx
│       │   │   ├── PortfolioCard.tsx
│       │   │   └── PortfolioDetail/
│       │   │       ├── SummaryTab.tsx
│       │   │       ├── RiskTab.tsx
│       │   │       ├── AnalyticsTab.tsx
│       │   │       └── HoldingsTab.tsx
│       │   ├── Generate/          # Stock screening
│       │   ├── Trading/           # Buy/sell interface
│       │   ├── Markets/           # Market watchlist
│       │   ├── History/           # Transaction history
│       │   └── Layout/            # Header, Sidebar
│       ├── services/api.ts        # API client
│       ├── store/useStore.ts      # Zustand state
│       └── types/index.ts         # TypeScript types
│
├── backend/                       # Node.js Backend
│   └── src/
│       ├── routes/
│       │   ├── portfolios.routes.ts   # Portfolio CRUD APIs
│       │   ├── screening.routes.ts    # Stock screening APIs
│       │   ├── market.routes.ts       # Market data APIs
│       │   └── equity.routes.ts       # Trading APIs
│       └── services/
│           ├── portfolio.service.ts   # Portfolio business logic
│           ├── screening.service.ts   # Screening filters
│           ├── polygon.service.ts     # Polygon.io integration
│           └── fabric.service.ts      # Blockchain integration
│
└── blockchain/                    # Hyperledger Fabric
    └── chaincode/equity-token/    # Java chaincode
```

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Polygon.io API key (free tier available at https://polygon.io)

### 1. Clone Repository

```bash
git clone https://github.com/georgeyzhi/siege-equity.git
cd siege-equity
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env
```

Edit `backend/.env`:
```env
# Required: Get free API key from https://polygon.io
POLYGON_API_KEY=your_polygon_api_key_here

# Optional
PORT=4000
JWT_SECRET=your_jwt_secret_here
```

Start backend:
```bash
# Development mode (with hot reload)
npm run dev

# Production mode
npm run build && npm start
```

Backend runs on http://localhost:4000

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create environment file
cp .env.example .env
```

Edit `frontend/.env`:
```env
REACT_APP_API_URL=http://localhost:4000/api
```

Start frontend:
```bash
# Development mode
npm start

# Production build
npm run build
```

Frontend runs on http://localhost:3000

### 4. Using PM2 (Production)

```bash
# Install PM2 globally
npm install -g pm2

# Start backend
cd backend && npm run build
pm2 start dist/index.js --name "equity-backend"

# Start frontend (serve build)
cd frontend && npm run build
pm2 serve build 3000 --name "equity-frontend" --spa
```

## API Endpoints

### Portfolios

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/portfolios` | List all portfolios |
| POST | `/api/portfolios` | Create new portfolio |
| GET | `/api/portfolios/:id` | Get portfolio details |
| PUT | `/api/portfolios/:id` | Update portfolio |
| DELETE | `/api/portfolios/:id` | Delete portfolio (live only) |
| GET | `/api/portfolios/:id/holdings` | Get holdings |
| POST | `/api/portfolios/:id/holdings` | Add holding |
| DELETE | `/api/portfolios/:id/holdings/:symbol` | Remove holding |
| GET | `/api/portfolios/:id/risk` | Get risk metrics |
| GET | `/api/portfolios/:id/analytics` | Get sector allocation |
| GET | `/api/portfolios/:id/performance` | Get performance data |
| GET | `/api/portfolios/user/transactions` | Get transaction history |

### Stock Screening

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/screening/filter` | Filter stocks by criteria |
| GET | `/api/screening/sectors` | Get available sectors |

### Market Data

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/market/quote/:symbol` | Get stock quote |
| GET | `/api/market/company/:symbol` | Get company info |
| GET | `/api/market/history/:symbol` | Get price history |
| GET | `/api/market/search?q=` | Search stocks |
| GET | `/api/market/popular` | Get popular stocks |
| GET | `/api/market/gainers` | Top gainers |
| GET | `/api/market/losers` | Top losers |

## Default Portfolios

The system comes with three pre-configured portfolios:

| Portfolio | Type | Stocks |
|-----------|------|--------|
| Default Tech | proposal | AAPL, MSFT, GOOGL, NVDA, META, TSLA |
| Default Financials | proposal | JPM, BAC, GS, MS, C, WFC |
| Default Holdings | live | Empty (for trading) |

## Key Code Files

### Frontend Core

- **`src/services/api.ts`** - All API calls (portfoliosApi, marketApi, screeningApi)
- **`src/store/useStore.ts`** - Global state with Zustand (user, theme, portfolios)
- **`src/types/index.ts`** - TypeScript interfaces (ManagedPortfolio, PortfolioHolding, etc.)

### Backend Core

- **`src/services/portfolio.service.ts`** - Portfolio CRUD, holdings, risk calculations, transactions
- **`src/services/screening.service.ts`** - Stock filtering logic with Polygon.io data
- **`src/services/polygon.service.ts`** - Market data integration

### Portfolio Service Methods

```typescript
// Core operations
portfolioService.createPortfolio(userId, { name, description, currency })
portfolioService.getPortfolios(userId)
portfolioService.deletePortfolio(portfolioId, userId)

// Holdings
portfolioService.addHolding(portfolioId, { symbol, shares, avgCostBasis })
portfolioService.getHoldings(portfolioId)

// Analytics
portfolioService.getRiskMetrics(portfolioId)  // Beta, Volatility, Sharpe, etc.
portfolioService.getAnalytics(portfolioId)    // Sector allocation
portfolioService.getPerformance(portfolioId)  // Historical chart data

// Transactions
portfolioService.getTransactions(userId)      // Trade history
```

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `POLYGON_API_KEY` | Yes | Polygon.io API key for market data |
| `PORT` | No | Server port (default: 4000) |
| `JWT_SECRET` | No | JWT signing secret |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `REACT_APP_API_URL` | Yes | Backend API URL |

## Development

### Run Both Services

Terminal 1 (Backend):
```bash
cd backend && npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend && npm start
```

### Code Style

- TypeScript strict mode enabled
- ESLint + Prettier for formatting
- Material-UI theming (dark/light mode)

## Blockchain (Optional)

The platform includes Hyperledger Fabric chaincode for tokenized equity transactions. To run the full blockchain:

```bash
# Download Fabric samples (requires Docker)
cd blockchain
curl -sSL https://bit.ly/2ysbOFE | bash -s

# Start network
cd fabric-samples/test-network
./network.sh up createChannel -ca -c equitychannel

# Deploy chaincode
./network.sh deployCC -ccn equitytoken -ccp ../../chaincode/equity-token -ccl java
```

Note: The backend works in mock mode without the blockchain network.

## License

MIT
