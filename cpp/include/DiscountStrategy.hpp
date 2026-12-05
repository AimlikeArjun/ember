#pragma once

#include "Exceptions.hpp"

#include <algorithm>
#include <iomanip>
#include <memory>
#include <sstream>
#include <string>

namespace ember {

struct DiscountResult {
    double foodDiscount = 0.0;
    double deliveryDiscount = 0.0;
    std::string appliedCode;
    std::string description;
};

/**
 * Polymorphic discount strategy hierarchy supporting percentage,
 * flat-amount, and free-delivery promotions.
 */
class DiscountStrategy {
protected:
    std::string code_;
    double minOrderAmount_;

public:
    DiscountStrategy(std::string code, double minOrderAmount)
        : code_(std::move(code)), minOrderAmount_(minOrderAmount) {}

    virtual ~DiscountStrategy() = default;

    const std::string& getCode() const noexcept { return code_; }
    double getMinOrderAmount() const noexcept { return minOrderAmount_; }

    virtual DiscountResult apply(double subtotal, double deliveryFee) const = 0;
    virtual std::string describe() const = 0;
    virtual std::unique_ptr<DiscountStrategy> clone() const = 0;
};

class PercentageDiscount : public DiscountStrategy {
private:
    double percent_;
    double maxDiscount_;

public:
    PercentageDiscount(std::string code, double percent, double minOrder, double maxDiscount)
        : DiscountStrategy(std::move(code), minOrder),
          percent_(percent),
          maxDiscount_(maxDiscount) {}

    DiscountResult apply(double subtotal, double /*deliveryFee*/) const override {
        if (subtotal < minOrderAmount_) {
            std::ostringstream oss;
            oss << "Minimum order of Rs " << std::fixed << std::setprecision(0)
                << minOrderAmount_ << " required for " << code_;
            throw InvalidCouponException(oss.str());
        }
        double raw = subtotal * (percent_ / 100.0);
        double capped = maxDiscount_ > 0.0 ? std::min(raw, maxDiscount_) : raw;
        return DiscountResult{capped, 0.0, code_, describe()};
    }

    std::string describe() const override {
        std::ostringstream oss;
        oss << std::fixed << std::setprecision(0) << percent_ << "% off";
        if (maxDiscount_ > 0.0) oss << " up to Rs " << maxDiscount_;
        oss << " (min Rs " << minOrderAmount_ << ")";
        return oss.str();
    }

    std::unique_ptr<DiscountStrategy> clone() const override {
        return std::make_unique<PercentageDiscount>(*this);
    }
};

class FlatDiscount : public DiscountStrategy {
private:
    double flatAmount_;

public:
    FlatDiscount(std::string code, double flatAmount, double minOrder)
        : DiscountStrategy(std::move(code), minOrder), flatAmount_(flatAmount) {}

    DiscountResult apply(double subtotal, double /*deliveryFee*/) const override {
        if (subtotal < minOrderAmount_) {
            std::ostringstream oss;
            oss << "Minimum order of Rs " << std::fixed << std::setprecision(0)
                << minOrderAmount_ << " required for " << code_;
            throw InvalidCouponException(oss.str());
        }
        double effective = std::min(flatAmount_, subtotal);
        return DiscountResult{effective, 0.0, code_, describe()};
    }

    std::string describe() const override {
        std::ostringstream oss;
        oss << "Flat Rs " << std::fixed << std::setprecision(0) << flatAmount_
            << " off (min Rs " << minOrderAmount_ << ")";
        return oss.str();
    }

    std::unique_ptr<DiscountStrategy> clone() const override {
        return std::make_unique<FlatDiscount>(*this);
    }
};

class FreeDeliveryDiscount : public DiscountStrategy {
public:
    FreeDeliveryDiscount(std::string code, double minOrder)
        : DiscountStrategy(std::move(code), minOrder) {}

    DiscountResult apply(double subtotal, double deliveryFee) const override {
        if (subtotal < minOrderAmount_) {
            std::ostringstream oss;
            oss << "Minimum order of Rs " << std::fixed << std::setprecision(0)
                << minOrderAmount_ << " required for " << code_;
            throw InvalidCouponException(oss.str());
        }
        return DiscountResult{0.0, deliveryFee, code_, describe()};
    }

    std::string describe() const override {
        std::ostringstream oss;
        oss << "Free delivery (min Rs " << std::fixed << std::setprecision(0) << minOrderAmount_ << ")";
        return oss.str();
    }

    std::unique_ptr<DiscountStrategy> clone() const override {
        return std::make_unique<FreeDeliveryDiscount>(*this);
    }
};

} // namespace ember
