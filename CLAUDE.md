# CLAUDE.md

This file provides guidance to Claude Code when working with this repository.

## Project Overview

**Tokenized Equity Platform** - A commercial-grade web application for retail customers to buy, sell, and transfer tokenized equities (fractional stock ownership) using Hyperledger Fabric blockchain.

## Architecture

```
tokenized-equity/
├── blockchain/                    # Hyperledger Fabric
│   ├── fabric-samples/           # Fabric binaries and test network
│   └── chaincode/equity-token/   # Java chaincode
├── backend/                       # Node.js/Express API
│   └── src/
│       ├── services/             # Fabric & Polygon services
│       └── routes/               # API endpoints
└── frontend/                      # React + MUI
    └── src/
        ├── components/           # UI components
        ├── store/                # Zustand state
        └── services/             # API client
```

## Build & Run Commands

### Backend (Node.js/TypeScript)
```bash
cd backend
cp .env.example .env          # Configure environment
npm install                   # Install dependencies
npm run dev                   # Development server (port 4000)
npm run build                 # Production build
```

### Frontend (React/TypeScript)
```bash
cd frontend
cp .env.example .env          # Configure environment
npm install                   # Install dependencies
npm start                     # Development server (port 3000)
npm run build                 # Production build
```

### Hyperledger Fabric
```bash
cd blockchain/fabric-samples/test-network
./network.sh up createChannel -ca -c equitychannel
./network.sh deployCC -ccn equitytoken -ccp ../../chaincode/equity-token -ccl java
```

### Java Chaincode
```bash
cd blockchain/chaincode/equity-token
./gradlew shadowJar          # Build chaincode JAR
```

## Key Technologies

- **Frontend**: React 18, TypeScript, MUI Material UI, Recharts, Zustand, React Query
- **Backend**: Node.js, Express, TypeScript, fabric-network SDK
- **Blockchain**: Hyperledger Fabric 2.5, Java Chaincode
- **Market Data**: Polygon.io API (stock prices, company info)

## API Endpoints

### Equity
- `GET /api/equity/tokens` - List all tokenized equities
- `GET /api/equity/tokens/:symbol` - Get token details
- `POST /api/equity/buy` - Buy tokens
- `POST /api/equity/sell` - Sell tokens
- `POST /api/equity/transfer` - Transfer tokens between users

### Market
- `GET /api/market/quote/:symbol` - Current stock price
- `GET /api/market/company/:symbol` - Company info
- `GET /api/market/history/:symbol` - Historical prices
- `GET /api/market/search?q=` - Search stocks

### Portfolio
- `GET /api/portfolio/:userId` - User's holdings
- `GET /api/portfolio/:userId/transactions` - Transaction history

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Current user

## Chaincode Functions (Java)

- `IssueEquityToken(symbol, totalSupply, pricePerToken, companyName)`
- `BuyTokens(symbol, buyer, amount, totalPrice)`
- `SellTokens(symbol, seller, amount)`
- `TransferTokens(symbol, fromUser, toUser, amount)`
- `GetBalance(symbol, userId)`
- `GetPortfolio(userId)`
- `GetTransactionHistory(userId)`

## Environment Variables

### Backend (.env)
```
POLYGON_API_KEY=your_polygon_api_key
JWT_SECRET=your_jwt_secret
PORT=4000
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:4000/api
```

## Development Notes

- Frontend uses dark/light theme toggle (Zustand persisted)
- Backend uses mock data when Fabric network is not running
- Polygon API requires API key from polygon.io
- KYC integration placeholder for production compliance
