package com.tokenequity;

import org.hyperledger.fabric.contract.annotation.DataType;
import org.hyperledger.fabric.contract.annotation.Property;
import com.google.gson.Gson;

/**
 * Represents a tokenized equity on the blockchain
 */
@DataType
public class EquityToken {

    private static final Gson gson = new Gson();

    @Property
    private String symbol;

    @Property
    private String companyName;

    @Property
    private long totalSupply;

    @Property
    private long availableSupply;

    @Property
    private double pricePerToken;

    @Property
    private String issuedAt;

    @Property
    private String lastUpdated;

    @Property
    private String issuer;

    @Property
    private boolean active;

    public EquityToken() {
        this.active = true;
    }

    public EquityToken(String symbol, String companyName, long totalSupply,
                       double pricePerToken, String issuer) {
        this.symbol = symbol;
        this.companyName = companyName;
        this.totalSupply = totalSupply;
        this.availableSupply = totalSupply;
        this.pricePerToken = pricePerToken;
        this.issuer = issuer;
        this.issuedAt = java.time.Instant.now().toString();
        this.lastUpdated = this.issuedAt;
        this.active = true;
    }

    // Getters and Setters
    public String getSymbol() { return symbol; }
    public void setSymbol(String symbol) { this.symbol = symbol; }

    public String getCompanyName() { return companyName; }
    public void setCompanyName(String companyName) { this.companyName = companyName; }

    public long getTotalSupply() { return totalSupply; }
    public void setTotalSupply(long totalSupply) { this.totalSupply = totalSupply; }

    public long getAvailableSupply() { return availableSupply; }
    public void setAvailableSupply(long availableSupply) { this.availableSupply = availableSupply; }

    public double getPricePerToken() { return pricePerToken; }
    public void setPricePerToken(double pricePerToken) {
        this.pricePerToken = pricePerToken;
        this.lastUpdated = java.time.Instant.now().toString();
    }

    public String getIssuedAt() { return issuedAt; }
    public void setIssuedAt(String issuedAt) { this.issuedAt = issuedAt; }

    public String getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(String lastUpdated) { this.lastUpdated = lastUpdated; }

    public String getIssuer() { return issuer; }
    public void setIssuer(String issuer) { this.issuer = issuer; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public String toJSON() {
        return gson.toJson(this);
    }

    public static EquityToken fromJSON(String json) {
        return gson.fromJson(json, EquityToken.class);
    }
}
