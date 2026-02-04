package com.tokenequity;

import org.hyperledger.fabric.contract.annotation.DataType;
import org.hyperledger.fabric.contract.annotation.Property;
import com.google.gson.Gson;

/**
 * Represents a transaction record on the blockchain
 */
@DataType
public class Transaction {

    private static final Gson gson = new Gson();

    public enum TransactionType {
        BUY, SELL, TRANSFER_IN, TRANSFER_OUT, ISSUE
    }

    @Property
    private String txId;

    @Property
    private TransactionType type;

    @Property
    private String userId;

    @Property
    private String symbol;

    @Property
    private long amount;

    @Property
    private double price;

    @Property
    private double totalValue;

    @Property
    private String counterparty;

    @Property
    private String timestamp;

    @Property
    private String fabricTxId;

    public Transaction() {}

    public Transaction(String txId, TransactionType type, String userId,
                       String symbol, long amount, double price, String counterparty) {
        this.txId = txId;
        this.type = type;
        this.userId = userId;
        this.symbol = symbol;
        this.amount = amount;
        this.price = price;
        this.totalValue = amount * price;
        this.counterparty = counterparty;
        this.timestamp = java.time.Instant.now().toString();
    }

    // Getters and Setters
    public String getTxId() { return txId; }
    public void setTxId(String txId) { this.txId = txId; }

    public TransactionType getType() { return type; }
    public void setType(TransactionType type) { this.type = type; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getSymbol() { return symbol; }
    public void setSymbol(String symbol) { this.symbol = symbol; }

    public long getAmount() { return amount; }
    public void setAmount(long amount) { this.amount = amount; }

    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }

    public double getTotalValue() { return totalValue; }
    public void setTotalValue(double totalValue) { this.totalValue = totalValue; }

    public String getCounterparty() { return counterparty; }
    public void setCounterparty(String counterparty) { this.counterparty = counterparty; }

    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }

    public String getFabricTxId() { return fabricTxId; }
    public void setFabricTxId(String fabricTxId) { this.fabricTxId = fabricTxId; }

    public String toJSON() {
        return gson.toJson(this);
    }

    public static Transaction fromJSON(String json) {
        return gson.fromJson(json, Transaction.class);
    }
}
