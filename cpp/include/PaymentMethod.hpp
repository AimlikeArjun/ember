#pragma once

#include "Exceptions.hpp"

#include <iomanip>
#include <sstream>
#include <string>

namespace ember {

struct PaymentReceipt {
    std::string transactionId;
    std::string methodName;
    std::string reference;
    double amountPaid = 0.0;
    bool settled = false;
};

/**
 * Polymorphic payment simulation interface supporting UPI, Card,
 * Ember Wallet, and Cash on Delivery.
 */
class PaymentMethod {
public:
    virtual ~PaymentMethod() = default;

    virtual std::string getMethodName() const = 0;
    virtual PaymentReceipt process(double amount, int sequenceNumber) = 0;
};

class UpiPayment : public PaymentMethod {
private:
    std::string upiId_;

public:
    explicit UpiPayment(std::string upiId) : upiId_(std::move(upiId)) {
        if (upiId_.find('@') == std::string::npos) {
            throw ValidationException("Invalid UPI ID format (expected handle@bank).");
        }
    }

    std::string getMethodName() const override { return "UPI"; }

    PaymentReceipt process(double amount, int sequenceNumber) override {
        std::ostringstream txn;
        txn << "TXN-UPI-" << std::setw(5) << std::setfill('0') << sequenceNumber;
        return PaymentReceipt{txn.str(), getMethodName(), upiId_, amount, true};
    }
};

class CardPayment : public PaymentMethod {
private:
    std::string maskedLast4_;

public:
    explicit CardPayment(const std::string& cardNumber) {
        std::string digits;
        for (char c : cardNumber) {
            if (c >= '0' && c <= '9') digits.push_back(c);
        }
        if (digits.size() < 12 || digits.size() > 19) {
            throw ValidationException("Card number must contain 12 to 19 digits.");
        }
        maskedLast4_ = "**** " + digits.substr(digits.size() - 4);
    }

    std::string getMethodName() const override { return "Card"; }

    PaymentReceipt process(double amount, int sequenceNumber) override {
        std::ostringstream txn;
        txn << "TXN-CRD-" << std::setw(5) << std::setfill('0') << sequenceNumber;
        return PaymentReceipt{txn.str(), getMethodName(), maskedLast4_, amount, true};
    }
};

class WalletPayment : public PaymentMethod {
private:
    double& walletBalance_;

public:
    explicit WalletPayment(double& walletBalance) : walletBalance_(walletBalance) {}

    std::string getMethodName() const override { return "Ember Wallet"; }

    PaymentReceipt process(double amount, int sequenceNumber) override {
        if (walletBalance_ < amount) {
            throw ValidationException("Insufficient Ember Wallet balance.");
        }
        walletBalance_ -= amount;
        std::ostringstream txn;
        txn << "TXN-WLT-" << std::setw(5) << std::setfill('0') << sequenceNumber;
        return PaymentReceipt{txn.str(), getMethodName(), "Wallet Account", amount, true};
    }
};

class CodPayment : public PaymentMethod {
public:
    std::string getMethodName() const override { return "Cash on Delivery"; }

    PaymentReceipt process(double amount, int sequenceNumber) override {
        std::ostringstream txn;
        txn << "TXN-COD-" << std::setw(5) << std::setfill('0') << sequenceNumber;
        return PaymentReceipt{txn.str(), getMethodName(), "Pay on arrival", amount, false};
    }
};

} // namespace ember
