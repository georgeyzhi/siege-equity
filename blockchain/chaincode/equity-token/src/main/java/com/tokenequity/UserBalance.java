package com.tokenequity;

import org.hyperledger.fabric.contract.annotation.DataType;
import org.hyperledger.fabric.contract.annotation.Property;
import com.google.gson.Gson;

/**
 * Represents a user's token balance for a specific equity
 */
@DataType
public class UserBalance {

    private static final Gson gson = new Gson();

    @Property
    private String balanceId;  // Format: userId_symbol

    @Property
    private String userId;

    @Property
    private String symbol;

    @Property
    private long balance;

    @Property
    private double avgPurchasePrice;

    @Property
    private long totalPurchased;

    @Property
    private long totalSold;

    @Property
    private String lastUpdated;

    public UserBalance() {}

    public UserBalance(String userId, String symbol) {
        this.balanceId = userId + "_" + symbol;
        this.userId = userId;
        this.symbol = symbol;
        this.balance = 0;
        this.avgPurchasePrice = 0;
        this.totalPurchased = 0;
        this.totalSold = 0;
        this.lastUpdated = java.time.Instant.now().toString();
    }

    public void addTokens(long amount, double price) {
        // Update average purchase price
        double totalCost = (this.balance * this.avgPurchasePrice) + (amount * price);
        this.balance += amount;
        if (this.balance > 0) {
            this.avgPurchasePrice = totalCost / this.balance;
        }
        this.totalPurchased += amount;
        this.lastUpdated = java.time.Instant.now().toString();
    }

    public void removeTokens(long amount) {
        if (amount > this.balance) {
            throw new IllegalArgumentException("Insufficient balance");
        }
        this.balance -= amount;
        this.totalSold += amount;
        this.lastUpdated = java.time.Instant.now().toString();
    }

    // Getters and Setters
    public String getBalanceId() { return balanceId; }
    public void setBalanceId(String balanceId) { this.balanceId = balanceId; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getSymbol() { return symbol; }
    public void setSymbol(String symbol) { this.symbol = symbol; }

    public long getBalance() { return balance; }
    public void setBalance(long balance) { this.balance = balance; }

    public double getAvgPurchasePrice() { return avgPurchasePrice; }
    public void setAvgPurchasePrice(double avgPurchasePrice) { this.avgPurchasePrice = avgPurchasePrice; }

    public long getTotalPurchased() { return totalPurchased; }
    public void setTotalPurchased(long totalPurchased) { this.totalPurchased = totalPurchased; }

    public long getTotalSold() { return totalSold; }
    public void setTotalSold(long totalSold) { this.totalSold = totalSold; }

    public String getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(String lastUpdated) { this.lastUpdated = lastUpdated; }

    public String toJSON() {
        return gson.toJson(this);
    }

    public static UserBalance fromJSON(String json) {
        return gson.fromJson(json, UserBalance.class);
    }
}
