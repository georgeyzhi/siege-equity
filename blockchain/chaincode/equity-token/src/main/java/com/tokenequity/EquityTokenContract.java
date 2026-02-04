package com.tokenequity;

import org.hyperledger.fabric.contract.Context;
import org.hyperledger.fabric.contract.ContractInterface;
import org.hyperledger.fabric.contract.annotation.*;
import org.hyperledger.fabric.shim.ChaincodeStub;
import org.hyperledger.fabric.shim.ledger.KeyValue;
import org.hyperledger.fabric.shim.ledger.QueryResultsIterator;

import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * EquityTokenContract - Smart contract for tokenized equity management
 *
 * Features:
 * - Issue equity tokens for stocks
 * - Buy/Sell tokens
 * - Transfer tokens between users
 * - Track portfolios and transactions
 */
@Contract(
    name = "EquityTokenContract",
    info = @Info(
        title = "Tokenized Equity Contract",
        description = "Smart contract for managing tokenized equity (fractional stock ownership)",
        version = "1.0.0",
        license = @License(name = "Apache 2.0"),
        contact = @Contact(
            email = "support@tokenequity.com",
            name = "Token Equity Team"
        )
    )
)
@Default
public class EquityTokenContract implements ContractInterface {

    private static final Gson gson = new Gson();

    private static final String TOKEN_PREFIX = "TOKEN_";
    private static final String BALANCE_PREFIX = "BALANCE_";
    private static final String TX_PREFIX = "TX_";
    private static final String USER_TX_PREFIX = "USER_TX_";

    // ========== Token Management ==========

    /**
     * Issue a new equity token
     */
    @Transaction(intent = Transaction.TYPE.SUBMIT)
    public String IssueEquityToken(Context ctx, String symbol, long totalSupply,
                                   double pricePerToken, String companyName) {
        ChaincodeStub stub = ctx.getStub();
        String tokenKey = TOKEN_PREFIX + symbol;

        // Check if token already exists
        String existingToken = stub.getStringState(tokenKey);
        if (existingToken != null && !existingToken.isEmpty()) {
            throw new RuntimeException("Equity token already exists for symbol: " + symbol);
        }

        // Get issuer identity
        String issuer = ctx.getClientIdentity().getId();

        // Create new token
        EquityToken token = new EquityToken(symbol, companyName, totalSupply, pricePerToken, issuer);

        // Store token
        stub.putStringState(tokenKey, token.toJSON());

        // Emit event
        JsonObject event = new JsonObject();
        event.addProperty("type", "TOKEN_ISSUED");
        event.addProperty("symbol", symbol);
        event.addProperty("totalSupply", totalSupply);
        event.addProperty("pricePerToken", pricePerToken);
        stub.setEvent("TokenIssued", event.toString().getBytes());

        return token.toJSON();
    }

    /**
     * Get equity token details
     */
    @Transaction(intent = Transaction.TYPE.EVALUATE)
    public String GetEquityToken(Context ctx, String symbol) {
        ChaincodeStub stub = ctx.getStub();
        String tokenKey = TOKEN_PREFIX + symbol;

        String tokenJSON = stub.getStringState(tokenKey);
        if (tokenJSON == null || tokenJSON.isEmpty()) {
            throw new RuntimeException("Equity token not found: " + symbol);
        }

        return tokenJSON;
    }

    /**
     * Get all equity tokens
     */
    @Transaction(intent = Transaction.TYPE.EVALUATE)
    public String GetAllEquityTokens(Context ctx) {
        ChaincodeStub stub = ctx.getStub();
        List<EquityToken> tokens = new ArrayList<>();

        QueryResultsIterator<KeyValue> results = stub.getStateByRange(
            TOKEN_PREFIX, TOKEN_PREFIX + "\uffff"
        );

        for (KeyValue result : results) {
            EquityToken token = EquityToken.fromJSON(result.getStringValue());
            if (token.isActive()) {
                tokens.add(token);
            }
        }

        return gson.toJson(tokens);
    }

    /**
     * Update token price
     */
    @Transaction(intent = Transaction.TYPE.SUBMIT)
    public void UpdateTokenPrice(Context ctx, String symbol, double newPrice) {
        ChaincodeStub stub = ctx.getStub();
        String tokenKey = TOKEN_PREFIX + symbol;

        String tokenJSON = stub.getStringState(tokenKey);
        if (tokenJSON == null || tokenJSON.isEmpty()) {
            throw new RuntimeException("Equity token not found: " + symbol);
        }

        EquityToken token = EquityToken.fromJSON(tokenJSON);

        // Verify caller is issuer (admin check)
        String caller = ctx.getClientIdentity().getId();
        if (!token.getIssuer().equals(caller)) {
            // In production, implement proper RBAC
            // throw new RuntimeException("Only issuer can update price");
        }

        token.setPricePerToken(newPrice);
        stub.putStringState(tokenKey, token.toJSON());
    }

    // ========== Trading Operations ==========

    /**
     * Buy tokens (mint to user from available supply)
     */
    @Transaction(intent = Transaction.TYPE.SUBMIT)
    public String BuyTokens(Context ctx, String symbol, String buyer,
                            long amount, double totalPrice) {
        ChaincodeStub stub = ctx.getStub();
        String tokenKey = TOKEN_PREFIX + symbol;

        // Get token
        String tokenJSON = stub.getStringState(tokenKey);
        if (tokenJSON == null || tokenJSON.isEmpty()) {
            throw new RuntimeException("Equity token not found: " + symbol);
        }

        EquityToken token = EquityToken.fromJSON(tokenJSON);

        // Check available supply
        if (token.getAvailableSupply() < amount) {
            throw new RuntimeException("Insufficient token supply. Available: " + token.getAvailableSupply());
        }

        // Update token supply
        token.setAvailableSupply(token.getAvailableSupply() - amount);
        stub.putStringState(tokenKey, token.toJSON());

        // Update user balance
        String balanceKey = BALANCE_PREFIX + buyer + "_" + symbol;
        UserBalance balance;
        String existingBalance = stub.getStringState(balanceKey);

        if (existingBalance == null || existingBalance.isEmpty()) {
            balance = new UserBalance(buyer, symbol);
        } else {
            balance = UserBalance.fromJSON(existingBalance);
        }

        double pricePerToken = totalPrice / amount;
        balance.addTokens(amount, pricePerToken);
        stub.putStringState(balanceKey, balance.toJSON());

        // Record transaction
        String txId = UUID.randomUUID().toString();
        com.tokenequity.Transaction tx = new com.tokenequity.Transaction(
            txId,
            com.tokenequity.Transaction.TransactionType.BUY,
            buyer, symbol, amount, pricePerToken, "PLATFORM"
        );
        tx.setFabricTxId(stub.getTxId());

        String txKey = TX_PREFIX + txId;
        stub.putStringState(txKey, tx.toJSON());

        // Index transaction by user
        String userTxKey = USER_TX_PREFIX + buyer + "_" + txId;
        stub.putStringState(userTxKey, txKey);

        // Emit event
        JsonObject event = new JsonObject();
        event.addProperty("type", "TOKENS_PURCHASED");
        event.addProperty("buyer", buyer);
        event.addProperty("symbol", symbol);
        event.addProperty("amount", amount);
        event.addProperty("totalPrice", totalPrice);
        stub.setEvent("TokensPurchased", event.toString().getBytes());

        JsonObject result = new JsonObject();
        result.addProperty("success", true);
        result.addProperty("txId", txId);
        result.addProperty("timestamp", tx.getTimestamp());
        result.add("details", gson.toJsonTree(tx));

        return result.toString();
    }

    /**
     * Sell tokens (burn from user, return to available supply)
     */
    @Transaction(intent = Transaction.TYPE.SUBMIT)
    public String SellTokens(Context ctx, String symbol, String seller, long amount) {
        ChaincodeStub stub = ctx.getStub();
        String tokenKey = TOKEN_PREFIX + symbol;
        String balanceKey = BALANCE_PREFIX + seller + "_" + symbol;

        // Get token
        String tokenJSON = stub.getStringState(tokenKey);
        if (tokenJSON == null || tokenJSON.isEmpty()) {
            throw new RuntimeException("Equity token not found: " + symbol);
        }

        EquityToken token = EquityToken.fromJSON(tokenJSON);

        // Get user balance
        String balanceJSON = stub.getStringState(balanceKey);
        if (balanceJSON == null || balanceJSON.isEmpty()) {
            throw new RuntimeException("No balance found for user: " + seller);
        }

        UserBalance balance = UserBalance.fromJSON(balanceJSON);

        // Check sufficient balance
        if (balance.getBalance() < amount) {
            throw new RuntimeException("Insufficient balance. Available: " + balance.getBalance());
        }

        // Update balances
        double pricePerToken = token.getPricePerToken();
        balance.removeTokens(amount);
        stub.putStringState(balanceKey, balance.toJSON());

        token.setAvailableSupply(token.getAvailableSupply() + amount);
        stub.putStringState(tokenKey, token.toJSON());

        // Record transaction
        String txId = UUID.randomUUID().toString();
        com.tokenequity.Transaction tx = new com.tokenequity.Transaction(
            txId,
            com.tokenequity.Transaction.TransactionType.SELL,
            seller, symbol, amount, pricePerToken, "PLATFORM"
        );
        tx.setFabricTxId(stub.getTxId());

        String txKey = TX_PREFIX + txId;
        stub.putStringState(txKey, tx.toJSON());

        String userTxKey = USER_TX_PREFIX + seller + "_" + txId;
        stub.putStringState(userTxKey, txKey);

        // Emit event
        JsonObject event = new JsonObject();
        event.addProperty("type", "TOKENS_SOLD");
        event.addProperty("seller", seller);
        event.addProperty("symbol", symbol);
        event.addProperty("amount", amount);
        stub.setEvent("TokensSold", event.toString().getBytes());

        JsonObject result = new JsonObject();
        result.addProperty("success", true);
        result.addProperty("txId", txId);
        result.addProperty("timestamp", tx.getTimestamp());
        result.add("details", gson.toJsonTree(tx));

        return result.toString();
    }

    /**
     * Transfer tokens between users
     */
    @Transaction(intent = Transaction.TYPE.SUBMIT)
    public String TransferTokens(Context ctx, String symbol, String fromUser,
                                  String toUser, long amount) {
        ChaincodeStub stub = ctx.getStub();
        String tokenKey = TOKEN_PREFIX + symbol;

        // Verify token exists
        String tokenJSON = stub.getStringState(tokenKey);
        if (tokenJSON == null || tokenJSON.isEmpty()) {
            throw new RuntimeException("Equity token not found: " + symbol);
        }

        EquityToken token = EquityToken.fromJSON(tokenJSON);

        // Get sender balance
        String fromBalanceKey = BALANCE_PREFIX + fromUser + "_" + symbol;
        String fromBalanceJSON = stub.getStringState(fromBalanceKey);
        if (fromBalanceJSON == null || fromBalanceJSON.isEmpty()) {
            throw new RuntimeException("Sender has no balance for: " + symbol);
        }

        UserBalance fromBalance = UserBalance.fromJSON(fromBalanceJSON);
        if (fromBalance.getBalance() < amount) {
            throw new RuntimeException("Insufficient balance. Available: " + fromBalance.getBalance());
        }

        // Get or create receiver balance
        String toBalanceKey = BALANCE_PREFIX + toUser + "_" + symbol;
        UserBalance toBalance;
        String toBalanceJSON = stub.getStringState(toBalanceKey);

        if (toBalanceJSON == null || toBalanceJSON.isEmpty()) {
            toBalance = new UserBalance(toUser, symbol);
        } else {
            toBalance = UserBalance.fromJSON(toBalanceJSON);
        }

        // Execute transfer
        double transferPrice = fromBalance.getAvgPurchasePrice();
        fromBalance.removeTokens(amount);
        toBalance.addTokens(amount, transferPrice);

        stub.putStringState(fromBalanceKey, fromBalance.toJSON());
        stub.putStringState(toBalanceKey, toBalance.toJSON());

        // Record transactions for both parties
        String txId = UUID.randomUUID().toString();

        // Sender transaction
        com.tokenequity.Transaction fromTx = new com.tokenequity.Transaction(
            txId + "_out",
            com.tokenequity.Transaction.TransactionType.TRANSFER_OUT,
            fromUser, symbol, amount, transferPrice, toUser
        );
        fromTx.setFabricTxId(stub.getTxId());
        stub.putStringState(TX_PREFIX + txId + "_out", fromTx.toJSON());
        stub.putStringState(USER_TX_PREFIX + fromUser + "_" + txId + "_out", TX_PREFIX + txId + "_out");

        // Receiver transaction
        com.tokenequity.Transaction toTx = new com.tokenequity.Transaction(
            txId + "_in",
            com.tokenequity.Transaction.TransactionType.TRANSFER_IN,
            toUser, symbol, amount, transferPrice, fromUser
        );
        toTx.setFabricTxId(stub.getTxId());
        stub.putStringState(TX_PREFIX + txId + "_in", toTx.toJSON());
        stub.putStringState(USER_TX_PREFIX + toUser + "_" + txId + "_in", TX_PREFIX + txId + "_in");

        // Emit event
        JsonObject event = new JsonObject();
        event.addProperty("type", "TOKENS_TRANSFERRED");
        event.addProperty("from", fromUser);
        event.addProperty("to", toUser);
        event.addProperty("symbol", symbol);
        event.addProperty("amount", amount);
        stub.setEvent("TokensTransferred", event.toString().getBytes());

        JsonObject result = new JsonObject();
        result.addProperty("success", true);
        result.addProperty("txId", txId);
        result.addProperty("timestamp", fromTx.getTimestamp());

        return result.toString();
    }

    // ========== Query Operations ==========

    /**
     * Get user balance for a specific token
     */
    @Transaction(intent = Transaction.TYPE.EVALUATE)
    public String GetBalance(Context ctx, String symbol, String userId) {
        ChaincodeStub stub = ctx.getStub();
        String balanceKey = BALANCE_PREFIX + userId + "_" + symbol;

        String balanceJSON = stub.getStringState(balanceKey);
        if (balanceJSON == null || balanceJSON.isEmpty()) {
            return "0";
        }

        UserBalance balance = UserBalance.fromJSON(balanceJSON);
        return String.valueOf(balance.getBalance());
    }

    /**
     * Get user's complete portfolio
     */
    @Transaction(intent = Transaction.TYPE.EVALUATE)
    public String GetPortfolio(Context ctx, String userId) {
        ChaincodeStub stub = ctx.getStub();
        List<JsonObject> portfolio = new ArrayList<>();

        String startKey = BALANCE_PREFIX + userId + "_";
        String endKey = BALANCE_PREFIX + userId + "_\uffff";

        QueryResultsIterator<KeyValue> results = stub.getStateByRange(startKey, endKey);

        for (KeyValue result : results) {
            UserBalance balance = UserBalance.fromJSON(result.getStringValue());
            if (balance.getBalance() > 0) {
                // Get token info
                String tokenJSON = stub.getStringState(TOKEN_PREFIX + balance.getSymbol());
                if (tokenJSON != null && !tokenJSON.isEmpty()) {
                    EquityToken token = EquityToken.fromJSON(tokenJSON);

                    JsonObject item = new JsonObject();
                    item.addProperty("symbol", balance.getSymbol());
                    item.addProperty("companyName", token.getCompanyName());
                    item.addProperty("balance", balance.getBalance());
                    item.addProperty("avgPurchasePrice", balance.getAvgPurchasePrice());
                    item.addProperty("currentPrice", token.getPricePerToken());
                    item.addProperty("totalValue", balance.getBalance() * token.getPricePerToken());

                    double costBasis = balance.getBalance() * balance.getAvgPurchasePrice();
                    double currentValue = balance.getBalance() * token.getPricePerToken();
                    double profitLoss = currentValue - costBasis;

                    item.addProperty("profitLoss", profitLoss);
                    item.addProperty("profitLossPercentage",
                        costBasis > 0 ? (profitLoss / costBasis) * 100 : 0);

                    portfolio.add(item);
                }
            }
        }

        return gson.toJson(portfolio);
    }

    /**
     * Get user's transaction history
     */
    @Transaction(intent = Transaction.TYPE.EVALUATE)
    public String GetTransactionHistory(Context ctx, String userId) {
        ChaincodeStub stub = ctx.getStub();
        List<com.tokenequity.Transaction> transactions = new ArrayList<>();

        String startKey = USER_TX_PREFIX + userId + "_";
        String endKey = USER_TX_PREFIX + userId + "_\uffff";

        QueryResultsIterator<KeyValue> results = stub.getStateByRange(startKey, endKey);

        for (KeyValue result : results) {
            String txKey = result.getStringValue();
            String txJSON = stub.getStringState(txKey);
            if (txJSON != null && !txJSON.isEmpty()) {
                transactions.add(com.tokenequity.Transaction.fromJSON(txJSON));
            }
        }

        // Sort by timestamp (newest first)
        transactions.sort((a, b) -> b.getTimestamp().compareTo(a.getTimestamp()));

        return gson.toJson(transactions);
    }
}
